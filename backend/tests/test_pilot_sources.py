"""Offline pilot fixtures only; no company crawling or database persistence."""

import httpx
import pytest

from app.core.config import Settings
from app.crawler.adapters.registry import AdapterRegistry
from app.crawler.detector import classify_source
from app.crawler.discovery import discover_source
from app.crawler.domain import DetectedProvider
from app.crawler.errors import CrawlerError, CrawlerErrorCode
from app.crawler.http import CrawlerHttpClient
from app.models.enums import SourceType


@pytest.fixture(autouse=True)
def forbid_real_network(monkeypatch):
    async def blocked_request(*_args, **_kwargs):
        pytest.fail("Pilot-source tests must never use real network transport")

    monkeypatch.setattr(httpx.AsyncHTTPTransport, "handle_async_request", blocked_request)


def settings():
    return Settings(DATABASE_URL="postgresql://localhost/test", SECRET_KEY="test", crawler_max_retries=0)


@pytest.mark.parametrize(("source_url", "provider", "endpoint", "payload", "job_url", "apply_url"), [
    (
        "https://jobs.ashbyhq.com/notion", DetectedProvider.ASHBY,
        "https://api.ashbyhq.com/posting-api/job-board/notion",
        {"jobs": [{"id": "fixture-1", "title": "Fixture Engineer", "location": "Original fixture location",
                   "jobUrl": "https://jobs.ashbyhq.com/notion/fixture-1",
                   "applyUrl": "https://jobs.ashbyhq.com/notion/fixture-1/application"}]},
        "https://jobs.ashbyhq.com/notion/fixture-1", "https://jobs.ashbyhq.com/notion/fixture-1/application",
    ),
    (
        "https://boards.greenhouse.io/stripe", DetectedProvider.GREENHOUSE,
        "https://boards-api.greenhouse.io/v1/boards/stripe/jobs",
        {"jobs": [{"id": "fixture-1", "title": "Fixture Engineer",
                   "location": {"name": "Original fixture location"},
                   "absolute_url": "https://boards.greenhouse.io/stripe/jobs/fixture-1"}]},
        "https://boards.greenhouse.io/stripe/jobs/fixture-1", "https://boards.greenhouse.io/stripe/jobs/fixture-1",
    ),
    (
        "https://jobs.lever.co/dnb", DetectedProvider.LEVER,
        "https://api.lever.co/v0/postings/dnb?mode=json",
        [{"id": "fixture-1", "text": "Fixture Engineer", "categories": {"location": "Original fixture location"},
          "hostedUrl": "https://jobs.lever.co/dnb/fixture-1", "applyUrl": "https://jobs.lever.co/dnb/fixture-1/apply"}],
        "https://jobs.lever.co/dnb/fixture-1", "https://jobs.lever.co/dnb/fixture-1/apply",
    ),
])
async def test_pilot_detection_and_mocked_extraction(source_url, provider, endpoint, payload, job_url, apply_url):
    requests = []

    def handler(request):
        requests.append(str(request.url))
        if request.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        assert str(request.url) == endpoint
        return httpx.Response(200, json=payload)

    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        detection = await discover_source(source_url, client)
        assert detection.provider is provider
        assert detection.source_type is SourceType.ATS
        assert str(detection.canonical_url) == source_url
        assert requests == []  # Known ATS discovery must not fetch the career page.
        adapter = AdapterRegistry().get(detection.provider)
        assert adapter.provider is provider
        jobs = await adapter.discover_jobs(str(detection.canonical_url), client)

    assert len(jobs) == 1
    assert jobs[0].title == "Fixture Engineer"
    assert jobs[0].external_job_id == "fixture-1"
    assert jobs[0].location_text == "Original fixture location"
    assert jobs[0].source_url == job_url
    assert jobs[0].apply_url == apply_url
    assert requests == [str(httpx.URL(endpoint).copy_with(path="/robots.txt", query=None)), endpoint]


@pytest.mark.parametrize("source_url", [
    "https://boards.greenhouse.io/stripe",
    "https://boards.greenhouse.io/stripe/",
    "https://boards.greenhouse.io/stripe/jobs",
    "https://boards.greenhouse.io/stripe/jobs/6555633",
    "https://boards.greenhouse.io/stripe/jobs/6555633?gh_src=fixture",
])
async def test_greenhouse_board_and_detail_urls_resolve_to_stripe(source_url):
    def handler(request):
        if request.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        assert str(request.url) == "https://boards-api.greenhouse.io/v1/boards/stripe/jobs"
        return httpx.Response(200, json={"jobs": []})

    detection = classify_source(source_url)
    assert detection.provider is DetectedProvider.GREENHOUSE
    assert str(detection.canonical_url) == source_url
    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        assert await AdapterRegistry().get(detection.provider).discover_jobs(source_url, client) == []


async def test_greenhouse_missing_board_is_rejected_without_request():
    def handler(_request):
        pytest.fail("A missing board token must be rejected before any request")

    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(CrawlerError) as caught:
            await AdapterRegistry().get(DetectedProvider.GREENHOUSE).discover_jobs("https://boards.greenhouse.io/", client)
    assert caught.value.code is CrawlerErrorCode.INVALID_RESPONSE

@pytest.mark.asyncio
async def test_greenhouse_listing_omits_descriptions_and_keeps_size_limit():
    seen = []

    def handler(request):
        if request.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        seen.append(request.url)
        return httpx.Response(200, json={"jobs": [{"id": 1, "title": "Fixture Engineer",
            "absolute_url": "https://boards.greenhouse.io/stripe/jobs/1"}]})

    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        jobs = await AdapterRegistry().get(DetectedProvider.GREENHOUSE).discover_jobs(
            "https://boards.greenhouse.io/stripe/jobs/6555633", client)
    assert [str(u) for u in seen] == ["https://boards-api.greenhouse.io/v1/boards/stripe/jobs"]
    assert "content" not in seen[0].params
    assert jobs[0].description is None

    big = Settings(DATABASE_URL="postgresql://localhost/test", SECRET_KEY="test", crawler_max_retries=0,
                   crawler_max_response_bytes=100)
    def huge(request):
        if request.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        return httpx.Response(200, json={"jobs": [], "pad": "x" * 500})
    async with CrawlerHttpClient(big, transport=httpx.MockTransport(huge)) as client:
        with pytest.raises(CrawlerError) as caught:
            await AdapterRegistry().get(DetectedProvider.GREENHOUSE).discover_jobs("https://boards.greenhouse.io/stripe", client)
    assert caught.value.code is CrawlerErrorCode.RESPONSE_TOO_LARGE


@pytest.mark.asyncio
@pytest.mark.parametrize(("robots", "code"), [
    (lambda r: httpx.Response(200, text="User-agent: *\nDisallow: /"), CrawlerErrorCode.ROBOTS_DENIED),
    (lambda r: httpx.Response(503), CrawlerErrorCode.ROBOTS_UNAVAILABLE),
    (lambda r: httpx.Response(403), CrawlerErrorCode.ROBOTS_UNAVAILABLE),
])
async def test_ashby_robots_fails_closed_with_distinct_diagnostic(robots, code):
    fetched = []

    def handler(request):
        if request.url.path == "/robots.txt":
            return robots(request)
        fetched.append(request.url)
        return httpx.Response(200, json={"jobs": []})

    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(CrawlerError) as caught:
            await AdapterRegistry().get(DetectedProvider.ASHBY).discover_jobs("https://jobs.ashbyhq.com/notion", client)
    assert caught.value.code is code
    assert fetched == []


@pytest.mark.asyncio
async def test_robots_network_failure_is_unavailable():
    def handler(request):
        raise httpx.ConnectError("offline fixture")
    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(CrawlerError) as caught:
            await client.get("https://api.ashbyhq.com/posting-api/job-board/notion")
    assert caught.value.code is CrawlerErrorCode.ROBOTS_UNAVAILABLE

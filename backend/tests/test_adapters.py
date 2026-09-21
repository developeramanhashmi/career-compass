import json

import httpx
import pytest

from app.core.config import Settings
from app.crawler.adapters.greenhouse import GreenhouseAdapter
from app.crawler.adapters.registry import AdapterRegistry
from app.crawler.domain import DetectedProvider
from app.crawler.errors import CrawlerError, CrawlerErrorCode
from app.crawler.http import CrawlerHttpClient


def settings() -> Settings:
    return Settings(DATABASE_URL="postgresql://localhost/test", SECRET_KEY="test", crawler_max_retries=0)


@pytest.mark.asyncio
async def test_greenhouse_adapter_uses_mocked_response_only():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        return httpx.Response(200, json={"jobs": [{
            "id": 7, "title": "Engineer", "absolute_url": "https://boards.greenhouse.io/acme/jobs/7",
            "location": {"name": "Remote"}, "updated_at": "2026-01-01T00:00:00Z",
        }]})
    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        jobs = await GreenhouseAdapter().discover_jobs("https://boards.greenhouse.io/acme", client)
    assert jobs[0].external_job_id == "7"
    assert jobs[0].location_text == "Remote"


@pytest.mark.asyncio
async def test_linkedin_adapter_is_explicitly_unsupported():
    adapter = AdapterRegistry().get(DetectedProvider.LINKEDIN)
    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(lambda _request: httpx.Response(500))) as client:
        with pytest.raises(CrawlerError) as caught:
            await adapter.discover_jobs("https://linkedin.com/jobs", client)
    assert caught.value.code is CrawlerErrorCode.UNSUPPORTED
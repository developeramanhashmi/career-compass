import pytest
import httpx

from app.core.config import Settings
from app.crawler.detector import classify_source
from app.crawler.discovery import discover_source
from app.crawler.domain import DetectedProvider
from app.crawler.http import CrawlerHttpClient
from app.models.enums import SourceType


@pytest.mark.parametrize(("url", "provider"), [
    ("https://boards.greenhouse.io/acme", DetectedProvider.GREENHOUSE),
    ("https://jobs.lever.co/acme", DetectedProvider.LEVER),
    ("https://jobs.ashbyhq.com/acme", DetectedProvider.ASHBY),
    ("https://acme.wd5.myworkdayjobs.com/jobs", DetectedProvider.WORKDAY),
    ("https://jobs.smartrecruiters.com/acme", DetectedProvider.SMARTRECRUITERS),
    ("https://careers-acme.icims.com/jobs", DetectedProvider.ICIMS),
    ("https://linkedin.com/company/acme/jobs", DetectedProvider.LINKEDIN),
])
def test_url_detection(url, provider):
    assert classify_source(url).provider is provider


def test_html_detection_and_generic_fallback():
    result = classify_source("https://acme.example/careers", html='<script src="https://boards.greenhouse.io/embed.js"></script>')
    assert result.provider is DetectedProvider.GREENHOUSE
    assert result.source_type is SourceType.ATS
    assert classify_source("https://acme.example/careers").provider is DetectedProvider.GENERIC


def test_invalid_source_url_is_rejected():
    with pytest.raises(ValueError):
        classify_source("/jobs")


@pytest.mark.asyncio
async def test_discovery_inspects_redirect_destination_and_embedded_ats():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        return httpx.Response(
            200,
            text='<script src="https://jobs.lever.co/embed.js"></script>',
            request=request,
        )
    settings = Settings(DATABASE_URL="postgresql://localhost/test", SECRET_KEY="test")
    async with CrawlerHttpClient(settings, transport=httpx.MockTransport(handler)) as client:
        result = await discover_source("https://acme.example/careers", client)
    assert result.provider is DetectedProvider.LEVER
    assert result.evidence == ("html-identifier",)
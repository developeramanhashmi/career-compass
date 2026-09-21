import httpx
import pytest

from app.core.config import Settings
from app.crawler.errors import CrawlerError, CrawlerErrorCode
from app.crawler.http import CrawlerHttpClient


def settings() -> Settings:
    return Settings(DATABASE_URL="postgresql://localhost/test", SECRET_KEY="test", crawler_max_retries=0)


@pytest.mark.asyncio
async def test_robots_denial_prevents_page_fetch():
    requested: list[str] = []
    def handler(request: httpx.Request) -> httpx.Response:
        requested.append(request.url.path)
        return httpx.Response(200, text="User-agent: *\nDisallow: /private")
    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(CrawlerError) as caught:
            await client.get("https://example.test/private/jobs")
    assert caught.value.code is CrawlerErrorCode.ROBOTS_DENIED
    assert requested == ["/robots.txt"]


@pytest.mark.asyncio
async def test_rate_limit_is_reported_without_bypass():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text="User-agent: *\nAllow: /") if request.url.path == "/robots.txt" else httpx.Response(429)
    async with CrawlerHttpClient(settings(), transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(CrawlerError) as caught:
            await client.get("https://example.test/jobs")
    assert caught.value.code is CrawlerErrorCode.RATE_LIMITED
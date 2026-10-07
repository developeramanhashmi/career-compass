from __future__ import annotations

import asyncio
from dataclasses import dataclass
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import httpx

from app.core.config import Settings
from app.crawler.errors import CrawlerError, CrawlerErrorCode


@dataclass(slots=True)
class FetchResult:
    url: str
    status_code: int
    text: str
    content_type: str

    def json(self):
        import json

        try:
            return json.loads(self.text)
        except (TypeError, ValueError) as exc:
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Malformed JSON response") from exc


class RobotsPolicy:
    def __init__(self, user_agent: str) -> None:
        self.user_agent = user_agent
        self._cache: dict[str, RobotFileParser] = {}

    async def check(self, url: str, client: httpx.AsyncClient) -> str:
        """Return "allowed", "disallowed", or "unavailable" (fail-closed)."""
        parsed = urlparse(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"
        parser = self._cache.get(origin)
        if parser is None:
            parser = RobotFileParser()
            robots_url = urljoin(origin, "/robots.txt")
            try:
                response = await client.get(robots_url)
            except httpx.HTTPError:
                return "unavailable"
            if response.status_code in {401, 403} or response.status_code >= 500:
                return "unavailable"
            parser.set_url(robots_url)
            parser.parse(response.text.splitlines() if response.status_code == 200 else [])
            self._cache[origin] = parser
        return "allowed" if parser.can_fetch(self.user_agent, url) else "disallowed"

    async def allowed(self, url: str, client: httpx.AsyncClient) -> bool:
        return await self.check(url, client) == "allowed"


class CrawlerHttpClient:
    def __init__(self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self.settings = settings
        self.robots = RobotsPolicy(settings.crawler_user_agent)
        self._client = httpx.AsyncClient(
            headers={"User-Agent": settings.crawler_user_agent, "Accept": "application/json,text/html;q=0.9,*/*;q=0.5"},
            timeout=httpx.Timeout(
                connect=settings.crawler_connect_timeout_seconds,
                read=settings.crawler_read_timeout_seconds,
                write=settings.crawler_read_timeout_seconds,
                pool=settings.crawler_connect_timeout_seconds,
            ),
            follow_redirects=True,
            max_redirects=settings.crawler_max_redirects,
            transport=transport,
        )

    async def __aenter__(self) -> "CrawlerHttpClient":
        return self

    async def __aexit__(self, *_args) -> None:
        await self.close()

    async def close(self) -> None:
        await self._client.aclose()

    async def get(self, url: str, *, respect_robots: bool = True) -> FetchResult:
        if respect_robots:
            verdict = await self.robots.check(url, self._client)
            if verdict == "disallowed":
                raise CrawlerError(CrawlerErrorCode.ROBOTS_DENIED, f"robots.txt disallows {url}")
            if verdict == "unavailable":
                raise CrawlerError(CrawlerErrorCode.ROBOTS_UNAVAILABLE, "robots.txt could not be retrieved; failing closed", True)
        last_error: Exception | None = None
        for attempt in range(self.settings.crawler_max_retries + 1):
            try:
                response = await self._client.get(url)
                if response.status_code == 429:
                    raise CrawlerError(CrawlerErrorCode.RATE_LIMITED, "Source rate limited the crawler", True, 429)
                if response.status_code in {401, 403}:
                    raise CrawlerError(CrawlerErrorCode.HTTP, "Source requires access or blocks automated requests", False, response.status_code)
                response.raise_for_status()
                if len(response.content) > self.settings.crawler_max_response_bytes:
                    raise CrawlerError(CrawlerErrorCode.RESPONSE_TOO_LARGE, "Source response exceeded the configured limit")
                return FetchResult(
                    url=str(response.url),
                    status_code=response.status_code,
                    text=response.text,
                    content_type=response.headers.get("content-type", ""),
                )
            except httpx.TimeoutException as exc:
                last_error = exc
                if attempt < self.settings.crawler_max_retries:
                    await asyncio.sleep(0.15 * (2**attempt))
                    continue
                raise CrawlerError(CrawlerErrorCode.TIMEOUT, "Source request timed out", True) from exc
            except httpx.HTTPStatusError as exc:
                last_error = exc
                retryable = exc.response.status_code >= 500
                if retryable and attempt < self.settings.crawler_max_retries:
                    await asyncio.sleep(0.15 * (2**attempt))
                    continue
                raise CrawlerError(CrawlerErrorCode.HTTP, "Source returned an HTTP error", retryable, exc.response.status_code) from exc
            except httpx.HTTPError as exc:
                last_error = exc
                if attempt < self.settings.crawler_max_retries:
                    await asyncio.sleep(0.15 * (2**attempt))
                    continue
                raise CrawlerError(CrawlerErrorCode.HTTP, "Source request failed", True) from exc
            except CrawlerError:
                raise
        raise CrawlerError(CrawlerErrorCode.HTTP, f"Source request failed: {last_error}", True)
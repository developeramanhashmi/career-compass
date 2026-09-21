from __future__ import annotations

from abc import ABC, abstractmethod
from urllib.parse import urlparse

from app.crawler.domain import DetectedProvider, RawJob
from app.crawler.errors import UnsupportedAdapterError
from app.crawler.http import CrawlerHttpClient


class BaseAdapter(ABC):
    provider: DetectedProvider

    @abstractmethod
    async def discover_jobs(self, source_url: str, client: CrawlerHttpClient) -> list[RawJob]:
        raise NotImplementedError

    async def fetch_job_details(self, job: RawJob, client: CrawlerHttpClient) -> RawJob:
        return job

    def normalize_url(self, url: str) -> str:
        parsed = urlparse(url)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("adapter URL must be absolute HTTP(S)")
        return url


class UnsupportedAdapter(BaseAdapter):
    def __init__(self, provider: DetectedProvider) -> None:
        self.provider = provider

    async def discover_jobs(self, source_url: str, client: CrawlerHttpClient) -> list[RawJob]:
        raise UnsupportedAdapterError(self.provider.value)
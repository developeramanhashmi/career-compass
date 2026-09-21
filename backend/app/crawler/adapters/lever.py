from urllib.parse import urlparse

from app.crawler.adapters.base import BaseAdapter
from app.crawler.domain import DetectedProvider, RawJob
from app.crawler.errors import CrawlerError, CrawlerErrorCode
from app.crawler.http import CrawlerHttpClient


class LeverAdapter(BaseAdapter):
    provider = DetectedProvider.LEVER

    async def discover_jobs(self, source_url: str, client: CrawlerHttpClient) -> list[RawJob]:
        parts = [part for part in urlparse(self.normalize_url(source_url)).path.split("/") if part]
        site = parts[0] if parts else ""
        if not site:
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Lever site identifier is missing")
        payload = (await client.get(f"https://api.lever.co/v0/postings/{site}?mode=json")).json()
        if not isinstance(payload, list):
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Unexpected Lever response")
        jobs: list[RawJob] = []
        for item in payload:
            if not isinstance(item, dict) or not item.get("text") or not item.get("hostedUrl"):
                continue
            categories = item.get("categories") if isinstance(item.get("categories"), dict) else {}
            jobs.append(RawJob(
                title=str(item["text"]), external_job_id=str(item.get("id")) if item.get("id") else None,
                source_url=str(item["hostedUrl"]), apply_url=str(item.get("applyUrl") or item["hostedUrl"]),
                description=item.get("descriptionPlain") or item.get("description"),
                location_text=categories.get("location"), employment_type=categories.get("commitment"),
                domain=categories.get("team"), raw_metadata={"provider": self.provider.value},
            ))
        return jobs
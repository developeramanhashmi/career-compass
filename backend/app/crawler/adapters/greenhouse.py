from urllib.parse import urlparse

from app.crawler.adapters.base import BaseAdapter
from app.crawler.domain import DetectedProvider, RawJob
from app.crawler.errors import CrawlerError, CrawlerErrorCode
from app.crawler.http import CrawlerHttpClient


class GreenhouseAdapter(BaseAdapter):
    provider = DetectedProvider.GREENHOUSE

    async def discover_jobs(self, source_url: str, client: CrawlerHttpClient) -> list[RawJob]:
        parts = [part for part in urlparse(self.normalize_url(source_url)).path.split("/") if part]
        # Hosted board and job-detail URLs both begin with the board token.
        token = parts[0] if parts else ""
        if not token:
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Greenhouse board token is missing")
        endpoint = f"https://boards-api.greenhouse.io/v1/boards/{token}/jobs"  # listing only; omit full descriptions to stay well under the response limit
        payload = (await client.get(endpoint)).json()
        if not isinstance(payload, dict) or not isinstance(payload.get("jobs"), list):
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Unexpected Greenhouse response")
        jobs: list[RawJob] = []
        for item in payload["jobs"]:
            if not isinstance(item, dict) or not item.get("title") or not item.get("absolute_url"):
                continue
            location = item.get("location") if isinstance(item.get("location"), dict) else {}
            jobs.append(RawJob(
                title=str(item["title"]), external_job_id=str(item.get("id")) if item.get("id") is not None else None,
                source_url=str(item["absolute_url"]), apply_url=str(item["absolute_url"]),
                description=None, location_text=location.get("name"),
                last_updated_at=item.get("updated_at"), raw_metadata={"provider": self.provider.value},
            ))
        return jobs
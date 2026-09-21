from urllib.parse import urlparse

from app.crawler.adapters.base import BaseAdapter
from app.crawler.domain import DetectedProvider, RawJob
from app.crawler.errors import CrawlerError, CrawlerErrorCode
from app.crawler.http import CrawlerHttpClient


class AshbyAdapter(BaseAdapter):
    provider = DetectedProvider.ASHBY

    async def discover_jobs(self, source_url: str, client: CrawlerHttpClient) -> list[RawJob]:
        parts = [part for part in urlparse(self.normalize_url(source_url)).path.split("/") if part]
        board = parts[0] if parts else ""
        if not board:
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Ashby board identifier is missing")
        payload = (await client.get(f"https://api.ashbyhq.com/posting-api/job-board/{board}")).json()
        postings = payload.get("jobs") if isinstance(payload, dict) else None
        if not isinstance(postings, list):
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Unexpected Ashby response")
        jobs: list[RawJob] = []
        for item in postings:
            if not isinstance(item, dict) or not item.get("title") or not item.get("jobUrl"):
                continue
            jobs.append(RawJob(
                title=str(item["title"]), external_job_id=str(item.get("id")) if item.get("id") else None,
                source_url=str(item["jobUrl"]), apply_url=str(item.get("applyUrl") or item["jobUrl"]),
                description=item.get("descriptionPlain") or item.get("descriptionHtml"),
                location_text=item.get("location"), employment_type=item.get("employmentType"),
                work_mode="remote" if item.get("isRemote") is True else None,
                opening_date=item.get("publishedAt"), raw_metadata={"provider": self.provider.value},
            ))
        return jobs
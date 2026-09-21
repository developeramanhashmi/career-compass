from app.crawler.adapters.base import BaseAdapter
from app.crawler.domain import DetectedProvider, RawJob
from app.crawler.errors import CrawlerError, CrawlerErrorCode
from app.crawler.http import CrawlerHttpClient


class WorkdayAdapter(BaseAdapter):
    provider = DetectedProvider.WORKDAY

    async def discover_jobs(self, source_url: str, client: CrawlerHttpClient) -> list[RawJob]:
        result = await client.get(self.normalize_url(source_url))
        if "json" not in result.content_type.casefold():
            raise CrawlerError(
                CrawlerErrorCode.UNSUPPORTED,
                "Workday tenant endpoint requires source-specific configuration",
            )
        payload = result.json()
        postings = payload.get("jobPostings") if isinstance(payload, dict) else None
        if not isinstance(postings, list):
            raise CrawlerError(CrawlerErrorCode.INVALID_RESPONSE, "Unexpected Workday response")
        jobs: list[RawJob] = []
        for item in postings:
            if not isinstance(item, dict) or not item.get("title") or not item.get("externalPath"):
                continue
            job_url = str(item["externalPath"])
            if job_url.startswith("/"):
                from urllib.parse import urljoin
                job_url = urljoin(source_url, job_url)
            jobs.append(RawJob(
                title=str(item["title"]), external_job_id=str(item.get("bulletFields", [""])[0] or "") or None,
                source_url=job_url, apply_url=job_url, location_text=item.get("locationsText"),
                opening_date=item.get("postedOn"), raw_metadata={"provider": self.provider.value},
            ))
        return jobs
from __future__ import annotations

import json
from html.parser import HTMLParser
from urllib.parse import urljoin

from app.crawler.adapters.base import BaseAdapter
from app.crawler.domain import DetectedProvider, RawJob
from app.crawler.http import CrawlerHttpClient


class _JsonLdParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.collecting = False
        self.buffer: list[str] = []
        self.documents: list[object] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        self.collecting = tag.casefold() == "script" and (values.get("type") or "").casefold() == "application/ld+json"
        if self.collecting:
            self.buffer = []

    def handle_data(self, data: str) -> None:
        if self.collecting:
            self.buffer.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.casefold() == "script" and self.collecting:
            try:
                self.documents.append(json.loads("".join(self.buffer)))
            except ValueError:
                pass
            self.collecting = False


def _walk(value: object):
    if isinstance(value, dict):
        if value.get("@type") == "JobPosting":
            yield value
        for child in value.values():
            yield from _walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from _walk(child)


class GenericAdapter(BaseAdapter):
    provider = DetectedProvider.GENERIC

    async def discover_jobs(self, source_url: str, client: CrawlerHttpClient) -> list[RawJob]:
        result = await client.get(self.normalize_url(source_url))
        parser = _JsonLdParser()
        parser.feed(result.text)
        jobs: list[RawJob] = []
        for item in _walk(parser.documents):
            title = item.get("title")
            job_url = item.get("url") or item.get("directApply")
            if not isinstance(title, str) or not isinstance(job_url, str):
                continue
            location = item.get("jobLocation")
            location_text = None
            if isinstance(location, dict):
                address = location.get("address")
                if isinstance(address, dict):
                    location_text = ", ".join(str(address[key]) for key in ("addressLocality", "addressRegion", "addressCountry") if address.get(key)) or None
            absolute_url = urljoin(result.url, job_url)
            jobs.append(RawJob(
                title=title, external_job_id=str(item.get("identifier")) if isinstance(item.get("identifier"), str) else None,
                source_url=absolute_url, apply_url=absolute_url, description=item.get("description"),
                location_text=location_text, employment_type=item.get("employmentType"),
                opening_date=item.get("datePosted"), application_deadline=item.get("validThrough"),
                raw_metadata={"provider": self.provider.value},
            ))
        return jobs
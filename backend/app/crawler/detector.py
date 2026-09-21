from __future__ import annotations

import re
from urllib.parse import urlparse

from app.crawler.domain import DetectedProvider, SourceDetection
from app.models.enums import SourceType


_HOST_RULES: tuple[tuple[DetectedProvider, tuple[str, ...]], ...] = (
    (DetectedProvider.GREENHOUSE, ("greenhouse.io", "boards.greenhouse.io")),
    (DetectedProvider.LEVER, ("lever.co", "jobs.lever.co")),
    (DetectedProvider.ASHBY, ("ashbyhq.com", "jobs.ashbyhq.com")),
    (DetectedProvider.WORKDAY, ("myworkdayjobs.com", "workday.com")),
    (DetectedProvider.SMARTRECRUITERS, ("smartrecruiters.com", "jobs.smartrecruiters.com")),
    (DetectedProvider.ICIMS, ("icims.com", "careers-")),
    (DetectedProvider.LINKEDIN, ("linkedin.com",)),
)

_HTML_RULES: tuple[tuple[DetectedProvider, tuple[str, ...]], ...] = (
    (DetectedProvider.GREENHOUSE, ("greenhouse.io", "grnh.se")),
    (DetectedProvider.LEVER, ("lever.co", "lever-jobs")),
    (DetectedProvider.ASHBY, ("ashbyhq.com", "ashby-job-board")),
    (DetectedProvider.WORKDAY, ("myworkdayjobs.com", "workdayjobs")),
    (DetectedProvider.SMARTRECRUITERS, ("smartrecruiters.com",)),
    (DetectedProvider.ICIMS, ("icims.com", "iCIMS")),
)


def classify_source(url: str, *, final_url: str | None = None, html: str | None = None) -> SourceDetection:
    candidate = final_url or url
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("source URL must be absolute HTTP(S)")
    haystack = f"{parsed.hostname.casefold()}{parsed.path.casefold()}"
    for provider, markers in _HOST_RULES:
        if any(marker.casefold() in haystack for marker in markers):
            source_type = SourceType.LINKEDIN if provider is DetectedProvider.LINKEDIN else SourceType.ATS
            return SourceDetection(
                provider=provider,
                source_type=source_type,
                confidence=0.98,
                canonical_url=candidate,
                evidence=("url-pattern",),
            )
    html_sample = html[:1_000_000] if html else ""
    for provider, markers in _HTML_RULES:
        if any(re.search(re.escape(marker), html_sample, re.IGNORECASE) for marker in markers):
            return SourceDetection(
                provider=provider,
                source_type=SourceType.ATS,
                confidence=0.82,
                canonical_url=candidate,
                evidence=("html-identifier",),
            )
    return SourceDetection(
        provider=DetectedProvider.GENERIC,
        source_type=SourceType.COMPANY_CAREERS,
        confidence=0.55,
        canonical_url=candidate,
        evidence=("generic-career-page",),
    )
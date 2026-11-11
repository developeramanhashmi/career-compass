from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.crawler.domain import NormalizedJob, RawJob
from app.crawler.filters.direct_employer import evaluate_direct_employer
from app.crawler.normalization import normalize_job


class PortalJobPayload(BaseModel):
    model_config = ConfigDict(extra="allow")

    title: str
    company_name: str
    source_url: str
    apply_url: str | None = None
    portal_source: str = "internshala"  # e.g., 'internshala', 'indeed', 'naukri'
    description: str | None = None
    location_text: str | None = None
    employment_type: str | None = None
    work_mode: str | None = None
    experience_level: str | None = None
    opening_date: str | None = None
    application_deadline: str | None = None
    external_job_id: str | None = None
    domain: str | None = None
    raw_metadata: dict[str, Any] = Field(default_factory=dict)


def process_portal_job(
    payload: PortalJobPayload,
    *,
    company_id: uuid.UUID,
    source_id: uuid.UUID,
    now: datetime | None = None,
) -> tuple[bool, str, NormalizedJob | None]:
    """
    Validates that a portal job is from a direct employer and normalizes it.
    Returns (is_valid, status_or_reason, normalized_job).
    """
    is_direct, rejection_reason = evaluate_direct_employer(
        company_name=payload.company_name,
        description=payload.description,
        raw_metadata=payload.raw_metadata,
    )
    if not is_direct:
        return False, rejection_reason or "Rejected by direct employer filter", None

    raw_job = RawJob(
        title=payload.title,
        source_url=payload.source_url,
        apply_url=payload.apply_url or payload.source_url,
        external_job_id=payload.external_job_id,
        description=payload.description,
        location_text=payload.location_text,
        employment_type=payload.employment_type,
        work_mode=payload.work_mode,
        experience_level=payload.experience_level,
        opening_date=payload.opening_date,
        application_deadline=payload.application_deadline,
        domain=payload.domain,
        raw_metadata={
            **payload.raw_metadata,
            "portal_source": payload.portal_source,
            "is_direct_employer": True,
        },
    )

    observed_at = now or datetime.now(timezone.utc)
    normalized = normalize_job(
        raw_job,
        company_id=company_id,
        source_id=source_id,
        now=observed_at,
    )
    return True, "valid_direct_job", normalized

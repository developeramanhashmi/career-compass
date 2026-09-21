from __future__ import annotations

import uuid
from datetime import date, datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator

from app.models.enums import EmploymentType, ExperienceLevel, JobStatus, SourceType, WorkMode


class DetectedProvider(str, Enum):
    GREENHOUSE = "greenhouse"
    LEVER = "lever"
    ASHBY = "ashby"
    WORKDAY = "workday"
    SMARTRECRUITERS = "smartrecruiters"
    ICIMS = "icims"
    GENERIC = "generic"
    LINKEDIN = "linkedin"
    UNKNOWN = "unknown"


class SourceDetection(BaseModel):
    provider: DetectedProvider
    source_type: SourceType
    confidence: float = Field(ge=0, le=1)
    canonical_url: HttpUrl
    evidence: tuple[str, ...] = ()


class RawJob(BaseModel):
    model_config = ConfigDict(extra="allow")

    title: str
    source_url: str
    apply_url: str | None = None
    external_job_id: str | None = None
    description: str | None = None
    location_text: str | None = None
    employment_type: str | None = None
    work_mode: str | None = None
    experience_level: str | None = None
    opening_date: str | date | datetime | None = None
    application_deadline: str | date | datetime | None = None
    last_updated_at: str | datetime | None = None
    domain: str | None = None
    raw_metadata: dict[str, Any] = Field(default_factory=dict)


class NormalizedJob(BaseModel):
    model_config = ConfigDict(frozen=True)

    company_id: uuid.UUID
    source_id: uuid.UUID
    external_job_id: str | None = None
    source_fingerprint: str | None = None
    title: str = Field(min_length=1, max_length=500)
    description: str | None = None
    location_text: str | None = None
    work_mode: WorkMode = WorkMode.NOT_SPECIFIED
    employment_type: EmploymentType = EmploymentType.NOT_SPECIFIED
    experience_level: ExperienceLevel = ExperienceLevel.NOT_SPECIFIED
    domain: str | None = None
    opening_date: date | None = None
    application_deadline: date | None = None
    source_url: HttpUrl
    apply_url: HttpUrl
    first_seen_at: datetime
    last_seen_at: datetime
    last_updated_at: datetime | None = None
    status: JobStatus = JobStatus.ACTIVE

    @model_validator(mode="after")
    def validate_identity_and_time(self) -> "NormalizedJob":
        if not self.external_job_id and not self.source_fingerprint:
            raise ValueError("source identity is required")
        timestamps = [self.first_seen_at, self.last_seen_at]
        if self.last_updated_at is not None:
            timestamps.append(self.last_updated_at)
        if any(value.tzinfo is None or value.utcoffset() is None for value in timestamps):
            raise ValueError("timestamps must be timezone-aware")
        if self.last_seen_at < self.first_seen_at:
            raise ValueError("last_seen_at cannot precede first_seen_at")
        return self


class PersistResult(str, Enum):
    ADDED = "added"
    UPDATED = "updated"
    UNCHANGED = "unchanged"


class SourceCrawlResult(BaseModel):
    discovered: int = 0
    added: int = 0
    updated: int = 0
    unchanged: int = 0
    rejected: int = 0
    errors: list[str] = Field(default_factory=list)
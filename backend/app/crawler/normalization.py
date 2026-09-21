from __future__ import annotations

import re
import uuid
from datetime import date, datetime, timezone

from app.crawler.domain import NormalizedJob, RawJob
from app.crawler.fingerprint import source_fingerprint
from app.models.enums import EmploymentType, ExperienceLevel, WorkMode


def _date(value: str | date | datetime | None) -> date | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    cleaned = value.strip().replace("Z", "+00:00")
    try:
        return datetime.fromisoformat(cleaned).date()
    except ValueError:
        try:
            return date.fromisoformat(cleaned)
        except ValueError:
            return None


def _datetime(value: str | datetime | None) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        result = value
    else:
        try:
            result = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
        except ValueError:
            return None
    return result if result.tzinfo is not None else result.replace(tzinfo=timezone.utc)


def _enum_value(value: str | None, enum_type, aliases: dict[str, object]):
    if not value:
        return enum_type.NOT_SPECIFIED
    key = re.sub(r"[^a-z]+", "_", value.casefold()).strip("_")
    return aliases.get(key, enum_type.NOT_SPECIFIED)


_EMPLOYMENT = {
    "full_time": EmploymentType.FULL_TIME, "fulltime": EmploymentType.FULL_TIME,
    "part_time": EmploymentType.PART_TIME, "contract": EmploymentType.CONTRACT,
    "intern": EmploymentType.INTERNSHIP, "internship": EmploymentType.INTERNSHIP,
    "temporary": EmploymentType.TEMPORARY, "freelance": EmploymentType.FREELANCE,
}
_WORK_MODE = {
    "remote": WorkMode.REMOTE, "hybrid": WorkMode.HYBRID,
    "on_site": WorkMode.ONSITE, "onsite": WorkMode.ONSITE,
    "flexible": WorkMode.FLEXIBLE,
}
_EXPERIENCE = {
    "internship": ExperienceLevel.INTERNSHIP, "fresher": ExperienceLevel.FRESHER,
    "entry": ExperienceLevel.ENTRY, "entry_level": ExperienceLevel.ENTRY,
    "mid": ExperienceLevel.MID, "mid_level": ExperienceLevel.MID,
    "senior": ExperienceLevel.SENIOR, "lead": ExperienceLevel.LEAD,
    "manager": ExperienceLevel.MANAGER,
}


def normalize_job(raw: RawJob, *, company_id: uuid.UUID, source_id: uuid.UUID, now: datetime | None = None) -> NormalizedJob:
    observed_at = now or datetime.now(timezone.utc)
    title = re.sub(r"\s+", " ", raw.title).strip()
    source_url = raw.source_url.strip()
    apply_url = (raw.apply_url or source_url).strip()
    external_id = raw.external_job_id.strip() if raw.external_job_id else None
    fingerprint = None if external_id else source_fingerprint(
        title=title,
        location_text=raw.location_text,
        source_url=source_url,
    )
    return NormalizedJob(
        company_id=company_id,
        source_id=source_id,
        external_job_id=external_id,
        source_fingerprint=fingerprint,
        title=title,
        description=raw.description,
        location_text=raw.location_text,
        work_mode=_enum_value(raw.work_mode, WorkMode, _WORK_MODE),
        employment_type=_enum_value(raw.employment_type, EmploymentType, _EMPLOYMENT),
        experience_level=_enum_value(raw.experience_level, ExperienceLevel, _EXPERIENCE),
        domain=raw.domain,
        opening_date=_date(raw.opening_date),
        application_deadline=_date(raw.application_deadline),
        source_url=source_url,
        apply_url=apply_url,
        first_seen_at=observed_at,
        last_seen_at=observed_at,
        last_updated_at=_datetime(raw.last_updated_at),
    )
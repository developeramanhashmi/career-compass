import uuid
from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from app.crawler.domain import RawJob
from app.crawler.normalization import normalize_job
from app.models.enums import EmploymentType, ExperienceLevel, WorkMode


def test_normalization_preserves_original_location_and_separate_urls():
    raw = RawJob(
        title="  Data   Analyst  ", location_text="Hyderabad / Remote — IN",
        source_url="https://jobs.example/42", apply_url="https://apply.example/42",
        employment_type="Full Time", work_mode="Remote", experience_level="Entry Level",
        opening_date="2026-01-10", application_deadline=None,
    )
    result = normalize_job(raw, company_id=uuid.uuid4(), source_id=uuid.uuid4(), now=datetime.now(timezone.utc))
    assert result.title == "Data Analyst"
    assert result.location_text == "Hyderabad / Remote — IN"
    assert str(result.source_url) == "https://jobs.example/42"
    assert str(result.apply_url) == "https://apply.example/42"
    assert result.employment_type is EmploymentType.FULL_TIME
    assert result.work_mode is WorkMode.REMOTE
    assert result.experience_level is ExperienceLevel.ENTRY
    assert result.application_deadline is None
    assert result.source_fingerprint


def test_unknown_enums_are_not_specified():
    result = normalize_job(
        RawJob(title="Role", source_url="https://example.test/job", employment_type="mystery"),
        company_id=uuid.uuid4(), source_id=uuid.uuid4(), now=datetime.now(timezone.utc),
    )
    assert result.employment_type is EmploymentType.NOT_SPECIFIED
    assert result.work_mode is WorkMode.NOT_SPECIFIED


def test_blank_title_is_rejected():
    with pytest.raises(ValidationError):
        normalize_job(
            RawJob(title="   ", source_url="https://example.test/job"),
            company_id=uuid.uuid4(), source_id=uuid.uuid4(), now=datetime.now(timezone.utc),
        )
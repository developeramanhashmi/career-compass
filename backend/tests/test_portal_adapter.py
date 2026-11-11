import uuid
from datetime import datetime, timezone

from app.crawler.adapters.portal_adapter import PortalJobPayload, process_portal_job
from app.models.enums import EmploymentType, WorkMode


def test_portal_direct_job_is_normalized_successfully():
    cid = uuid.uuid4()
    sid = uuid.uuid4()
    payload = PortalJobPayload(
        title="Full Stack Developer",
        company_name="Razorpay Software Pvt Ltd",
        source_url="https://internshala.com/job/detail/full-stack-developer-123",
        apply_url="https://razorpay.com/careers/apply-123",
        portal_source="internshala",
        description="Build high-scale fintech solutions.",
        location_text="Bangalore, Karnataka",
        employment_type="full_time",
        work_mode="hybrid",
    )

    is_valid, reason, normalized = process_portal_job(payload, company_id=cid, source_id=sid)
    assert is_valid is True
    assert reason == "valid_direct_job"
    assert normalized is not None
    assert normalized.title == "Full Stack Developer"
    assert normalized.employment_type is EmploymentType.FULL_TIME
    assert normalized.work_mode is WorkMode.HYBRID
    assert str(normalized.apply_url) == "https://razorpay.com/careers/apply-123"


def test_portal_agency_job_is_rejected():
    cid = uuid.uuid4()
    sid = uuid.uuid4()
    payload = PortalJobPayload(
        title="Java Developer",
        company_name="Universal Placement & HR Consultancy",
        source_url="https://internshala.com/job/detail/java-developer-456",
        portal_source="internshala",
        description="Top client hiring through agency.",
    )

    is_valid, reason, normalized = process_portal_job(payload, company_id=cid, source_id=sid)
    assert is_valid is False
    assert "agency/consultancy" in reason
    assert normalized is None

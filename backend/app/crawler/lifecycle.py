from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from sqlalchemy import or_, update
from sqlalchemy.orm import Session

from app.models.enums import JobStatus
from app.models.models import Job


def is_job_expired(
    application_deadline: date | None,
    first_seen_at: datetime,
    now: datetime | None = None,
) -> tuple[bool, str | None]:
    """
    Pure evaluation of whether a job should be marked expired:
    1. If application_deadline < today -> (True, "deadline_passed")
    2. If application_deadline is None and first_seen_at > 30 days old -> (True, "30_days_expired")
    3. Otherwise -> (False, None)
    """
    observed_at = now or datetime.now(timezone.utc)
    today = observed_at.date()

    if application_deadline is not None:
        if application_deadline < today:
            return True, "deadline_passed"
        return False, None

    stale_cutoff = observed_at - timedelta(days=30)
    if first_seen_at < stale_cutoff:
        return True, "30_days_expired"

    return False, None


def expire_stale_jobs(session: Session, now: datetime | None = None) -> int:
    """
    Updates active jobs in database to 'expired' based on deadline and 30-day rules.
    Returns the count of expired jobs.
    """
    observed_at = now or datetime.now(timezone.utc)
    today = observed_at.date()
    stale_cutoff = observed_at - timedelta(days=30)

    stmt = (
        update(Job)
        .where(
            Job.status == JobStatus.ACTIVE,
            or_(
                (Job.application_deadline.is_not(None)) & (Job.application_deadline < today),
                (Job.application_deadline.is_(None)) & (Job.first_seen_at < stale_cutoff),
            ),
        )
        .values(
            status=JobStatus.EXPIRED,
            last_updated_at=observed_at,
        )
    )

    result = session.execute(stmt)
    session.flush()
    return int(result.rowcount)

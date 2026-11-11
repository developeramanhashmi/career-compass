from datetime import date, datetime, timedelta, timezone
from unittest.mock import MagicMock

from app.crawler.lifecycle import expire_stale_jobs, is_job_expired


def test_job_with_past_deadline_is_expired():
    now = datetime(2026, 11, 11, 12, 0, tzinfo=timezone.utc)
    yesterday = date(2026, 11, 10)
    first_seen = now - timedelta(days=5)

    expired, reason = is_job_expired(yesterday, first_seen, now=now)
    assert expired is True
    assert reason == "deadline_passed"


def test_job_with_future_deadline_remains_active():
    now = datetime(2026, 11, 11, 12, 0, tzinfo=timezone.utc)
    next_week = date(2026, 11, 18)
    first_seen = now - timedelta(days=10)

    expired, reason = is_job_expired(next_week, first_seen, now=now)
    assert expired is False
    assert reason is None


def test_job_without_deadline_older_than_30_days_expires():
    now = datetime(2026, 11, 11, 12, 0, tzinfo=timezone.utc)
    old_seen = now - timedelta(days=31)

    expired, reason = is_job_expired(None, old_seen, now=now)
    assert expired is True
    assert reason == "30_days_expired"


def test_job_without_deadline_newer_than_30_days_remains_active():
    now = datetime(2026, 11, 11, 12, 0, tzinfo=timezone.utc)
    fresh_seen = now - timedelta(days=20)

    expired, reason = is_job_expired(None, fresh_seen, now=now)
    assert expired is False
    assert reason is None


def test_expire_stale_jobs_executes_and_flushes():
    mock_session = MagicMock()
    mock_result = MagicMock()
    mock_result.rowcount = 4
    mock_session.execute.return_value = mock_result

    count = expire_stale_jobs(mock_session)
    assert count == 4
    mock_session.execute.assert_called_once()
    mock_session.flush.assert_called_once()

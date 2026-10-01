from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.crawler.domain import NormalizedJob, PersistResult
from app.crawler.fingerprint import content_hash
from app.crawler.fingerprint import source_identity_key
from app.models.models import Job, JobSourceSnapshot


_MUTABLE_FIELDS = (
    "title", "description", "location_text", "work_mode", "employment_type",
    "experience_level", "domain", "opening_date", "application_deadline",
    "source_url", "apply_url", "last_updated_at", "status",
)


class JobRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def find_existing(self, job: NormalizedJob) -> Job | None:
        query = select(Job).where(Job.company_id == job.company_id, Job.source_id == job.source_id)
        identity_type, identity_value = source_identity_key(
            external_job_id=job.external_job_id,
            fingerprint=job.source_fingerprint,
        )
        if identity_type == "external_job_id":
            query = query.where(Job.external_job_id == identity_value)
        else:
            query = query.where(Job.external_job_id.is_(None), Job.source_fingerprint == identity_value)
        return self.session.scalar(query)

    def persist(self, normalized: NormalizedJob, *, crawled_at: datetime) -> tuple[PersistResult, Job]:
        existing = self.find_existing(normalized)
        incoming_hash = self._snapshot_hash(normalized)
        if existing is None:
            job = Job(
                company_id=normalized.company_id,
                source_id=normalized.source_id,
                external_job_id=normalized.external_job_id,
                source_fingerprint=normalized.source_fingerprint,
                title=normalized.title,
                description=normalized.description,
                location_text=normalized.location_text,
                work_mode=normalized.work_mode,
                employment_type=normalized.employment_type,
                experience_level=normalized.experience_level,
                domain=normalized.domain,
                opening_date=normalized.opening_date,
                application_deadline=normalized.application_deadline,
                source_url=str(normalized.source_url),
                apply_url=str(normalized.apply_url),
                first_seen_at=normalized.first_seen_at,
                last_seen_at=normalized.last_seen_at,
                last_updated_at=normalized.last_updated_at,
                status=normalized.status,
            )
            self.session.add(job)
            self.session.flush()
            self._add_snapshot(job, normalized, incoming_hash, crawled_at)
            return PersistResult.ADDED, job

        previous_hash = self._model_hash(existing)
        existing.last_seen_at = normalized.last_seen_at
        for field in _MUTABLE_FIELDS:
            value = getattr(normalized, field)
            if field in {"source_url", "apply_url"}:
                value = str(value)
            setattr(existing, field, value)
        changed = previous_hash != incoming_hash
        if changed:
            self._add_snapshot(existing, normalized, incoming_hash, crawled_at)
        return (PersistResult.UPDATED if changed else PersistResult.UNCHANGED), existing

    @staticmethod
    def _snapshot_hash(job: NormalizedJob) -> str:
        return content_hash({field: getattr(job, field) for field in _MUTABLE_FIELDS})

    @staticmethod
    def _model_hash(job: Job) -> str:
        return content_hash({field: getattr(job, field) for field in _MUTABLE_FIELDS})

    def _add_snapshot(self, job: Job, normalized: NormalizedJob, source_hash: str, crawled_at: datetime) -> None:
        self.session.add(JobSourceSnapshot(
            job_id=job.id,
            source_id=job.source_id,
            crawled_at=crawled_at,
            source_hash=source_hash,
            title_hash=content_hash(normalized.title),
            description_hash=content_hash(normalized.description),
            location_hash=content_hash(normalized.location_text),
            content_hash=source_hash,
        ))
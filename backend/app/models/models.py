from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Enum as SQLEnum,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import (
    AtsProvider,
    CompanyStatus,
    CrawlStatus,
    EmploymentType,
    ExperienceLevel,
    JobStatus,
    SourceType,
    WorkMode,
)


def enum_type(enum: type, name: str) -> SQLEnum:
    return SQLEnum(enum, name=name, values_callable=lambda members: [item.value for item in members])


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )


class Company(TimestampMixin, Base):
    __tablename__ = "companies"
    __table_args__ = (
        Index("ix_companies_status", "status"),
        Index("ix_companies_name", "name"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    website_url: Mapped[str] = mapped_column(Text, nullable=False)
    career_url: Mapped[str | None] = mapped_column(Text)
    linkedin_url: Mapped[str | None] = mapped_column(Text)
    logo_url: Mapped[str | None] = mapped_column(Text)
    description: Mapped[str | None] = mapped_column(Text)
    tagline: Mapped[str | None] = mapped_column(Text)
    industry: Mapped[str | None] = mapped_column(String(255))
    company_size: Mapped[str | None] = mapped_column(String(100))
    country: Mapped[str | None] = mapped_column(String(100))
    status: Mapped[CompanyStatus] = mapped_column(
        enum_type(CompanyStatus, "company_status"), nullable=False, default=CompanyStatus.ACTIVE,
        server_default=CompanyStatus.ACTIVE.value,
    )

    career_sources: Mapped[list[CareerSource]] = relationship(back_populates="company")
    jobs: Mapped[list[Job]] = relationship(back_populates="company", overlaps="source,jobs")
    crawl_logs: Mapped[list[CrawlLog]] = relationship(
        back_populates="company", overlaps="source,crawl_logs"
    )


class CareerSource(TimestampMixin, Base):
    __tablename__ = "career_sources"
    __table_args__ = (
        UniqueConstraint("company_id", "url", name="uq_career_sources_company_id_url"),
        UniqueConstraint("company_id", "id", name="uq_career_sources_company_id_id"),
        Index("ix_career_sources_company_id", "company_id"),
        Index("ix_career_sources_ats_provider", "ats_provider"),
        Index("ix_career_sources_is_active", "is_active"),
        Index(
            "uq_career_sources_primary_per_company",
            "company_id",
            unique=True,
            postgresql_where=text("is_primary"),
        ),
        CheckConstraint(
            "NOT (source_type = 'linkedin' AND is_primary)",
            name="linkedin_not_primary",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    company_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("companies.id", ondelete="RESTRICT"), nullable=False
    )
    url: Mapped[str] = mapped_column(Text, nullable=False)
    source_type: Mapped[SourceType] = mapped_column(enum_type(SourceType, "source_type"), nullable=False)
    ats_provider: Mapped[AtsProvider | None] = mapped_column(enum_type(AtsProvider, "ats_provider"))
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default=text("false"))
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default=text("true"))
    last_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_success_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error: Mapped[str | None] = mapped_column(Text)

    company: Mapped[Company] = relationship(back_populates="career_sources")
    jobs: Mapped[list[Job]] = relationship(back_populates="source", overlaps="company,jobs")
    crawl_logs: Mapped[list[CrawlLog]] = relationship(
        back_populates="source", overlaps="company,crawl_logs"
    )


class Job(TimestampMixin, Base):
    __tablename__ = "jobs"
    __table_args__ = (
        ForeignKeyConstraint(
            ["company_id", "source_id"],
            ["career_sources.company_id", "career_sources.id"],
            name="fk_jobs_company_id_source_id_career_sources",
            ondelete="RESTRICT",
        ),
        CheckConstraint(
            "salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max",
            name="salary_range",
        ),
        CheckConstraint("salary_min IS NULL OR salary_min >= 0", name="salary_min_nonnegative"),
        CheckConstraint("salary_max IS NULL OR salary_max >= 0", name="salary_max_nonnegative"),
        CheckConstraint("last_seen_at >= first_seen_at", name="seen_at_order"),
        UniqueConstraint("id", "source_id", name="uq_jobs_id_source_id"),
        Index("ix_jobs_company_id", "company_id"),
        Index("ix_jobs_source_id", "source_id"),
        Index("ix_jobs_status", "status"),
        Index("ix_jobs_work_mode", "work_mode"),
        Index("ix_jobs_employment_type", "employment_type"),
        Index("ix_jobs_experience_level", "experience_level"),
        Index("ix_jobs_domain", "domain"),
        Index("ix_jobs_country", "country"),
        Index("ix_jobs_city", "city"),
        Index("ix_jobs_opening_date", "opening_date"),
        Index("ix_jobs_application_deadline", "application_deadline"),
        Index("ix_jobs_last_seen_at", "last_seen_at"),
        Index("ix_jobs_external_job_id", "external_job_id"),
        Index("ix_jobs_status_last_seen_at", "status", text("last_seen_at DESC")),
        Index(
            "uq_jobs_source_external_job_id",
            "company_id", "source_id", "external_job_id",
            unique=True,
            postgresql_where=text("external_job_id IS NOT NULL"),
        ),
        Index(
            "uq_jobs_source_fingerprint",
            "company_id", "source_id", "source_fingerprint",
            unique=True,
            postgresql_where=text("external_job_id IS NULL AND source_fingerprint IS NOT NULL"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    company_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("companies.id", ondelete="RESTRICT"), nullable=False
    )
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    external_job_id: Mapped[str | None] = mapped_column(String(255))
    source_fingerprint: Mapped[str | None] = mapped_column(String(128))
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    slug: Mapped[str | None] = mapped_column(String(500))
    description: Mapped[str | None] = mapped_column(Text)
    location_text: Mapped[str | None] = mapped_column(Text)
    country: Mapped[str | None] = mapped_column(String(100))
    city: Mapped[str | None] = mapped_column(String(150))
    state: Mapped[str | None] = mapped_column(String(150))
    work_mode: Mapped[WorkMode] = mapped_column(
        enum_type(WorkMode, "work_mode"), nullable=False,
        default=WorkMode.NOT_SPECIFIED, server_default=WorkMode.NOT_SPECIFIED.value,
    )
    employment_type: Mapped[EmploymentType] = mapped_column(
        enum_type(EmploymentType, "employment_type"), nullable=False,
        default=EmploymentType.NOT_SPECIFIED, server_default=EmploymentType.NOT_SPECIFIED.value,
    )
    experience_level: Mapped[ExperienceLevel] = mapped_column(
        enum_type(ExperienceLevel, "experience_level"), nullable=False,
        default=ExperienceLevel.NOT_SPECIFIED, server_default=ExperienceLevel.NOT_SPECIFIED.value,
    )
    domain: Mapped[str | None] = mapped_column(String(255))
    salary_min: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    salary_max: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    salary_currency: Mapped[str | None] = mapped_column(String(3))
    opening_date: Mapped[date | None] = mapped_column(Date)
    application_deadline: Mapped[date | None] = mapped_column(Date)
    source_url: Mapped[str] = mapped_column(Text, nullable=False)
    apply_url: Mapped[str] = mapped_column(Text, nullable=False)
    first_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[JobStatus] = mapped_column(enum_type(JobStatus, "job_status"), nullable=False)

    company: Mapped[Company] = relationship(
        back_populates="jobs", foreign_keys=[company_id], overlaps="source,jobs"
    )
    source: Mapped[CareerSource] = relationship(
        back_populates="jobs", foreign_keys=[company_id, source_id], overlaps="company,jobs"
    )
    job_skills: Mapped[list[JobSkill]] = relationship(back_populates="job", cascade="all, delete-orphan")
    snapshots: Mapped[list[JobSourceSnapshot]] = relationship(back_populates="job", cascade="all, delete-orphan")


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    job_skills: Mapped[list[JobSkill]] = relationship(back_populates="skill", cascade="all, delete-orphan")


class JobSkill(Base):
    __tablename__ = "job_skills"

    job_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("jobs.id", ondelete="CASCADE"), primary_key=True)
    skill_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True)

    job: Mapped[Job] = relationship(back_populates="job_skills")
    skill: Mapped[Skill] = relationship(back_populates="job_skills")


class Location(Base):
    __tablename__ = "locations"
    __table_args__ = (
        CheckConstraint("latitude IS NULL OR latitude BETWEEN -90 AND 90", name="latitude_range"),
        CheckConstraint("longitude IS NULL OR longitude BETWEEN -180 AND 180", name="longitude_range"),
        Index("ix_locations_country_city", "country", "city"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    city: Mapped[str | None] = mapped_column(String(150))
    state: Mapped[str | None] = mapped_column(String(150))
    country: Mapped[str | None] = mapped_column(String(100))
    country_code: Mapped[str | None] = mapped_column(String(2))
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())


class CrawlRun(Base):
    __tablename__ = "crawl_runs"
    __table_args__ = (
        CheckConstraint(
            "companies_targeted >= 0 AND companies_successful >= 0 AND companies_failed >= 0 "
            "AND jobs_found >= 0 AND jobs_added >= 0 AND jobs_updated >= 0 "
            "AND jobs_removed >= 0 AND error_count >= 0",
            name="counts_nonnegative",
        ),
        CheckConstraint("finished_at IS NULL OR finished_at >= started_at", name="finished_at_order"),
        Index("ix_crawl_runs_status_started_at", "status", text("started_at DESC")),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[CrawlStatus] = mapped_column(enum_type(CrawlStatus, "crawl_status"), nullable=False)
    companies_targeted: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    companies_successful: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    companies_failed: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    jobs_found: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    jobs_added: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    jobs_updated: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    jobs_removed: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    error_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    logs: Mapped[list[CrawlLog]] = relationship(back_populates="crawl_run", cascade="all, delete-orphan")


class CrawlLog(Base):
    __tablename__ = "crawl_logs"
    __table_args__ = (
        ForeignKeyConstraint(
            ["company_id", "source_id"],
            ["career_sources.company_id", "career_sources.id"],
            name="fk_crawl_logs_company_id_source_id_career_sources",
            ondelete="RESTRICT",
        ),
        CheckConstraint(
            "jobs_found >= 0 AND jobs_added >= 0 AND jobs_updated >= 0 "
            "AND jobs_removed >= 0 AND retry_count >= 0",
            name="counts_nonnegative",
        ),
        CheckConstraint("finished_at IS NULL OR finished_at >= started_at", name="finished_at_order"),
        Index("ix_crawl_logs_crawl_run_id", "crawl_run_id"),
        Index("ix_crawl_logs_company_id", "company_id"),
        Index("ix_crawl_logs_source_id", "source_id"),
        Index("ix_crawl_logs_status", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    crawl_run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("crawl_runs.id", ondelete="CASCADE"), nullable=False)
    company_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("companies.id", ondelete="RESTRICT"), nullable=False)
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[CrawlStatus] = mapped_column(enum_type(CrawlStatus, "crawl_status"), nullable=False)
    http_status: Mapped[int | None] = mapped_column(Integer)
    jobs_found: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    jobs_added: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    jobs_updated: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    jobs_removed: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    error_type: Mapped[str | None] = mapped_column(String(255))
    error_message: Mapped[str | None] = mapped_column(Text)
    retry_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    crawl_run: Mapped[CrawlRun] = relationship(back_populates="logs")
    company: Mapped[Company] = relationship(
        back_populates="crawl_logs", overlaps="source,crawl_logs"
    )
    source: Mapped[CareerSource] = relationship(
        back_populates="crawl_logs", overlaps="company,crawl_logs"
    )


class JobSourceSnapshot(Base):
    __tablename__ = "job_source_snapshots"
    __table_args__ = (
        ForeignKeyConstraint(
            ["job_id", "source_id"],
            ["jobs.id", "jobs.source_id"],
            name="fk_job_source_snapshots_job_id_source_id_jobs",
            ondelete="CASCADE",
        ),
        Index("ix_job_source_snapshots_job_id", "job_id"),
        Index("ix_job_source_snapshots_source_id", "source_id"),
        Index("ix_job_source_snapshots_source_crawled_at", "source_id", text("crawled_at DESC")),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    job_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("career_sources.id", ondelete="RESTRICT"), nullable=False)
    crawled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    source_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    title_hash: Mapped[str | None] = mapped_column(String(128))
    description_hash: Mapped[str | None] = mapped_column(String(128))
    location_hash: Mapped[str | None] = mapped_column(String(128))
    content_hash: Mapped[str | None] = mapped_column(String(128))

    job: Mapped[Job] = relationship(back_populates="snapshots")
    source: Mapped[CareerSource] = relationship(overlaps="job,snapshots")

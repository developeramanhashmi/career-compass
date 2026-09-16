"""Create the JobScope database foundation.

Revision ID: 0001_jobscope_foundation
Revises: None
"""
from collections.abc import Sequence
from pathlib import Path

from alembic import op

revision: str = "0001_jobscope_foundation"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    sql_path = Path(__file__).with_suffix(".sql")
    connection = op.get_bind()
    connection.exec_driver_sql(sql_path.read_text(encoding="utf-8"))


def downgrade() -> None:
    connection = op.get_bind()
    connection.exec_driver_sql(
        """
        DROP TRIGGER IF EXISTS set_jobs_updated_at ON jobs;
        DROP TRIGGER IF EXISTS set_career_sources_updated_at ON career_sources;
        DROP TRIGGER IF EXISTS set_companies_updated_at ON companies;
        DROP FUNCTION IF EXISTS public.set_updated_at();
        DROP TABLE IF EXISTS job_source_snapshots;
        DROP TABLE IF EXISTS job_skills;
        DROP TABLE IF EXISTS crawl_logs;
        DROP TABLE IF EXISTS jobs;
        DROP TABLE IF EXISTS crawl_runs;
        DROP TABLE IF EXISTS locations;
        DROP TABLE IF EXISTS skills;
        DROP TABLE IF EXISTS career_sources;
        DROP TABLE IF EXISTS companies;
        DROP TYPE IF EXISTS crawl_status;
        DROP TYPE IF EXISTS job_status;
        DROP TYPE IF EXISTS experience_level;
        DROP TYPE IF EXISTS employment_type;
        DROP TYPE IF EXISTS work_mode;
        DROP TYPE IF EXISTS ats_provider;
        DROP TYPE IF EXISTS source_type;
        DROP TYPE IF EXISTS company_status;
        """
    )

# JobScope database foundation

## Scope
- Keep the existing frontend untouched.
- Add an isolated Python FastAPI backend foundation with SQLAlchemy 2, Alembic, PostgreSQL configuration, and a minimal health/database check.
- Create no crawler, ATS adapters, authentication, queues, user tables, saved-job tables, or production seed data.

## Database design
- Add PostgreSQL enums and the nine requested tables: `companies`, `career_sources`, `jobs`, `skills`, `job_skills`, `locations`, `crawl_runs`, `crawl_logs`, and `job_source_snapshots`.
- Use UUID keys, timezone-aware timestamps, foreign keys, relationship-safe delete behavior, validation constraints, and update timestamps.
- Preserve original job location text and separate source/apply URLs.
- Add a nullable deterministic `source_fingerprint` to support future deduplication when an external job ID is unavailable.
- Enforce source identity with partial unique indexes rather than title/location uniqueness.
- Add focused indexes for listing, filtering, freshness, source health, and crawl history.
- Keep all tables backend-only with row-level access locked down; grant administrative service access only.

## Backend structure
- Add settings, database session management, declarative models, health schemas, and a small FastAPI application.
- Expose only `/health` and `/health/database`.
- Read `DATABASE_URL` and `SECRET_KEY` from environment variables; add placeholders in `.env.example` and ignore `.env` files.
- Add pinned Python dependencies and concise local run/migration instructions.

## Migration and verification
- Create one reproducible initial Alembic migration and apply the identical schema to the connected PostgreSQL database.
- Verify tables, enum values, foreign keys, constraints, indexes, and database connectivity with read-only database checks.
- Verify Python imports/model metadata and the health endpoint locally where the environment permits.
- Confirm the existing frontend still builds and its routes remain unchanged.

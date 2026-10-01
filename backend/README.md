# JobScope backend foundation

Python/FastAPI foundation for PostgreSQL schema management, connectivity checks,
and internal crawler services. Crawler execution is not exposed through a public
API and no scheduler, authentication, queue, or job-search API is included.

## Configuration

Copy `.env.example` to `.env` and set:

- `DATABASE_URL`: PostgreSQL connection URL
- `SECRET_KEY`: private application signing key reserved for future server features

The hosted environment may expose its database URL as `SUPABASE_DB_URL`; `DATABASE_URL` takes precedence.

## Local setup

```bash
cd backend
python -m venv .venv
. .venv/bin/activate
pip install -e '.[dev]'
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Checks:

- `GET /health` verifies the API process.
- `GET /health/database` executes a read-only database connectivity probe.

## Crawler foundation

`app/crawler` contains internal-only source detection, conservative HTTP and
robots.txt handling, isolated ATS adapters, normalization, validation,
source-scoped deduplication, persistence, snapshots, and crawl accounting.
Greenhouse, Lever, Ashby, Workday, and standards-based generic pages have
adapters. SmartRecruiters, iCIMS, and LinkedIn fallback are explicit extension
points and intentionally do not scrape unsupported or restricted sources.

Automated tests use mocked responses and never crawl real companies:

```bash
pytest
```

## Vercel deployment

Create the Vercel project with `backend` as its Root Directory. Vercel reads
the pinned production packages from `requirements.txt` and loads the FastAPI
application from `app.main:app`, as configured in `pyproject.toml`.

Configure these environment variables in Vercel before deploying:

- `DATABASE_URL`: PostgreSQL connection URL
- `SECRET_KEY`: private application signing key

Database migrations remain an explicit release step and are not run during a
Vercel function build or startup. Run `alembic upgrade head` against the target
database before deploying schema-dependent application changes.

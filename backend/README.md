# JobScope backend foundation

Python/FastAPI foundation for PostgreSQL schema management and connectivity checks. It does not contain crawler, ATS, authentication, queue, or job-search API logic.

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

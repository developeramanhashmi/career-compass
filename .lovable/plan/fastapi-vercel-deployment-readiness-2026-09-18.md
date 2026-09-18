# FastAPI Vercel deployment readiness

## Scope
- Keep the existing frontend, database schema, Alembic setup, models, schemas, routes, and environment-variable design unchanged.
- Prepare only the existing `backend/` FastAPI service for deployment as a standalone Vercel project rooted at `backend/`.

## Changes
- Add a pinned production `backend/requirements.txt` matching the production dependencies already declared in `backend/pyproject.toml`.
- Add the minimal Vercel entry-point configuration required to load `app.main:app` from `backend/app/main.py`.
- Document the Vercel project root and required `DATABASE_URL` and `SECRET_KEY` settings without adding credentials.

## Verification
- Confirm dependency parity between `pyproject.toml` and `requirements.txt`.
- Import the configured FastAPI application and exercise `/health` locally.
- Validate the Vercel configuration syntax and check that no frontend or database architecture files changed.

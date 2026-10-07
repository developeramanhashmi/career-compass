"""Manual, read-only Stripe pilot dry-run. Never touches the database.

Run from backend/:  python -m app.crawler.dry_run_stripe
"""
from __future__ import annotations

import asyncio
import sys
import uuid

import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.crawler.adapters.registry import AdapterRegistry
from app.crawler.discovery import discover_source
from app.crawler.errors import CrawlerError
from app.crawler.http import CrawlerHttpClient
from app.crawler.normalization import normalize_job

STRIPE_SOURCE_URL = "https://boards.greenhouse.io/stripe/jobs/6555633"
COMPANY = "Stripe"
# Placeholder identities: dry-run output is never persisted.
_DRY_RUN_ID = uuid.UUID(int=0)


def _settings() -> Settings:
    # Single attempt only; no database URL is ever used by this command.
    return Settings(DATABASE_URL="postgresql://dry-run.invalid/none", SECRET_KEY="dry-run", crawler_max_retries=0)


async def run_dry_run(transport: httpx.AsyncBaseTransport | None = None, out=print) -> int:
    out(f"Source: {COMPANY} — {STRIPE_SOURCE_URL}")
    async with CrawlerHttpClient(_settings(), transport=transport) as client:
        try:
            detection = await discover_source(STRIPE_SOURCE_URL, client)
            adapter = AdapterRegistry().get(detection.provider)
            raw_jobs = await adapter.discover_jobs(STRIPE_SOURCE_URL, client)
        except CrawlerError as exc:
            out(f"Outcome: FAILED ({exc.code.value}) — {exc.message}")
            return 1
    valid, rejected = [], 0
    for raw in raw_jobs:
        try:
            valid.append(normalize_job(raw, company_id=_DRY_RUN_ID, source_id=_DRY_RUN_ID))
        except (ValidationError, ValueError):
            rejected += 1
    out(f"Outcome: OK (provider {detection.provider.value})")
    out(f"Jobs discovered: {len(raw_jobs)} | valid: {len(valid)} | rejected: {rejected}")
    for job in valid[:5]:
        out(f"- {job.title} | {job.location_text or 'Location not specified'} | {job.apply_url}")
    out("Dry-run only: nothing was saved.")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(run_dry_run()))

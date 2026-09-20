# JobScope crawler foundation — Phase 1

## Scope
- Add backend-only crawler services under `backend/app`; leave every frontend file, route, style, and behavior unchanged.
- Do not expose crawler endpoints, schedule jobs, crawl real companies, seed data, add authentication, or add queue infrastructure.
- Preserve all existing models, migrations, health endpoints, and environment-variable behavior.

## Architecture
- Define typed crawler-domain contracts for discovered sources, raw adapter jobs, normalized jobs, validation results, persistence outcomes, and structured crawler errors.
- Add a detector that classifies URL, redirect destination, hostname/path patterns, and optional HTML evidence; return provider, source type, confidence, evidence, and canonical URL.
- Add a shared adapter interface and registry with consistent discovery, detail-fetching, normalization, and error behavior.
- Implement initial adapters for Greenhouse, Lever, Ashby, Workday, and generic pages using documented/public data shapes and conservative parsing.
- Add explicit unsupported extension adapters for SmartRecruiters, iCIMS, and LinkedIn fallback. LinkedIn will never scrape or bypass access controls.

## Safe HTTP and discovery
- Use a shared HTTP client with a clear JobScope user agent, bounded redirects, reasonable connect/read timeouts, conservative retries for transient failures and rate limits, and response-size limits.
- Check `robots.txt` before page fetching, cache decisions per origin during a run, and fail closed when crawling is disallowed.
- Never bypass authentication, CAPTCHAs, bot protection, or access controls.
- Discover redirects and embedded ATS links before selecting an adapter; one source failure will be converted into a structured error rather than terminating the run.

## Normalization, validation, and identity
- Preserve original title and location text; keep source and apply URLs separate.
- Map only confidently recognized employment/work-mode/date values; otherwise use existing `not_specified` values or `NULL` rather than guessing.
- Require company/source association, title, valid absolute source/apply URLs, timezone-aware timestamps, supported enums, and either an external ID or deterministic fingerprint.
- Generate a stable SHA-256 source fingerprint from source-scoped canonical fields only when no external ID exists.
- Use the existing database uniqueness strategy: `(company_id, source_id, external_job_id)` first, fingerprint fallback second; never deduplicate globally by title/location.

## Persistence and crawl accounting
- Add a repository using the existing SQLAlchemy session and tables to upsert jobs, refresh `last_seen_at`, preserve `first_seen_at`, and create source snapshots only when content hashes change.
- Add an orchestrator that creates one `CrawlRun`, isolates each source in its own transaction boundary, writes a `CrawlLog`, updates source health timestamps/errors, and finalizes aggregate counts/status.
- Invalid jobs are rejected and logged; failures become partial/failed outcomes without aborting unrelated sources.
- Map “processed/rejected” into existing counters and structured log errors without changing the schema. Document this mapping.

## Dependencies and tests
- Add only minimal pinned HTTP/HTML parsing dependencies to both `pyproject.toml` and `requirements.txt`.
- Add mocked unit tests for URL/source classification, HTML evidence, normalization, fingerprints, dedup lookup/upsert behavior, validation, robots policy, adapter errors, and crawl failure isolation.
- Automated tests make no real network calls and insert no production records.

## Verification
- Run Python compilation/import checks, the full backend unit suite, SQLAlchemy metadata loading, and local FastAPI health checks.
- Verify database connectivity with the existing `/health/database` configuration when credentials are available.
- Confirm migrations/schema are unchanged, all crawler modules import, database tables remain empty, and no frontend files/routes changed.
- Confirm the existing frontend build remains clean.

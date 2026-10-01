from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.crawler.adapters import AdapterRegistry
from app.crawler.discovery import discover_source
from app.crawler.domain import PersistResult, SourceCrawlResult
from app.crawler.errors import CrawlerError
from app.crawler.http import CrawlerHttpClient
from app.crawler.normalization import normalize_job
from app.crawler.persistence import JobRepository
from app.models.enums import AtsProvider, CrawlStatus
from app.models.models import CareerSource, CrawlLog, CrawlRun


_DB_PROVIDER = {
    "greenhouse": AtsProvider.GREENHOUSE,
    "lever": AtsProvider.LEVER,
    "ashby": AtsProvider.ASHBY,
    "workday": AtsProvider.WORKDAY,
    "generic": AtsProvider.CUSTOM,
}


class CrawlOrchestrator:
    def __init__(self, session: Session, settings: Settings, registry: AdapterRegistry | None = None) -> None:
        self.session = session
        self.settings = settings
        self.registry = registry or AdapterRegistry()

    async def run(self, sources: Sequence[CareerSource]) -> CrawlRun:
        started_at = datetime.now(timezone.utc)
        run = CrawlRun(
            started_at=started_at,
            status=CrawlStatus.RUNNING,
            companies_targeted=len({source.company_id for source in sources}),
        )
        self.session.add(run)
        self.session.flush()
        successful_companies: set[object] = set()
        failed_companies: set[object] = set()

        async with CrawlerHttpClient(self.settings) as client:
            for source in sources:
                source_started = datetime.now(timezone.utc)
                try:
                    with self.session.begin_nested():
                        result = await self._crawl_source(source, client, source_started)
                    status = CrawlStatus.PARTIAL if result.rejected else CrawlStatus.COMPLETED
                    self._record_log(run, source, source_started, status, result)
                    run.jobs_found += result.discovered
                    run.jobs_added += result.added
                    run.jobs_updated += result.updated
                    run.error_count += result.rejected
                    source.last_checked_at = datetime.now(timezone.utc)
                    source.last_success_at = source.last_checked_at
                    source.last_error = None
                    successful_companies.add(source.company_id)
                except Exception as exc:
                    error = exc if isinstance(exc, CrawlerError) else CrawlerError(
                        code=self._error_code(exc), message=str(exc) or exc.__class__.__name__
                    )
                    result = SourceCrawlResult(errors=[str(error)])
                    self._record_log(run, source, source_started, CrawlStatus.FAILED, result, error)
                    now = datetime.now(timezone.utc)
                    source.last_checked_at = now
                    source.last_error_at = now
                    source.last_error = str(error)[:4000]
                    run.error_count += 1
                    failed_companies.add(source.company_id)

        run.companies_successful = len(successful_companies - failed_companies)
        run.companies_failed = len(failed_companies)
        run.finished_at = datetime.now(timezone.utc)
        if not sources or run.error_count == 0:
            run.status = CrawlStatus.COMPLETED
        elif run.jobs_added + run.jobs_updated > 0 or successful_companies:
            run.status = CrawlStatus.PARTIAL
        else:
            run.status = CrawlStatus.FAILED
        self.session.commit()
        return run

    async def _crawl_source(self, source: CareerSource, client: CrawlerHttpClient, observed_at: datetime) -> SourceCrawlResult:
        detection = await discover_source(source.url, client)
        source.ats_provider = _DB_PROVIDER.get(detection.provider.value, AtsProvider.UNKNOWN)
        adapter = self.registry.get(detection.provider)
        raw_jobs = await adapter.discover_jobs(str(detection.canonical_url), client)
        result = SourceCrawlResult(discovered=len(raw_jobs))
        repository = JobRepository(self.session)
        for raw in raw_jobs:
            try:
                with self.session.begin_nested():
                    normalized = normalize_job(raw, company_id=source.company_id, source_id=source.id, now=observed_at)
                    outcome, _ = repository.persist(normalized, crawled_at=observed_at)
                if outcome is PersistResult.ADDED:
                    result.added += 1
                elif outcome is PersistResult.UPDATED:
                    result.updated += 1
                else:
                    result.unchanged += 1
            except Exception as exc:
                result.rejected += 1
                result.errors.append(str(exc) or exc.__class__.__name__)
        return result

    def _record_log(
        self,
        run: CrawlRun,
        source: CareerSource,
        started_at: datetime,
        status: CrawlStatus,
        result: SourceCrawlResult,
        error: CrawlerError | None = None,
    ) -> None:
        self.session.add(CrawlLog(
            crawl_run_id=run.id,
            company_id=source.company_id,
            source_id=source.id,
            started_at=started_at,
            finished_at=datetime.now(timezone.utc),
            status=status,
            http_status=error.http_status if error else None,
            jobs_found=result.discovered,
            jobs_added=result.added,
            jobs_updated=result.updated,
            jobs_removed=0,
            error_type=error.code.value if error else ("validation_error" if result.rejected else None),
            error_message="; ".join(result.errors)[:4000] if result.errors else None,
            retry_count=0,
        ))

    @staticmethod
    def _error_code(exc: Exception):
        from app.crawler.errors import CrawlerErrorCode
        return CrawlerErrorCode.PERSISTENCE
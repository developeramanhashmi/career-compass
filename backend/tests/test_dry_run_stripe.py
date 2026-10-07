"""Mocked tests for the read-only Stripe dry-run; no network, no database."""
import httpx
import pytest
import sqlalchemy

from app.crawler import dry_run_stripe
from app.crawler.persistence import JobRepository

API = "https://boards-api.greenhouse.io/v1/boards/stripe/jobs"


@pytest.fixture(autouse=True)
def forbid_network_and_db(monkeypatch):
    async def blocked(*_a, **_k):
        pytest.fail("real network used")
    monkeypatch.setattr(httpx.AsyncHTTPTransport, "handle_async_request", blocked)
    monkeypatch.setattr(sqlalchemy, "create_engine", lambda *a, **k: pytest.fail("database engine created"))
    for name in [n for n in vars(JobRepository) if not n.startswith("__") and callable(getattr(JobRepository, n))]:
        monkeypatch.setattr(JobRepository, name, lambda *a, **k: pytest.fail("persistence called"))
    monkeypatch.setattr(JobRepository, "__init__", lambda *a, **k: pytest.fail("repository created"))


@pytest.mark.asyncio
async def test_success_uses_only_stripe_and_prints_summary():
    seen, lines = [], []

    def handler(request):
        seen.append(str(request.url))
        if request.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nAllow: /")
        return httpx.Response(200, json={"jobs": [
            {"id": i, "title": f"Fixture Role {i}", "location": {"name": "Fixture City"},
             "absolute_url": f"https://boards.greenhouse.io/stripe/jobs/{i}"} for i in range(7)
        ] + [{"id": 99, "title": "   "}]})  # invalid: skipped by adapter

    code = await dry_run_stripe.run_dry_run(httpx.MockTransport(handler), lines.append)
    assert code == 0
    assert dry_run_stripe.STRIPE_SOURCE_URL == "https://boards.greenhouse.io/stripe/jobs/6555633"
    assert seen == ["https://boards-api.greenhouse.io/robots.txt", API]
    text = "\n".join(lines)
    assert "Jobs discovered: 7" in text and "rejected: 0" in text
    assert sum(l.startswith("- ") for l in lines) == 5
    assert "Fixture City" in text and "https://boards.greenhouse.io/stripe/jobs/0" in text


@pytest.mark.asyncio
@pytest.mark.parametrize(("robots", "code"), [
    (httpx.Response(503), "robots_unavailable"),
    (httpx.Response(200, text="User-agent: *\nDisallow: /"), "robots_denied"),
])
async def test_robots_failure_fails_closed_once(robots, code):
    seen, lines = [], []

    def handler(request):
        seen.append(request.url.path)
        if request.url.path == "/robots.txt":
            return robots
        pytest.fail("listing fetched despite robots failure")

    assert await dry_run_stripe.run_dry_run(httpx.MockTransport(handler), lines.append) == 1
    assert seen == ["/robots.txt"]
    assert f"FAILED ({code})" in "\n".join(lines)

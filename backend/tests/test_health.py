import json
import logging

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.api.health import logger
from app.db.session import get_db
from app.main import app


class DriverConnectionError(Exception):
    sqlstate = "08001"


class FailingSession:
    def execute(self, _statement: object) -> None:
        raise OperationalError(
            "SELECT 1",
            {"password": "do-not-log-this", "host": "private.database.internal"},
            DriverConnectionError("postgresql://secret-user:secret-password@private.database.internal/db"),
        )


def failing_database_session():
    yield FailingSession()


def test_database_health_logs_safe_metadata_and_keeps_generic_response(caplog) -> None:
    app.dependency_overrides[get_db] = failing_database_session
    try:
        with caplog.at_level(logging.ERROR, logger=logger.name):
            response = TestClient(app).get("/health/database")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert response.json() == {"detail": "Database connection unavailable"}

    records = [record for record in caplog.records if record.name == logger.name]
    assert len(records) == 1
    diagnostic = json.loads(records[0].getMessage())
    assert diagnostic == {
        "event": "database_health_check_failed",
        "exception_class": "OperationalError",
        "driver_exception_class": "DriverConnectionError",
        "database_error_code": "08001",
        "failure_category": "connection",
    }

    rendered_log = caplog.text
    assert "do-not-log-this" not in rendered_log
    assert "private.database.internal" not in rendered_log
    assert "secret-user" not in rendered_log
    assert "secret-password" not in rendered_log
    assert "SELECT 1" not in rendered_log
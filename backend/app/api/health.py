import json
import logging
import re
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, IntegrityError, OperationalError, SQLAlchemyError, TimeoutError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.health import DatabaseHealthResponse, HealthResponse

router = APIRouter(tags=["health"])
logger = logging.getLogger(__name__)

_SAFE_DATABASE_CODE = re.compile(r"^[A-Za-z0-9]{1,10}$")


def _safe_database_code(exc: SQLAlchemyError) -> str | None:
    driver_error = exc.orig if isinstance(exc, DBAPIError) else None
    if driver_error is None:
        return None

    for attribute in ("sqlstate", "pgcode"):
        value = getattr(driver_error, attribute, None)
        if isinstance(value, str) and _SAFE_DATABASE_CODE.fullmatch(value):
            return value.upper()
    return None


def _failure_category(exc: SQLAlchemyError, code: str | None) -> str:
    if code is not None:
        if code.startswith("08"):
            return "connection"
        if code.startswith("28"):
            return "authentication"
        if code.startswith("3D"):
            return "database_selection"
        if code.startswith("53"):
            return "resource_limit"
        if code.startswith("57"):
            return "server_availability"
    if isinstance(exc, TimeoutError):
        return "timeout"
    if isinstance(exc, IntegrityError):
        return "integrity"
    if isinstance(exc, OperationalError):
        return "connection"
    return "database"


def _safe_database_diagnostic(exc: SQLAlchemyError) -> dict[str, Any]:
    driver_error = exc.orig if isinstance(exc, DBAPIError) else None
    code = _safe_database_code(exc)
    return {
        "event": "database_health_check_failed",
        "exception_class": type(exc).__name__,
        "driver_exception_class": type(driver_error).__name__ if driver_error is not None else None,
        "database_error_code": code,
        "failure_category": _failure_category(exc, code),
    }


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse()


@router.get("/health/database", response_model=DatabaseHealthResponse)
def database_health(db: Session = Depends(get_db)) -> DatabaseHealthResponse:
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.error(json.dumps(_safe_database_diagnostic(exc), separators=(",", ":")))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection unavailable",
        ) from None
    return DatabaseHealthResponse()

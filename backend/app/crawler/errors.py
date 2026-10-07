from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class CrawlerErrorCode(str, Enum):
    HTTP = "http_error"
    TIMEOUT = "timeout"
    RATE_LIMITED = "rate_limited"
    ROBOTS_DENIED = "robots_denied"
    ROBOTS_UNAVAILABLE = "robots_unavailable"
    RESPONSE_TOO_LARGE = "response_too_large"
    INVALID_RESPONSE = "invalid_response"
    PARSING = "parsing_error"
    VALIDATION = "validation_error"
    UNSUPPORTED = "unsupported_ats"
    PERSISTENCE = "persistence_error"


@dataclass(slots=True)
class CrawlerError(Exception):
    code: CrawlerErrorCode
    message: str
    retryable: bool = False
    http_status: int | None = None

    def __str__(self) -> str:
        return self.message


class UnsupportedAdapterError(CrawlerError):
    def __init__(self, provider: str) -> None:
        super().__init__(
            CrawlerErrorCode.UNSUPPORTED,
            f"Extraction is not implemented for provider: {provider}",
        )
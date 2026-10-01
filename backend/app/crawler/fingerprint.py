import hashlib
import json
import re
from typing import Any


def _canonical(value: str | None) -> str:
    return re.sub(r"\s+", " ", value or "").strip().casefold()


def source_fingerprint(*, title: str, location_text: str | None, source_url: str) -> str:
    payload = [_canonical(title), _canonical(location_text), _canonical(source_url)]
    return hashlib.sha256(json.dumps(payload, separators=(",", ":")).encode()).hexdigest()


def source_identity_key(*, external_job_id: str | None, fingerprint: str | None) -> tuple[str, str]:
    if external_job_id and external_job_id.strip():
        return ("external_job_id", external_job_id.strip())
    if fingerprint and fingerprint.strip():
        return ("source_fingerprint", fingerprint.strip())
    raise ValueError("external job ID or source fingerprint is required")


def content_hash(value: Any) -> str:
    encoded = json.dumps(value, sort_keys=True, default=str, separators=(",", ":")).encode()
    return hashlib.sha256(encoded).hexdigest()
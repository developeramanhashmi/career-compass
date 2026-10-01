import pytest

from app.crawler.fingerprint import source_fingerprint, source_identity_key


def test_fingerprint_is_deterministic_and_source_scoped():
    first = source_fingerprint(title="Data  Analyst", location_text=" New York ", source_url="https://a.test/jobs/1")
    second = source_fingerprint(title="data analyst", location_text="new york", source_url="https://a.test/jobs/1")
    other = source_fingerprint(title="data analyst", location_text="new york", source_url="https://b.test/jobs/1")
    assert first == second
    assert first != other
    assert len(first) == 64


def test_dedup_identity_prioritizes_external_id_then_fingerprint():
    assert source_identity_key(external_job_id=" ext-7 ", fingerprint="fallback") == ("external_job_id", "ext-7")
    assert source_identity_key(external_job_id=None, fingerprint="hash") == ("source_fingerprint", "hash")
    with pytest.raises(ValueError):
        source_identity_key(external_job_id=None, fingerprint=None)
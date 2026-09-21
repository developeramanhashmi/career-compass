from app.crawler.fingerprint import source_fingerprint


def test_fingerprint_is_deterministic_and_source_scoped():
    first = source_fingerprint(title="Data  Analyst", location_text=" New York ", source_url="https://a.test/jobs/1")
    second = source_fingerprint(title="data analyst", location_text="new york", source_url="https://a.test/jobs/1")
    other = source_fingerprint(title="data analyst", location_text="new york", source_url="https://b.test/jobs/1")
    assert first == second
    assert first != other
    assert len(first) == 64
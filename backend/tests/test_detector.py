import pytest

from app.crawler.detector import classify_source
from app.crawler.domain import DetectedProvider
from app.models.enums import SourceType


@pytest.mark.parametrize(("url", "provider"), [
    ("https://boards.greenhouse.io/acme", DetectedProvider.GREENHOUSE),
    ("https://jobs.lever.co/acme", DetectedProvider.LEVER),
    ("https://jobs.ashbyhq.com/acme", DetectedProvider.ASHBY),
    ("https://acme.wd5.myworkdayjobs.com/jobs", DetectedProvider.WORKDAY),
    ("https://jobs.smartrecruiters.com/acme", DetectedProvider.SMARTRECRUITERS),
    ("https://careers-acme.icims.com/jobs", DetectedProvider.ICIMS),
    ("https://linkedin.com/company/acme/jobs", DetectedProvider.LINKEDIN),
])
def test_url_detection(url, provider):
    assert classify_source(url).provider is provider


def test_html_detection_and_generic_fallback():
    result = classify_source("https://acme.example/careers", html='<script src="https://boards.greenhouse.io/embed.js"></script>')
    assert result.provider is DetectedProvider.GREENHOUSE
    assert result.source_type is SourceType.ATS
    assert classify_source("https://acme.example/careers").provider is DetectedProvider.GENERIC


def test_invalid_source_url_is_rejected():
    with pytest.raises(ValueError):
        classify_source("/jobs")
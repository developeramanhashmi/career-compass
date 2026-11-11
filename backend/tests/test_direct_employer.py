from app.crawler.filters.direct_employer import evaluate_direct_employer


def test_legitimate_companies_pass():
    companies = ["Stripe", "Dun & Bradstreet", "Notion Labs", "Swiggy", "Razorpay"]
    for company in companies:
        is_direct, reason = evaluate_direct_employer(company)
        assert is_direct is True, f"{company} should be allowed"
        assert reason is None


def test_agencies_and_consultancies_rejected():
    fakes = [
        "Apex Placement Services",
        "Global Tech Staffing Solutions",
        "Talent Acquisition Partners",
        "XYZ HR Consultancy",
        "Pioneer Manpower Services",
    ]
    for fake in fakes:
        is_direct, reason = evaluate_direct_employer(fake)
        assert is_direct is False, f"{fake} should be rejected"
        assert "agency/consultancy" in reason


def test_third_party_description_rejected():
    is_direct, reason = evaluate_direct_employer(
        company_name="Acme Tech",
        description="We are currently hiring for our reputed client in Bangalore.",
    )
    assert is_direct is False
    assert "third-party client placement" in reason

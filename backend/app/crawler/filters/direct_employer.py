from __future__ import annotations

import re


# Blacklist patterns for consultancies, placement agencies, and third-party staffing
BLOCKED_COMPANY_PATTERNS = [
    r"\bconsultanc(y|ies)\b",
    r"\bconsult(ing|ants?)\b",
    r"\bstaffing\b",
    r"\brecruit(ment|ers?|ing)\b",
    r"\bplacement\s*(services?|consultants?|agency)?\b",
    r"\bmanpower\b",
    r"\bhr\s*(solutions?|consultants?|services?)\b",
    r"\bheadhunters?\b",
    r"\btalent\s*(acquisition|hunt|hub|partners?)\b",
    r"\boutsource(d|ing)?\b",
]

BLOCKED_DESCRIPTION_PATTERNS = [
    r"hiring for (our|a) (reputed|leading|confidential|top)?\s*client",
    r"client of\b",
    r"on behalf of (our|a)\s*client",
    r"positions? for our client",
    r"third[\s-]party payroll",
]


def evaluate_direct_employer(
    company_name: str,
    description: str | None = None,
    raw_metadata: dict | None = None,
) -> tuple[bool, str | None]:
    """
    Evaluates whether a job posting comes from a direct employer.
    Returns (True, None) if valid, or (False, rejection_reason).
    """
    if not company_name or not company_name.strip():
        return False, "Company name is missing"

    norm_company = company_name.strip().lower()

    for pattern in BLOCKED_COMPANY_PATTERNS:
        if re.search(pattern, norm_company, re.IGNORECASE):
            return False, f"Rejected: Company name matched agency/consultancy keyword ({pattern})"

    if description:
        norm_desc = description.lower()
        for pattern in BLOCKED_DESCRIPTION_PATTERNS:
            if re.search(pattern, norm_desc, re.IGNORECASE):
                return False, f"Rejected: Description indicates third-party client placement"

    if raw_metadata:
        is_agency = raw_metadata.get("is_agency") or raw_metadata.get("is_consultancy")
        if is_agency:
            return False, "Rejected: Metadata flagged as third-party agency"

    return True, None

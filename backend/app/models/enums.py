from enum import Enum


class CompanyStatus(str, Enum):
    ACTIVE = "active"
    ACQUIRED = "acquired"
    INACTIVE = "inactive"
    NEEDS_REVIEW = "needs_review"


class SourceType(str, Enum):
    COMPANY_CAREERS = "company_careers"
    ATS = "ats"
    LINKEDIN = "linkedin"
    OTHER = "other"


class AtsProvider(str, Enum):
    WORKDAY = "workday"
    GREENHOUSE = "greenhouse"
    LEVER = "lever"
    ASHBY = "ashby"
    WORKABLE = "workable"
    BAMBOOHR = "bamboohr"
    RECRUITEE = "recruitee"
    CUSTOM = "custom"
    UNKNOWN = "unknown"


class WorkMode(str, Enum):
    REMOTE = "remote"
    HYBRID = "hybrid"
    ONSITE = "onsite"
    FLEXIBLE = "flexible"
    NOT_SPECIFIED = "not_specified"


class EmploymentType(str, Enum):
    FULL_TIME = "full_time"
    PART_TIME = "part_time"
    CONTRACT = "contract"
    INTERNSHIP = "internship"
    TEMPORARY = "temporary"
    FREELANCE = "freelance"
    OTHER = "other"
    NOT_SPECIFIED = "not_specified"


class ExperienceLevel(str, Enum):
    INTERNSHIP = "internship"
    FRESHER = "fresher"
    ENTRY = "entry"
    MID = "mid"
    SENIOR = "senior"
    LEAD = "lead"
    MANAGER = "manager"
    NOT_SPECIFIED = "not_specified"


class JobStatus(str, Enum):
    ACTIVE = "active"
    EXPIRED = "expired"
    CLOSED = "closed"
    REMOVED = "removed"


class CrawlStatus(str, Enum):
    RUNNING = "running"
    COMPLETED = "completed"
    PARTIAL = "partial"
    FAILED = "failed"

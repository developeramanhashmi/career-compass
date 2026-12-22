export type JobStatus = "active" | "closing-soon" | "expired" | "removed";
export type JobType = "Full-time" | "Part-time" | "Internship" | "Contract";
export type WorkMode = "On-site" | "Hybrid" | "Remote" | null;
export type ExperienceLevel =
  "Fresher" | "0-1 years" | "1-3 years" | "3-5 years" | "5-8 years" | "8+ years" | "Internship";

export interface Job {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogo: string;
  location: string;
  country: string;
  experience: ExperienceLevel;
  jobType: JobType;
  workMode: WorkMode;
  domain: string;
  skills: string[];
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  salary: string | null;
  postedDate: string;
  openingDate: string | null;
  applicationDeadline: string | null;
  sourceUrl: string;
  sourceCompanyCareerUrl: string;
  status: JobStatus;
  lastCheckedAt: string;
  /** Paid/promoted listing: shown first with a "Featured" label. */
  featured?: boolean;
}

export interface Company {
  id: string;
  name: string;
  logo: string;
  industry: string;
  description: string;
  headquarters: string;
  website: string;
  linkedin: string;
  careerPage: string;
  activeJobsCount: number;
}

export interface JobQuery {
  keyword?: string;
  location?: string;
  experience?: string[];
  jobType?: string[];
  workMode?: string[];
  domain?: string[];
  skills?: string[];
  datePosted?: "today" | "3d" | "7d" | "30d" | null;
  sort?: "relevant" | "newest" | "oldest" | "closing";
  page?: number;
  pageSize?: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

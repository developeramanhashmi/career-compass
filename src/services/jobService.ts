import { jobs as mockJobs, DOMAINS } from "@/data/jobs";
import { companies as mockCompanies } from "@/data/companies";
import type { Company, Job, JobQuery, Paged } from "@/types";

/**
 * API abstraction layer.
 *
 * Every function here mirrors a future REST endpoint:
 *   listJobs      -> GET /api/jobs, GET /api/search
 *   getJob        -> GET /api/jobs/:id
 *   listCompanies -> GET /api/companies
 *   getCompany    -> GET /api/companies/:id
 *
 * The UI only talks to this module, so swapping mock data for fetch() calls
 * later requires no component changes.
 */

// Keep the async contract used by future API calls without slowing in-memory demo data.
const resolveData = <T>(value: T): Promise<T> => Promise.resolve(value);

const VISIBLE_STATUSES = new Set(["active", "closing-soon"]);

const dateWindow = (key: JobQuery["datePosted"]): number | null => {
  switch (key) {
    case "today":
      return 1;
    case "3d":
      return 3;
    case "7d":
      return 7;
    case "30d":
      return 30;
    default:
      return null;
  }
};

const includesAny = (selected: string[] | undefined, value: string | null) =>
  !selected?.length || (value !== null && selected.includes(value));

export function filterJobs(all: Job[], query: JobQuery): Job[] {
  const keyword = query.keyword?.trim().toLowerCase() ?? "";
  const location = query.location?.trim().toLowerCase() ?? "";
  const window = dateWindow(query.datePosted);

  let result = all.filter((job) => VISIBLE_STATUSES.has(job.status));

  if (keyword) {
    const terms = keyword.split(/\s+/);
    result = result.filter((job) => {
      const haystack = [
        job.title,
        job.companyName,
        job.domain,
        job.description,
        ...job.skills,
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((t) => haystack.includes(t));
    });
  }

  if (location) {
    result = result.filter((job) =>
      `${job.location} ${job.country} ${job.workMode ?? ""}`.toLowerCase().includes(location),
    );
  }

  result = result.filter(
    (job) =>
      includesAny(query.experience, job.experience) &&
      includesAny(query.jobType, job.jobType) &&
      includesAny(query.workMode, job.workMode) &&
      includesAny(query.domain, job.domain),
  );

  if (query.skills?.length) {
    const wanted = query.skills.map((s) => s.toLowerCase());
    result = result.filter((job) => {
      const owned = job.skills.map((s) => s.toLowerCase());
      return wanted.every((s) => owned.includes(s));
    });
  }

  if (window) {
    const cutoff = Date.now() - window * 24 * 3600_000;
    result = result.filter((job) => new Date(job.postedDate).getTime() >= cutoff);
  }

  const sort = query.sort ?? "relevant";
  const posted = (j: Job) => new Date(j.postedDate).getTime();
  const deadline = (j: Job) =>
    j.applicationDeadline ? new Date(j.applicationDeadline).getTime() : Number.MAX_SAFE_INTEGER;

  const sorted = [...result];
  if (sort === "newest") sorted.sort((a, b) => posted(b) - posted(a));
  else if (sort === "oldest") sorted.sort((a, b) => posted(a) - posted(b));
  else if (sort === "closing") sorted.sort((a, b) => deadline(a) - deadline(b));
  else
    sorted.sort((a, b) => {
      const rank = (j: Job) => (j.status === "closing-soon" ? 1 : 0);
      return rank(b) - rank(a) || posted(b) - posted(a);
    });

  return sorted;
}

export async function listJobs(query: JobQuery = {}): Promise<Paged<Job>> {
  const filtered = filterJobs(mockJobs, query);
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 8;
  const start = (page - 1) * pageSize;
  return resolveData({
    items: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
  });
}

export async function getJob(id: string): Promise<Job | null> {
  return resolveData(mockJobs.find((j) => j.id === id) ?? null);
}

export async function listFeaturedJobs(limit = 6): Promise<Job[]> {
  return resolveData(filterJobs(mockJobs, { sort: "newest" }).slice(0, limit));
}

/** Keeps the card counter in sync with the jobs actually visible in search. */
const withLiveJobCount = (company: Company): Company => ({
  ...company,
  activeJobsCount: mockJobs.filter(
    (j) => j.companyId === company.id && VISIBLE_STATUSES.has(j.status),
  ).length,
});

export async function listCompanies(search = ""): Promise<Company[]> {
  const term = search.trim().toLowerCase();
  const result = term
    ? mockCompanies.filter(
        (c) =>
          c.name.toLowerCase().includes(term) || c.industry.toLowerCase().includes(term),
      )
    : mockCompanies;
  return resolveData(result.map(withLiveJobCount));
}

export async function getCompany(
  id: string,
): Promise<{ company: Company; jobs: Job[] } | null> {
  const company = mockCompanies.find((c) => c.id === id);
  if (!company) return resolveData(null);
  const companyJobs = filterJobs(mockJobs, { sort: "newest" }).filter(
    (j) => j.companyId === id,
  );
  return resolveData({ company: withLiveJobCount(company), jobs: companyJobs });
}

export async function getPlatformStats() {
  return resolveData({
    companies: "1,600+",
    jobs: "10,000+",
    skills: "100+",
    freshness: "Daily",
    domains: DOMAINS.length,
  });
}

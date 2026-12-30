import { jobs as mockJobs, DOMAINS } from "@/data/jobs";
import { companies as mockCompanies } from "@/data/companies";
import {
  fetchFeaturedIds,
  fetchLiveCompanies,
  fetchLiveJob,
  fetchLiveJobs,
  isLiveDataEnabled,
  needsJobDetails,
  type LiveJobPage,
} from "@/services/liveData";
import type { Company, Job, JobQuery, Paged } from "@/types";
import { compileTerms, searchTerms, termHits } from "@/lib/search-terms";

/**
 * Data layer used by every page.
 *
 * - When the JobsScope Supabase keys are set (VITE_JOBSSCOPE_DB_URL and
 *   VITE_JOBSSCOPE_DB_KEY), jobs and companies come from the database.
 * - Without them, the site keeps showing the built-in demo data.
 *
 * The UI only talks to this module, so pages never need to know the source.
 */

const resolveData = <T>(value: T): Promise<T> => Promise.resolve(value);

async function loadJobs(): Promise<Job[]> {
  if (!isLiveDataEnabled()) return mockJobs;
  const [all, featured] = await Promise.all([fetchLiveJobs(), fetchFeaturedIds()]);
  if (!featured.size) return all;
  return all.map((j) => (featured.has(j.id) ? { ...j, featured: true } : j));
}

/** Featured (paid) jobs first, keeping the existing order inside each group. */
const featuredFirst = (list: Job[]): Job[] =>
  list.some((j) => j.featured)
    ? [...list.filter((j) => j.featured), ...list.filter((j) => !j.featured)]
    : list;

async function loadCompanies(): Promise<Company[]> {
  return isLiveDataEnabled() ? fetchLiveCompanies() : mockCompanies;
}

export const dataSource = (): "database" | "demo" => (isLiveDataEnabled() ? "database" : "demo");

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
  // Jobs whose title holds more of the searched words rank first ("ai engineer" → AI Engineer).
  const titleScore = new Map<string, number>();

  if (keyword) {
    const terms = compileTerms(searchTerms(keyword));
    if (terms.length) {
      const scored = result.map((job) => {
        const haystack = [
          job.title,
          job.companyName,
          job.domain,
          job.location,
          job.jobType,
          job.experience,
          job.workMode ?? "",
          // so searches like "fresher" or "entry level" find 0-1 year roles too
          job.experience === "Fresher" || job.experience === "0-1 years"
            ? "fresher freshers entry level graduate"
            : "",
          job.experience === "Internship" || job.jobType === "Internship"
            ? "intern internship"
            : "",
          ...job.skills,
        ]
          .join(" ")
          .toLowerCase();
        return {
          job,
          hits: termHits(haystack, terms),
          inTitle: termHits(job.title.toLowerCase(), terms),
        };
      });
      const best = scored.reduce((m, s) => Math.max(m, s.hits), 0);
      // Every word found → those jobs. Otherwise show the closest matches
      // (at least half the words) instead of an empty page.
      const need = best === terms.length ? terms.length : Math.max(1, Math.ceil(terms.length / 2));
      const kept = best >= need ? scored.filter((s) => s.hits >= best) : [];
      for (const s of kept) titleScore.set(s.job.id, s.inTitle);
      result = kept.map((s) => s.job);
    }
  }

  if (location) {
    // "Bangalore", "Gurgaon", "WFH" find Bengaluru, Gurugram and remote jobs too.
    const places = compileTerms(searchTerms(location));
    result = result.filter((job) => {
      const where = `${job.location} ${job.country} ${job.workMode ?? ""}`.toLowerCase();
      return places.length ? termHits(where, places) === places.length : where.includes(location);
    });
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
  else {
    sorted.sort((a, b) => {
      const rank = (j: Job) => (j.status === "closing-soon" ? 1 : 0);
      const inTitle = (j: Job) => titleScore.get(j.id) ?? 0;
      return inTitle(b) - inTitle(a) || rank(b) - rank(a) || posted(b) - posted(a);
    });
    return featuredFirst(sorted);
  }

  return sorted;
}

export async function listJobs(query: JobQuery = {}): Promise<Paged<Job>> {
  const filtered = filterJobs(await loadJobs(), query);
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 8;
  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
  };
}

export async function getJob(id: string): Promise<Job | null> {
  const all = await loadJobs();
  return all.find((j) => j.id === id) ?? null;
}

/** Job page: one visible job plus its company website, or null when it's gone. */
export async function getJobPage(id: string): Promise<LiveJobPage | null> {
  if (isLiveDataEnabled()) {
    const page = await fetchLiveJob(id);
    return page && VISIBLE_STATUSES.has(page.job.status) ? page : null;
  }
  const job = mockJobs.find((j) => j.id === id && VISIBLE_STATUSES.has(j.status));
  if (!job) return null;
  const company = mockCompanies.find((c) => c.id === job.companyId);
  return { job, companyWebsite: company?.website ?? "" };
}

/**
 * Starts loading a job's full text in the background (hover or touch on a card),
 * so the quick view opens with the description already there. Results are cached.
 */
export function prefetchJobDetails(job: Job): void {
  if (!needsJobDetails(job)) return;
  void getJobPage(job.id).catch(() => undefined);
}

/** Sitemap: every visible job, newest first. */
export async function listVisibleJobs(): Promise<Job[]> {
  return filterJobs(await loadJobs(), { sort: "newest" });
}

/** Saved jobs page: returns the still-live jobs for the given ids, in the same order. */
export async function getJobsByIds(ids: string[]): Promise<Job[]> {
  if (!ids.length) return [];
  const byId = new Map((await loadJobs()).map((j) => [j.id, j]));
  return ids.map((id) => byId.get(id)).filter((j): j is Job => Boolean(j));
}

export async function listFeaturedJobs(limit = 6): Promise<Job[]> {
  return featuredFirst(filterJobs(await loadJobs(), { sort: "newest" })).slice(0, limit);
}

/** Keeps the card counter in sync with the jobs actually visible in search. */
const withLiveJobCount = (company: Company, all: Job[]): Company => ({
  ...company,
  activeJobsCount: all.filter((j) => j.companyId === company.id && VISIBLE_STATUSES.has(j.status))
    .length,
});

export async function listCompanies(search = ""): Promise<Company[]> {
  const [all, companies] = await Promise.all([loadJobs(), loadCompanies()]);
  const term = search.trim().toLowerCase();
  const result = term
    ? companies.filter(
        (c) => c.name.toLowerCase().includes(term) || c.industry.toLowerCase().includes(term),
      )
    : companies;
  return result.map((c) => withLiveJobCount(c, all));
}

export async function getCompany(id: string): Promise<{ company: Company; jobs: Job[] } | null> {
  const [all, companies] = await Promise.all([loadJobs(), loadCompanies()]);
  const company = companies.find((c) => c.id === id);
  if (!company) return null;
  const companyJobs = featuredFirst(
    filterJobs(all, { sort: "newest" }).filter((j) => j.companyId === id),
  );
  return { company: withLiveJobCount(company, all), jobs: companyJobs };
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

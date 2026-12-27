import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Company, ExperienceLevel, Job, JobStatus, JobType, WorkMode } from "@/types";

/**
 * Reads jobs and companies from the JobsScope Supabase database.
 *
 * Uses its own env names so the site only switches to the database once
 * VITE_JOBSSCOPE_DB_URL and VITE_JOBSSCOPE_DB_KEY are set in Vercel.
 * The key is Supabase's public "publishable" (anon) key: visitors can only
 * read what the database security rules allow.
 */

const DB_URL = import.meta.env["VITE_JOBSSCOPE_DB_URL"] as string | undefined;
const DB_KEY = import.meta.env["VITE_JOBSSCOPE_DB_KEY"] as string | undefined;

export const isLiveDataEnabled = () => Boolean(DB_URL && DB_KEY);

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!DB_URL || !DB_KEY) throw new Error("JobsScope database is not configured");
  client ??= createClient(DB_URL, DB_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

interface CompanyRow {
  id: string;
  name: string;
  logo: string;
  industry: string;
  description: string;
  headquarters: string;
  website: string;
  linkedin: string;
  career_page: string;
}

interface JobRow {
  id: string;
  company_id: string;
  title: string;
  location: string;
  country: string;
  experience: string;
  job_type: string;
  work_mode: string | null;
  domain: string;
  skills: string[] | null;
  description?: string;
  responsibilities?: string[] | null;
  requirements?: string[] | null;
  benefits?: string[] | null;
  salary: string | null;
  posted_at: string;
  opening_date: string | null;
  application_deadline: string | null;
  source_url: string;
  status: string;
  last_checked_at: string;
  companies: Pick<CompanyRow, "name" | "logo" | "career_page"> | null;
}

const COMPANY_COLUMNS =
  "id, name, logo, industry, description, headquarters, website, linkedin, career_page";

const toCompany = (r: CompanyRow): Company => ({
  id: r.id,
  name: r.name,
  logo: r.logo,
  industry: r.industry,
  description: r.description,
  headquarters: r.headquarters,
  website: r.website,
  linkedin: r.linkedin,
  careerPage: r.career_page,
  activeJobsCount: 0,
});

const toJob = (r: JobRow): Job => ({
  id: r.id,
  title: r.title,
  companyId: r.company_id,
  companyName: r.companies?.name ?? "",
  companyLogo: r.companies?.logo ?? "",
  location: r.location,
  country: r.country,
  experience: r.experience as ExperienceLevel,
  jobType: r.job_type as JobType,
  workMode: (r.work_mode ?? null) as WorkMode,
  domain: r.domain,
  skills: r.skills ?? [],
  description: r.description ?? "",
  responsibilities: r.responsibilities ?? [],
  requirements: r.requirements ?? [],
  benefits: r.benefits ?? [],
  salary: r.salary,
  postedDate: r.posted_at,
  openingDate: r.opening_date,
  applicationDeadline: r.application_deadline,
  sourceUrl: r.source_url,
  sourceCompanyCareerUrl: r.companies?.career_page ?? "",
  status: r.status as JobStatus,
  lastCheckedAt: r.last_checked_at,
});

// Small in-memory cache so one page view doesn't query the same data repeatedly.
const CACHE_MS = 60_000;
let jobsCache: { at: number; data: Promise<Job[]> } | null = null;
let companiesCache: { at: number; data: Promise<Company[]> } | null = null;

/**
 * Columns for lists and cards. Long text (description, responsibilities,
 * requirements, benefits) is left out: it made the list ~30x heavier and is
 * only loaded when someone opens a job (see fetchLiveJob).
 */
const JOB_LIST_COLUMNS =
  "id, company_id, title, location, country, experience, job_type, work_mode, domain, skills, salary, posted_at, opening_date, application_deadline, source_url, status, last_checked_at, companies(name, logo, career_page)";

/** Supabase returns at most 1,000 rows per request, so larger lists load in pages. */
const PAGE_ROWS = 1000;
const MAX_JOBS = 20_000;

/** True when a job came from the light list and its long text hasn't been loaded yet. */
export const needsJobDetails = (job: Job) =>
  isLiveDataEnabled() &&
  !job.description &&
  !job.responsibilities.length &&
  !job.requirements.length &&
  !job.benefits.length;

export function fetchLiveJobs(): Promise<Job[]> {
  if (jobsCache && Date.now() - jobsCache.at < CACHE_MS) return jobsCache.data;
  const data = (async () => {
    const rows: JobRow[] = [];
    for (let from = 0; from < MAX_JOBS; from += PAGE_ROWS) {
      const { data: page, error } = await db()
        .from("jobs")
        .select(JOB_LIST_COLUMNS)
        .order("posted_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + PAGE_ROWS - 1);
      if (error) throw new Error(`Could not load jobs: ${error.message}`);
      rows.push(...((page ?? []) as unknown as JobRow[]));
      if (!page || page.length < PAGE_ROWS) break;
    }
    return rows.map(toJob);
  })();
  jobsCache = { at: Date.now(), data };
  data.catch(() => (jobsCache = null));
  return data;
}

export function fetchLiveCompanies(): Promise<Company[]> {
  if (companiesCache && Date.now() - companiesCache.at < CACHE_MS) return companiesCache.data;
  const data = (async () => {
    const { data: rows, error } = await db()
      .from("companies")
      .select(COMPANY_COLUMNS)
      .order("name", { ascending: true });
    if (error) throw new Error(`Could not load companies: ${error.message}`);
    return (rows as CompanyRow[]).map(toCompany);
  })();
  companiesCache = { at: Date.now(), data };
  data.catch(() => (companiesCache = null));
  return data;
}

export interface LiveJobPage {
  job: Job;
  companyWebsite: string;
}

/** One live job for its own page. Expired or hidden jobs return null (the database hides them). */
const detailCache = new Map<string, { at: number; data: Promise<LiveJobPage | null> }>();

export function fetchLiveJob(id: string): Promise<LiveJobPage | null> {
  const hit = detailCache.get(id);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const data = loadLiveJob(id);
  detailCache.set(id, { at: Date.now(), data });
  if (detailCache.size > 500) detailCache.delete(detailCache.keys().next().value as string);
  data.catch(() => detailCache.delete(id));
  return data;
}

async function loadLiveJob(id: string): Promise<LiveJobPage | null> {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return null;
  const { data: row, error } = await db()
    .from("jobs")
    .select(`*, companies(name, logo, career_page, website)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load job: ${error.message}`);
  if (!row) return null;
  const r = row as JobRow & { companies: (JobRow["companies"] & { website?: string }) | null };
  return { job: toJob(r), companyWebsite: r.companies?.website ?? "" };
}

/**
 * Ids of jobs that are featured right now (featured_until in the future).
 * Kept as a separate small query so the site keeps working even before the
 * phase11 SQL adds the column: any error just means "no featured jobs".
 */
let featuredCache: { at: number; data: Promise<Set<string>> } | null = null;

export function fetchFeaturedIds(): Promise<Set<string>> {
  if (featuredCache && Date.now() - featuredCache.at < CACHE_MS) return featuredCache.data;
  const data = (async () => {
    try {
      const { data: rows, error } = await db()
        .from("jobs")
        .select("id")
        .gt("featured_until", new Date().toISOString())
        .limit(200);
      if (error) return new Set<string>();
      return new Set((rows ?? []).map((r) => (r as { id: string }).id));
    } catch {
      return new Set<string>();
    }
  })();
  featuredCache = { at: Date.now(), data };
  return data;
}

/** An approved college page (public fields only; contact details stay admin-only). */
export interface CollegePage {
  slug: string;
  name: string;
  city: string;
  website: string | null;
  approved_at: string | null;
}

let collegesCache: { at: number; data: Promise<CollegePage[]> } | null = null;

/** Approved college pages. Any error (e.g. before the phase15 SQL is run) means "none yet". */
export function fetchCollegePages(): Promise<CollegePage[]> {
  if (!isLiveDataEnabled()) return Promise.resolve([]);
  if (collegesCache && Date.now() - collegesCache.at < CACHE_MS) return collegesCache.data;
  const data = (async () => {
    try {
      const { data: rows, error } = await db().rpc("list_college_pages");
      if (error) return [];
      return (rows as CollegePage[] | null) ?? [];
    } catch {
      return [];
    }
  })();
  collegesCache = { at: Date.now(), data };
  return data;
}

/** Called after admin edits so public pages show fresh data immediately. */
export function clearLiveCache() {
  collegesCache = null;
  jobsCache = null;
  companiesCache = null;
  featuredCache = null;
  detailCache.clear();
}

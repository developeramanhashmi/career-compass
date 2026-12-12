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
  description: string;
  responsibilities: string[] | null;
  requirements: string[] | null;
  benefits: string[] | null;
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
  description: r.description,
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

export function fetchLiveJobs(): Promise<Job[]> {
  if (jobsCache && Date.now() - jobsCache.at < CACHE_MS) return jobsCache.data;
  const data = (async () => {
    const { data: rows, error } = await db()
      .from("jobs")
      .select(`*, companies(name, logo, career_page)`)
      .order("posted_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(`Could not load jobs: ${error.message}`);
    return (rows as JobRow[]).map(toJob);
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
export async function fetchLiveJob(id: string): Promise<LiveJobPage | null> {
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

/** Called after admin edits so public pages show fresh data immediately. */
export function clearLiveCache() {
  jobsCache = null;
  companiesCache = null;
}

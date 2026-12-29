import type { Session } from "@supabase/supabase-js";
import { authDb, isAuthConfigured } from "@/services/userAuth";

/**
 * Admin-only data access for the JobsScope database.
 * Uses the same public URL/key as the site, but signs the admin in, so the
 * database security rules (public.is_admin()) allow add / edit / delete.
 */

export const isAdminConfigured = isAuthConfigured;

/** Admins sign in with the same account system as everyone else. */
export const adminDb = authDb;

export type { Session };

export interface AdminCompany {
  id: string;
  name: string;
  logo: string;
  industry: string;
  description: string;
  headquarters: string;
  website: string;
  linkedin: string;
  career_page: string;
  is_active: boolean;
  is_demo: boolean;
  ats_provider: AtsProvider | null;
  ats_board: string | null;
  crawl_enabled: boolean;
  last_crawled_at: string | null;
  last_crawl_status: string | null;
  last_crawl_count: number | null;
}

export type AtsProvider = "greenhouse" | "lever" | "ashby" | "smartrecruiters" | "workday";
export type CrawlGroup = "boards" | "workday";

export interface AdminJob {
  id: string;
  company_id: string;
  title: string;
  location: string;
  country: string;
  experience: string;
  job_type: string;
  work_mode: string | null;
  domain: string;
  skills: string[];
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  salary: string | null;
  posted_at: string;
  application_deadline: string | null;
  source_url: string;
  status: string;
  is_demo: boolean;
  source: string;
}

export type CompanyInput = Omit<
  AdminCompany,
  "is_demo" | "last_crawled_at" | "last_crawl_status" | "last_crawl_count"
>;
export type JobInput = Omit<AdminJob, "id" | "is_demo" | "posted_at" | "source">;

const fail = (what: string, message: string): never => {
  throw new Error(`${what}: ${message}`);
};

export async function checkIsAdmin(): Promise<boolean> {
  const { data, error } = await adminDb().rpc("is_admin");
  if (error) fail("Could not check admin access", error.message);
  return data === true;
}

export async function listAdminCompanies(): Promise<AdminCompany[]> {
  const { data, error } = await adminDb().from("companies").select("*").order("name");
  if (error) fail("Could not load companies", error.message);
  return (data ?? []) as AdminCompany[];
}

/** Supabase sends at most 1,000 rows per request, so jobs are loaded page by page. */
const ADMIN_PAGE_ROWS = 1000;
const ADMIN_MAX_JOBS = 30_000;

/**
 * Columns the admin lists, counters and post generators need. The long text
 * fields (description, responsibilities, requirements, benefits) are left out
 * so the panel downloads a fraction of the data; they load only when a job is
 * opened for editing (getAdminJob).
 */
const ADMIN_LIST_COLUMNS =
  "id,company_id,title,location,country,experience,job_type,work_mode,domain,skills,salary,posted_at,application_deadline,source_url,status,is_demo,source";

export async function listAdminJobs(): Promise<AdminJob[]> {
  const page = (from: number, withCount = false) =>
    adminDb()
      .from("jobs")
      .select(ADMIN_LIST_COLUMNS, withCount ? { count: "exact" } : undefined)
      .order("posted_at", { ascending: false })
      .order("id", { ascending: true }) // stable order so pages never overlap or skip
      .range(from, from + ADMIN_PAGE_ROWS - 1);

  const first = await page(0, true);
  if (first.error) fail("Could not load jobs", first.error.message);
  const rows = [...((first.data ?? []) as unknown as AdminJob[])];
  const total = Math.min(first.count ?? rows.length, ADMIN_MAX_JOBS);

  // Remaining pages in parallel (a few at a time) to keep the admin panel fast.
  const starts: number[] = [];
  for (let from = ADMIN_PAGE_ROWS; from < total; from += ADMIN_PAGE_ROWS) starts.push(from);
  for (let i = 0; i < starts.length; i += 4) {
    const results = await Promise.all(starts.slice(i, i + 4).map((from) => page(from)));
    for (const r of results) {
      if (r.error) fail("Could not load jobs", r.error.message);
      rows.push(...((r.data ?? []) as unknown as AdminJob[]));
    }
  }
  for (const j of rows) {
    j.description ??= "";
    j.responsibilities ??= [];
    j.requirements ??= [];
    j.benefits ??= [];
    j.skills ??= [];
  }
  return rows;
}

/** Full job (with long text) for the edit form. */
export async function getAdminJob(id: string): Promise<AdminJob> {
  const { data, error } = await adminDb().from("jobs").select("*").eq("id", id).single();
  if (error) fail("Could not load job", error.message);
  return data as AdminJob;
}

export async function saveCompany(input: CompanyInput, isNew: boolean) {
  const db = adminDb().from("companies");
  const { error } = isNew ? await db.insert(input) : await db.update(input).eq("id", input.id);
  if (error) {
    if (error.code === "23505")
      fail("Could not save company", "a company with this ID already exists");
    fail("Could not save company", error.message);
  }
}

export async function deleteCompany(id: string) {
  const { error } = await adminDb().from("companies").delete().eq("id", id);
  if (error) fail("Could not delete company", error.message);
}

export async function saveJob(input: JobInput, id: string | null) {
  const db = adminDb().from("jobs");
  const { error } = id ? await db.update(input).eq("id", id) : await db.insert(input);
  if (error) fail("Could not save job", error.message);
}

export async function setJobStatus(id: string, status: string) {
  const { error } = await adminDb().from("jobs").update({ status }).eq("id", id);
  if (error) fail("Could not update job", error.message);
}

/**
 * Featured (paid) jobs: id -> featured_until. Returns null when the
 * phase11_featured_jobs.sql column doesn't exist yet.
 */
export async function listFeaturedJobMap(): Promise<Map<string, string> | null> {
  const { data, error } = await adminDb()
    .from("jobs")
    .select("id, featured_until")
    .not("featured_until", "is", null)
    .limit(1000);
  if (error) return null;
  return new Map(
    ((data ?? []) as { id: string; featured_until: string }[]).map((r) => [r.id, r.featured_until]),
  );
}

/** Feature a job for `days` days from now, or remove it with null. */
export async function setJobFeatured(id: string, days: number | null) {
  const featured_until = days ? new Date(Date.now() + days * 24 * 3600_000).toISOString() : null;
  const { error } = await adminDb().from("jobs").update({ featured_until }).eq("id", id);
  if (error)
    fail(
      "Could not update featured",
      /featured_until/.test(error.message)
        ? "Run supabase/manual/phase11_featured_jobs.sql in Supabase first."
        : error.message,
    );
}

export async function deleteJob(id: string) {
  const { error } = await adminDb().from("jobs").delete().eq("id", id);
  if (error) fail("Could not delete job", error.message);
}

/** Same rule as the database: live while active and before deadline / 30 days. */
export function isJobLive(job: Pick<AdminJob, "status" | "application_deadline" | "posted_at">) {
  if (job.status !== "active" && job.status !== "closing-soon") return false;
  const now = Date.now();
  if (job.application_deadline) return new Date(job.application_deadline).getTime() > now;
  return new Date(job.posted_at).getTime() > now - 30 * 24 * 3600_000;
}

// ---------------------------------------------------------------- crawler

export interface CrawlCompanySummary {
  company: string;
  status: "ok" | "failed";
  found: number;
  added: number;
  closed: number;
  error?: string;
}

export interface CrawlRun {
  id: number;
  trigger: "manual" | "schedule";
  /** Added by phase7_workday.sql; older rows are "boards". */
  crawl_group?: CrawlGroup;
  /** Workday only: companies left for the next run (time budget). */
  waiting?: number;
  status: "running" | "success" | "partial" | "failed";
  started_at: string;
  finished_at: string | null;
  jobs_found: number;
  jobs_added: number;
  jobs_closed: number;
  summary: CrawlCompanySummary[];
}

export async function listCrawlRuns(): Promise<CrawlRun[]> {
  const { data, error } = await adminDb()
    .from("crawl_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(1); // only the latest run is shown
  if (error) {
    // Table is created by phase4_crawler.sql; before that just show nothing.
    if (error.code === "42P01" || error.code === "PGRST205") return [];
    fail("Could not load crawl history", error.message);
  }
  return (data ?? []) as CrawlRun[];
}

/** Starts the crawl-jobs Edge Function. Takes up to a couple of minutes. */
export async function runCrawl(
  group: CrawlGroup = "boards",
): Promise<CrawlRun | { error: string }> {
  const { data, error } = await adminDb().functions.invoke("crawl-jobs", {
    body: { trigger: "manual", group },
  });
  if (error) {
    let message = error.message;
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      try {
        const body = (await ctx.json()) as { error?: string };
        if (body.error) message = body.error;
      } catch {
        /* keep default message */
      }
    }
    if (/failed to send|not found|404/i.test(message)) {
      message = "The crawl-jobs function is not deployed yet in Supabase";
    }
    return { error: message };
  }
  return data as CrawlRun;
}

export interface LinkCheckRun {
  id: number;
  started_at: string;
  finished_at: string | null;
  trigger: "manual" | "schedule";
  status: "running" | "success" | "failed";
  checked: number;
  ok: number;
  broken: number;
  hidden: number;
  unknown: number;
  summary: { title: string; company: string; code: number | string }[];
}

/** Latest apply-link check (table from phase13_links_and_freshers.sql). */
export async function latestLinkCheck(): Promise<LinkCheckRun | null> {
  const { data, error } = await adminDb()
    .from("link_check_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(1);
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return null;
    fail("Could not load link checks", error.message);
  }
  return ((data ?? [])[0] as LinkCheckRun | undefined) ?? null;
}

/** Opens the apply links of live jobs and hides the broken ones (check-job-links function). */
export async function runLinkCheck(): Promise<
  | {
      checked: number;
      ok: number;
      broken: number;
      hidden: number;
      unknown: number;
      waiting?: number;
    }
  | { error: string }
> {
  const { data, error } = await adminDb().functions.invoke("check-job-links", { body: {} });
  if (error) {
    let message = error.message;
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      try {
        const body = (await ctx.json()) as { error?: string };
        if (body.error) message = body.error;
      } catch {
        /* keep default message */
      }
    }
    if (/failed to send|not found|404/i.test(message)) {
      message = "The check-job-links function is not deployed yet in Supabase";
    }
    return { error: message };
  }
  return data as { checked: number; ok: number; broken: number; hidden: number; unknown: number };
}

/** Posts the newest not-yet-posted jobs to the Telegram channel right now. */
export async function postToTelegram(): Promise<{
  posted?: number;
  skipped?: boolean;
  reason?: string;
  error?: string;
}> {
  const { data, error } = await adminDb().functions.invoke("telegram-post", { body: {} });
  if (error) {
    let message = error.message;
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      try {
        const body = (await ctx.json()) as { error?: string };
        if (body.error) message = body.error;
      } catch {
        /* keep default message */
      }
    }
    if (/failed to send|not found|404/i.test(message)) {
      message = "The telegram-post function is not deployed yet in Supabase";
    }
    return { error: message };
  }
  return data as { posted?: number; skipped?: boolean; reason?: string };
}

/** Deletes every job and company marked as demo data. */
export async function deleteDemoData() {
  const db = adminDb();
  const jobs = await db.from("jobs").delete().eq("is_demo", true);
  if (jobs.error) fail("Could not delete demo jobs", jobs.error.message);
  const companies = await db.from("companies").delete().eq("is_demo", true);
  if (companies.error) fail("Could not delete demo companies", companies.error.message);
}

// ---------------------------------------------------------------- job flow

export interface FlowCrawlRun {
  started_at: string;
  crawl_group?: CrawlGroup;
  status: string;
  jobs_added: number;
  jobs_closed: number;
}

export interface FlowLinkRun {
  started_at: string;
  hidden: number;
}

/** Small columns only, for the Job flow dashboard (last `days` days). */
export async function listJobFlowHistory(
  days = 14,
): Promise<{ crawls: FlowCrawlRun[]; links: FlowLinkRun[] }> {
  const since = new Date(Date.now() - days * 24 * 3600_000).toISOString();
  const [crawls, links] = await Promise.all([
    adminDb()
      .from("crawl_runs")
      .select("started_at, crawl_group, status, jobs_added, jobs_closed")
      .gte("started_at", since)
      .order("started_at", { ascending: true })
      .limit(1000),
    adminDb()
      .from("link_check_runs")
      .select("started_at, hidden")
      .gte("started_at", since)
      .order("started_at", { ascending: true })
      .limit(500),
  ]);
  const missing = (code?: string) => code === "42P01" || code === "PGRST205";
  if (crawls.error && !missing(crawls.error.code))
    fail("Could not load crawl history", crawls.error.message);
  return {
    crawls: (crawls.error ? [] : (crawls.data ?? [])) as FlowCrawlRun[],
    links: (links.error ? [] : (links.data ?? [])) as FlowLinkRun[],
  };
}

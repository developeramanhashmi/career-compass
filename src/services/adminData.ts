import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Admin-only data access for the JobsScope database.
 * Uses the same public URL/key as the site, but signs the admin in, so the
 * database security rules (public.is_admin()) allow add / edit / delete.
 */

const DB_URL = import.meta.env["VITE_JOBSSCOPE_DB_URL"] as string | undefined;
const DB_KEY = import.meta.env["VITE_JOBSSCOPE_DB_KEY"] as string | undefined;

export const isAdminConfigured = () => Boolean(DB_URL && DB_KEY);

let client: SupabaseClient | null = null;
export function adminDb(): SupabaseClient {
  if (!DB_URL || !DB_KEY) throw new Error("JobsScope database is not configured");
  client ??= createClient(DB_URL, DB_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "jobsscope-admin-auth" },
  });
  return client;
}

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

export type AtsProvider = "greenhouse" | "lever" | "ashby" | "smartrecruiters";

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

export async function listAdminJobs(): Promise<AdminJob[]> {
  const { data, error } = await adminDb()
    .from("jobs")
    .select("*")
    .order("posted_at", { ascending: false })
    .limit(2000);
  if (error) fail("Could not load jobs", error.message);
  return (data ?? []) as AdminJob[];
}

export async function saveCompany(input: CompanyInput, isNew: boolean) {
  const db = adminDb().from("companies");
  const { error } = isNew
    ? await db.insert(input)
    : await db.update(input).eq("id", input.id);
  if (error) {
    if (error.code === "23505") fail("Could not save company", "a company with this ID already exists");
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
    .limit(10);
  if (error) {
    // Table is created by phase4_crawler.sql; before that just show nothing.
    if (error.code === "42P01" || error.code === "PGRST205") return [];
    fail("Could not load crawl history", error.message);
  }
  return (data ?? []) as CrawlRun[];
}

/** Starts the crawl-jobs Edge Function. Takes up to a couple of minutes. */
export async function runCrawl(): Promise<CrawlRun | { error: string }> {
  const { data, error } = await adminDb().functions.invoke("crawl-jobs", {
    body: { trigger: "manual" },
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

/** Deletes every job and company marked as demo data. */
export async function deleteDemoData() {
  const db = adminDb();
  const jobs = await db.from("jobs").delete().eq("is_demo", true);
  if (jobs.error) fail("Could not delete demo jobs", jobs.error.message);
  const companies = await db.from("companies").delete().eq("is_demo", true);
  if (companies.error) fail("Could not delete demo companies", companies.error.message);
}

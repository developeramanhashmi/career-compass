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
}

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
}

export type CompanyInput = Omit<AdminCompany, "is_demo">;
export type JobInput = Omit<AdminJob, "id" | "is_demo" | "posted_at">;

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

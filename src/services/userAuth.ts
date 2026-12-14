import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Signed-in access to the JobsScope database for visitors with an account
 * (and admins). Uses the public URL/key; the database rules only let each
 * person read and change their own profile and saved jobs.
 */

const DB_URL = import.meta.env["VITE_JOBSSCOPE_DB_URL"] as string | undefined;
const DB_KEY = import.meta.env["VITE_JOBSSCOPE_DB_KEY"] as string | undefined;

/** Show "Continue with Google" only after Google is switched on in Supabase. */
export const isGoogleLoginEnabled = () => import.meta.env["VITE_JOBSSCOPE_GOOGLE_LOGIN"] === "true";

export const isAuthConfigured = () => Boolean(DB_URL && DB_KEY);

let client: SupabaseClient | null = null;
export function authDb(): SupabaseClient {
  if (!DB_URL || !DB_KEY) throw new Error("JobsScope database is not configured");
  client ??= createClient(DB_URL, DB_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
      storageKey: "jobsscope-auth",
    },
  });
  return client;
}

export const siteOrigin = () =>
  typeof window === "undefined" ? "https://jobsscope.in" : window.location.origin;

export interface Profile {
  id: string;
  full_name: string;
  headline: string;
  experience: string;
  location: string;
  skills: string[];
}

const PROFILE_COLUMNS = "id, full_name, headline, experience, location, skills";

export async function fetchProfile(userId: string, fallbackName = ""): Promise<Profile> {
  const db = authDb();
  const { data, error } = await db
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (data) return data as Profile;
  // Created automatically on sign-up; this covers accounts made before that.
  const blank: Profile = {
    id: userId,
    full_name: fallbackName,
    headline: "",
    experience: "",
    location: "",
    skills: [],
  };
  const { error: insertError } = await db.from("profiles").insert(blank);
  if (insertError && insertError.code !== "23505") throw insertError;
  return blank;
}

export async function saveProfile(p: Profile): Promise<Profile> {
  const { id, ...fields } = p;
  const { data, error } = await authDb()
    .from("profiles")
    .update(fields)
    .eq("id", id)
    .select(PROFILE_COLUMNS)
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function listSavedJobIds(userId: string): Promise<string[]> {
  const { data, error } = await authDb()
    .from("saved_jobs")
    .select("job_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return (data ?? []).map((r: { job_id: string }) => r.job_id);
}

export async function addSavedJobs(userId: string, jobIds: string[]): Promise<void> {
  if (!jobIds.length) return;
  const { error } = await authDb()
    .from("saved_jobs")
    .upsert(
      jobIds.map((job_id) => ({ user_id: userId, job_id })),
      { onConflict: "user_id,job_id", ignoreDuplicates: true },
    );
  // 23503: a job that no longer exists; skip it silently.
  if (error && error.code !== "23503") throw error;
}

export async function removeSavedJob(userId: string, jobId: string): Promise<void> {
  const { error } = await authDb()
    .from("saved_jobs")
    .delete()
    .eq("user_id", userId)
    .eq("job_id", jobId);
  if (error) throw error;
}

/** Friendly messages for the errors people actually hit. */
export function authErrorMessage(err: unknown): string {
  const msg = String((err as { message?: string })?.message ?? err ?? "");
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/email not confirmed/i.test(msg))
    return "Please confirm your email first — check your inbox.";
  if (/already registered|already exists/i.test(msg))
    return "This email already has an account. Sign in instead.";
  if (/signups? not allowed|signup is disabled/i.test(msg))
    return "New sign-ups are switched off right now.";
  if (/rate limit|too many/i.test(msg))
    return "Too many attempts. Please wait a few minutes and try again.";
  if (/password should be at least/i.test(msg)) return "Password must be at least 8 characters.";
  if (/provider is not enabled/i.test(msg)) return "Google sign-in is not switched on yet.";
  return msg || "Something went wrong. Please try again.";
}

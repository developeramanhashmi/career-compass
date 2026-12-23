// JobsScope - Supabase Edge Function "check-job-links"
//
// Opens the "Apply" link of live jobs and hides jobs whose link is broken, so
// visitors never land on a "job not found" page.
//
// How it decides:
//   * broken  = the company's site says the page doesn't exist (404 / 410), or it
//               sends us to an error page (e.g. Greenhouse "?error=true").
//   * ok      = the page opens normally.
//   * unknown = the site blocked us, was slow or had a server error. Nothing
//               changes for that job; it is simply tried again next time.
//   A job is hidden only after its link is broken on TWO separate runs, so one
//   bad moment on the company's site never removes a good job. Hidden jobs get
//   status "removed", which the crawler never brings back.
//
// Workday career sites are skipped: they show a normal page even for closed jobs,
// and the crawler already closes Workday jobs that leave the company's board.
//
// Each run checks up to MAX_PER_RUN jobs (the ones checked longest ago first),
// at most 2 requests at a time per website, inside a 100-second time budget.
// It runs in Supabase, never on the website, so it can't slow JobsScope down.
//
// Who can start it:
//   * a signed-in JobsScope admin ("Check apply links" in /admin) - any time
//   * the schedule (see phase13_links_and_freshers.sql) - at most every 10 hours

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const MAX_PER_RUN = 300;
const TIME_BUDGET_MS = 100_000;
const REQUEST_TIMEOUT_MS = 10_000;
const PER_HOST = 2;
const TOTAL_PARALLEL = 10;
const FAILS_TO_HIDE = 2;
const PUBLIC_COOLDOWN_HOURS = 10;
const USER_AGENT = "Mozilla/5.0 (compatible; JobsScopeBot/1.0; +https://jobsscope.in)";

/** Sites that always answer "200 OK", even for closed jobs - checking them proves nothing. */
const SKIP_HOSTS = /(^|\.)myworkdayjobs\.com$|(^|\.)myworkdaysite\.com$/i;
/** Where companies send visitors when a job is gone. */
const ERROR_URL = /[?&]error=true\b|\/(404|not-?found|job-?not-?found|page-?not-?found|expired|job-?closed)(\/|$|\?)/i;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Verdict = "ok" | "broken" | "unknown" | "skipped";

interface JobRow {
  id: string;
  title: string;
  source_url: string;
  link_fail_count: number | null;
  companies: { name: string } | { name: string }[] | null;
}

async function isAdminRequest(req: Request): Promise<boolean> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ") || auth.slice(7) === ANON_KEY) return false;
  const userDb = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await userDb.rpc("is_admin");
  return !error && data === true;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export async function checkLink(url: string): Promise<{ verdict: Verdict; code: number | string }> {
  const host = hostOf(url);
  if (!host || !/^https?:\/\//i.test(url)) return { verdict: "broken", code: "bad url" };
  if (SKIP_HOSTS.test(host)) return { verdict: "skipped", code: "workday" };
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    // We only need the status, not the page.
    const finalUrl = res.url || url;
    // Status and address are known now; we don't need the page itself.
    await res.body?.cancel().catch(() => {});
    if (res.status === 404 || res.status === 410) return { verdict: "broken", code: res.status };
    // SmartRecruiters answers 400 for job IDs that no longer exist.
    if (res.status === 400 && /(^|\.)smartrecruiters\.com$/.test(host)) return { verdict: "broken", code: 400 };
    if (res.ok) {
      if (finalUrl !== url && ERROR_URL.test(new URL(finalUrl).pathname + new URL(finalUrl).search)) {
        return { verdict: "broken", code: "error page" };
      }
      return { verdict: "ok", code: res.status };
    }
    return { verdict: "unknown", code: res.status }; // 403, 429, 5xx...
  } catch (e) {
    return { verdict: "unknown", code: e instanceof Error ? e.name : "error" };
  }
}

/** Runs the checks with a limit per website and overall, stopping at the time budget. */
export async function checkAll(rows: JobRow[], deadline: number) {
  const results = new Map<string, { verdict: Verdict; code: number | string }>();
  const queue = [...rows];
  const busy = new Map<string, number>();
  let running = 0;

  await new Promise<void>((resolve) => {
    const next = () => {
      if (Date.now() > deadline) queue.length = 0;
      if (queue.length === 0 && running === 0) return resolve();
      while (running < TOTAL_PARALLEL && queue.length > 0) {
        const i = queue.findIndex((r) => (busy.get(hostOf(r.source_url)) ?? 0) < PER_HOST);
        if (i === -1) break;
        const [row] = queue.splice(i, 1);
        const host = hostOf(row.source_url);
        busy.set(host, (busy.get(host) ?? 0) + 1);
        running++;
        checkLink(row.source_url)
          .then((r) => results.set(row.id, r))
          .finally(() => {
            busy.set(host, (busy.get(host) ?? 1) - 1);
            running--;
            next();
          });
      }
      if (queue.length === 0 && running === 0) resolve();
    };
    next();
  });
  return results;
}

async function updateIds(db: SupabaseClient, ids: string[], patch: Record<string, unknown>) {
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await db.from("jobs").update(patch).in("id", ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "Function is not configured" }, 500);

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const admin = await isAdminRequest(req);

  const { data: recent } = await db
    .from("link_check_runs")
    .select("status, started_at")
    .order("started_at", { ascending: false })
    .limit(1);
  const last = recent?.[0];
  const lastAt = last ? new Date(last.started_at as string).getTime() : 0;
  if (last?.status === "running" && Date.now() - lastAt < 5 * 60_000) {
    return json({ error: "A link check is already running. Try again in a few minutes." }, 409);
  }
  if (!admin && Date.now() - lastAt < PUBLIC_COOLDOWN_HOURS * 3600_000) {
    return json({ skipped: true, reason: "Checked recently" });
  }

  const { data: rows, error } = await db
    .from("jobs")
    .select("id, title, source_url, link_fail_count, companies(name)")
    .in("status", ["active", "closing-soon"])
    .eq("is_demo", false)
    .order("link_checked_at", { ascending: true, nullsFirst: true })
    .limit(MAX_PER_RUN);
  if (error) return json({ error: `Could not load jobs: ${error.message}` }, 500);

  const { data: run } = await db
    .from("link_check_runs")
    .insert({ trigger: admin ? "manual" : "schedule" })
    .select("id")
    .single();

  const list = (rows ?? []) as JobRow[];
  const results = await checkAll(list, Date.now() + TIME_BUDGET_MS);
  const now = new Date().toISOString();

  const ok: string[] = [];
  const skipped: string[] = [];
  const unknown: string[] = [];
  const firstFail: string[] = [];
  const hide: string[] = [];
  const hidden: { title: string; company: string; code: number | string }[] = [];
  for (const row of list) {
    const r = results.get(row.id);
    if (!r) continue; // ran out of time: checked next run
    if (r.verdict === "ok") ok.push(row.id);
    else if (r.verdict === "skipped") skipped.push(row.id);
    else if (r.verdict === "unknown") unknown.push(row.id);
    else if ((row.link_fail_count ?? 0) + 1 >= FAILS_TO_HIDE) {
      hide.push(row.id);
      const c = Array.isArray(row.companies) ? row.companies[0] : row.companies;
      hidden.push({ title: row.title, company: c?.name ?? "", code: r.code });
    } else firstFail.push(row.id);
  }

  let status = "success";
  let message: string | undefined;
  try {
    await updateIds(db, ok, { link_checked_at: now, link_status: "ok", link_fail_count: 0 });
    await updateIds(db, skipped, { link_checked_at: now });
    await updateIds(db, unknown, { link_checked_at: now, link_status: "unknown" });
    await updateIds(db, firstFail, { link_checked_at: now, link_status: "broken", link_fail_count: 1 });
    await updateIds(db, hide, {
      link_checked_at: now,
      link_status: "broken",
      link_fail_count: FAILS_TO_HIDE,
      status: "removed",
    });
  } catch (e) {
    status = "failed";
    message = e instanceof Error ? e.message.slice(0, 200) : "update failed";
  }

  const totals = {
    checked: results.size,
    ok: ok.length + skipped.length,
    broken: firstFail.length + hide.length,
    hidden: hide.length,
    unknown: unknown.length,
  };
  if (run?.id) {
    await db
      .from("link_check_runs")
      .update({ status, finished_at: new Date().toISOString(), ...totals, summary: hidden.slice(0, 100) })
      .eq("id", run.id);
  }
  return json({ status, ...totals, waiting: list.length - results.size, hidden_jobs: hidden, error: message });
});

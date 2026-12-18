// JobsScope - Supabase Edge Function "telegram-post"
//
// Posts the newest jobs to the JobsScope Telegram channel as one short digest
// (up to 8 jobs, max 2 per company, each job only ever posted once).
//
// Who can start it:
//   * the schedule (3 times a day, see phase9_telegram.sql) - only if the last
//     post was more than 3 hours ago, so nobody can spam the channel
//   * a signed-in JobsScope admin ("Post to Telegram now" in /admin) - any time
//
// Needs two Edge Function secrets (Supabase -> Edge Functions -> Secrets):
//   TELEGRAM_BOT_TOKEN  - from @BotFather (never put it in code or chat)
//   TELEGRAM_CHANNEL    - the channel username, e.g. @jobsscope

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "";
const CHANNEL = Deno.env.get("TELEGRAM_CHANNEL") ?? "";

const SITE = "https://jobsscope.in";
const WHATSAPP = "https://whatsapp.com/channel/0029Vb75EtpKmCPUnseiK218";
const MAX_JOBS = 8;
const MAX_PER_COMPANY = 2;
const NEW_WITHIN_HOURS = 72;
const COOLDOWN_HOURS = 3;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Same rule as src/lib/job-seo.ts jobSlug() so links open the right page. */
function jobSlug(id: string, title: string, company: string): string {
  const words = `${title} ${company}`
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return words ? `${words}--${id}` : id;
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

interface JobRow {
  id: string;
  title: string;
  location: string;
  experience: string;
  work_mode: string | null;
  company_id: string;
  companies: { name: string } | { name: string }[] | null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "Function is not configured" }, 500);
  if (!BOT_TOKEN || !CHANNEL) {
    return json({ error: "Telegram is not set up yet: add TELEGRAM_BOT_TOKEN and TELEGRAM_CHANNEL secrets" }, 500);
  }

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const admin = await isAdminRequest(req);

  if (!admin) {
    const { data: last } = await db
      .from("telegram_posts")
      .select("posted_at")
      .eq("status", "sent")
      .order("posted_at", { ascending: false })
      .limit(1);
    const lastAt = last?.[0] ? new Date(last[0].posted_at as string).getTime() : 0;
    if (Date.now() - lastAt < COOLDOWN_HOURS * 3600_000) {
      return json({ skipped: true, reason: "Posted recently" });
    }
  }

  // Newest live jobs that were never posted before
  const since = new Date(Date.now() - NEW_WITHIN_HOURS * 3600_000).toISOString();
  const { data: rows, error } = await db
    .from("jobs")
    .select("id, title, location, experience, work_mode, company_id, companies(name)")
    .in("status", ["active", "closing-soon"])
    .eq("is_demo", false)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return json({ error: "Could not load jobs" }, 500);

  const ids = (rows ?? []).map((r) => r.id as string);
  const posted = new Set<string>();
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await db.from("telegram_posted_jobs").select("job_id").in("job_id", ids.slice(i, i + 100));
    for (const d of data ?? []) posted.add(d.job_id as string);
  }

  const perCompany = new Map<string, number>();
  const pick: JobRow[] = [];
  for (const r of (rows ?? []) as JobRow[]) {
    if (posted.has(r.id)) continue;
    const n = perCompany.get(r.company_id) ?? 0;
    if (n >= MAX_PER_COMPANY) continue;
    perCompany.set(r.company_id, n + 1);
    pick.push(r);
    if (pick.length >= MAX_JOBS) break;
  }
  if (pick.length === 0) return json({ skipped: true, reason: "No new jobs to post" });

  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const lines = pick.map((j, i) => {
    const c = Array.isArray(j.companies) ? j.companies[0]?.name : j.companies?.name;
    const company = c ?? j.company_id;
    const url = `${SITE}/jobs/${jobSlug(j.id, j.title, company)}?ref=telegram`;
    const meta = [j.location, j.experience, j.work_mode].filter(Boolean).join(" · ");
    return `${i + 1}. <b>${esc(j.title)}</b> at ${esc(company)}\n📍 ${esc(meta)}\n👉 <a href="${url}">View &amp; apply</a>`;
  });
  const text =
    `🆕 <b>Fresh jobs on JobsScope · ${esc(date)}</b>\n` +
    `Straight from company career pages. Free, no agents.\n\n` +
    lines.join("\n\n") +
    `\n\n🔎 All jobs: <a href="${SITE}/jobs?ref=telegram">jobsscope.in/jobs</a>` +
    `\n📲 WhatsApp channel: <a href="${WHATSAPP}">join here</a>`;

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: CHANNEL, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  const out = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string; result?: { message_id?: number } };

  if (!res.ok || !out.ok) {
    await db.from("telegram_posts").insert({
      trigger: admin ? "manual" : "schedule",
      status: "failed",
      job_count: 0,
      error: (out.description ?? `HTTP ${res.status}`).slice(0, 300),
    });
    return json({ error: `Telegram said: ${out.description ?? res.status}` }, 502);
  }

  await db.from("telegram_posted_jobs").upsert(pick.map((j) => ({ job_id: j.id })), { onConflict: "job_id" });
  await db.from("telegram_posts").insert({
    trigger: admin ? "manual" : "schedule",
    status: "sent",
    job_count: pick.length,
    message_id: out.result?.message_id ?? null,
  });
  return json({ posted: pick.length });
});

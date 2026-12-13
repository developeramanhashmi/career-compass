// JobsScope crawler - Supabase Edge Function "crawl-jobs"
//
// Reads the public job boards (Greenhouse, Lever, Ashby, SmartRecruiters) of every company
// with crawling turned on, keeps only jobs in India published in the last
// 30 days (or with a future deadline), and saves them. Jobs that disappear
// from the company's board are marked expired.
//
// Who can start it:
//   * a signed-in JobsScope admin ("Crawl now" button in /admin) - any time
//   * the daily schedule (or anyone else) - only if there was no crawl in
//     the last 20 hours, so it can't be abused to hammer the boards.

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const FRESH_DAYS = 30;
const PUBLIC_COOLDOWN_HOURS = 20;
const MAX_DESCRIPTION = 6000;
const USER_AGENT = "JobsScopeBot/1.0 (+https://jobsscope.in)";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// ---------------------------------------------------------------- types

type Provider = "greenhouse" | "lever" | "ashby" | "smartrecruiters";

interface CompanyRow {
  id: string;
  name: string;
  ats_provider: Provider;
  ats_board: string;
}

export interface NormalizedJob {
  external_id: string;
  title: string;
  location: string;
  country: string;
  experience: string;
  job_type: string;
  work_mode: string | null;
  domain: string;
  skills: string[];
  description: string;
  posted_at: string;
  application_deadline: string | null;
  source_url: string;
  /** true = job already saved; keep its stored description, skills and experience */
  partial?: boolean;
}

// ---------------------------------------------------------------- helpers

const INDIA = /\b(india|bengaluru|bangalore|mumbai|delhi|new delhi|ncr|gurgaon|gurugram|noida|hyderabad|pune|chennai|kolkata|ahmedabad|jaipur|kochi|coimbatore|chandigarh|indore|trivandrum|thiruvananthapuram|mysore|mysuru|vadodara|nagpur|lucknow|bhubaneswar)\b/i;

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…", bull: "•", middot: "·",
};
function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

export function htmlToText(html: string): string {
  let s = html.includes("&lt;") ? decodeEntities(html) : html; // Greenhouse escapes its HTML
  s = s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|ul|ol|tr|section)>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s)
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (s.length > MAX_DESCRIPTION) s = s.slice(0, MAX_DESCRIPTION).replace(/\s+\S*$/, "") + " …";
  return s;
}

const SKILLS: [string, RegExp][] = [
  ["Python", /\bpython\b/i], ["Java", /\bjava\b(?!script)/i], ["JavaScript", /\bjavascript\b/i],
  ["TypeScript", /\btypescript\b/i], ["React", /\breact(\.js|js)?\b/i], ["Node.js", /\bnode(\.js|js)?\b/i],
  ["Go", /\bgolang\b|\bgo\b(?= ?(lang|developer|engineer|,|\/))/i], ["Kotlin", /\bkotlin\b/i], ["Swift", /\bswift\b/i],
  ["C++", /c\+\+/i], ["Rust", /\brust\b/i], ["Scala", /\bscala\b/i], ["SQL", /\bsql\b/i],
  ["Spark", /\b(apache )?spark\b/i], ["Kafka", /\bkafka\b/i], ["AWS", /\baws\b|amazon web services/i],
  ["GCP", /\bgcp\b|google cloud/i], ["Azure", /\bazure\b/i], ["Kubernetes", /\bkubernetes\b|\bk8s\b/i],
  ["Docker", /\bdocker\b/i], ["Terraform", /\bterraform\b/i], ["Machine Learning", /machine learning|\bml\b/i],
  ["Excel", /\bexcel\b/i], ["Power BI", /power ?bi/i], ["Tableau", /\btableau\b/i], ["Figma", /\bfigma\b/i],
  ["Android", /\bandroid\b/i], ["iOS", /\bios\b/i], ["Salesforce", /\bsalesforce\b/i], ["Linux", /\blinux\b/i],
];
function extractSkills(text: string): string[] {
  return SKILLS.filter(([, re]) => re.test(text)).map(([name]) => name).slice(0, 8);
}

export function guessExperience(title: string, text: string): string {
  const t = title.toLowerCase();
  if (/\bintern(ship)?\b/.test(t)) return "Internship";
  if (/\b(fresher|graduate|new grad|trainee|entry[- ]level|campus)\b/.test(t)) return "Fresher";
  if (/\b(staff|principal|director|head of|vp|vice president|architect|distinguished)\b/.test(t)) return "8+ years";
  if (/\b(senior|sr\.?|lead|manager)\b/.test(t)) return "5-8 years";
  const m = text.match(/(\d{1,2})\s*\+?\s*(?:-|to|–)?\s*(?:\d{1,2}\s*)?(?:years|yrs)/i);
  if (m) {
    const y = Number(m[1]);
    if (y <= 0) return "Fresher";
    if (y <= 1) return "0-1 years";
    if (y <= 3) return "1-3 years";
    if (y <= 5) return "3-5 years";
    if (y <= 8) return "5-8 years";
    if (y < 30) return "8+ years";
  }
  if (/\b(junior|jr\.?|associate)\b/.test(t)) return "0-1 years";
  if (/\b(ii|2)\b/.test(t)) return "1-3 years";
  if (/\b(iii|3)\b/.test(t)) return "3-5 years";
  return "1-3 years";
}

function guessJobType(title: string, hint = ""): string {
  const s = `${title} ${hint}`.toLowerCase();
  if (/\bintern/.test(s)) return "Internship";
  if (/\b(contract|contractor|temporary|fixed[- ]term)\b/.test(s)) return "Contract";
  if (/\bpart[- ]?time\b/.test(s)) return "Part-time";
  return "Full-time";
}

function guessWorkMode(hint: string): string | null {
  const s = hint.toLowerCase();
  if (/remote/.test(s)) return "Remote";
  if (/hybrid/.test(s)) return "Hybrid";
  if (/on-?site|in[- ]office/.test(s)) return "On-site";
  return null;
}

export function guessDomain(title: string, dept: string): string {
  const s = `${title} ${dept}`.toLowerCase();
  const rules: [string, RegExp][] = [
    ["Data Science", /data scien|machine learning|\bml\b|\bai\b|research scien|applied scien/],
    ["Data Analytics", /analyst|analytics|business intelligence|\bbi\b/],
    ["Cybersecurity", /security|infosec|threat|fraud|risk engineer/],
    ["DevOps", /devops|site reliability|\bsre\b|platform engineer|infrastructure/],
    ["Cloud", /cloud|solutions architect|solutions engineer/],
    ["UI/UX", /design|ux|ui\b|user research/],
    ["Web Development", /front ?end|frontend|web developer|full ?stack/],
    ["Software Development", /engineer|developer|software|sdet|qa\b|android|ios|backend/],
    ["Product", /product manag|product owner|program manag/],
    ["Marketing", /marketing|growth|brand|content|seo|communications|writer|audience|campaign/],
    ["Sales", /sales|account executive|business development|account manag|account development|partnership/],
    ["Finance", /financ|accounting|accountant|tax|treasury|audit|payroll|collection|underwrit|lending|credit/],
    ["HR", /\bhr\b|human resources|recruit|talent|people|employee relations/],
    ["Customer Support", /support|customer success|customer experience|service/],
    ["Operations", /operations|\bops\b|logistics|supply chain|legal|compliance|admin|purchase|procurement|last mile|vigilance|investigation|facilities/],
  ];
  return rules.find(([, re]) => re.test(s))?.[0] ?? "Other";
}

function isFreshOrHasFutureDeadline(posted: string, deadline: string | null, now: number) {
  if (deadline) return new Date(deadline).getTime() > now;
  return new Date(posted).getTime() > now - FRESH_DAYS * 86_400_000;
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

const toIso = (v: unknown): string | null => {
  if (v === null || v === undefined || v === "") return null;
  const d = new Date(v as string | number);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

// ---------------------------------------------------------------- boards
// Each returns ALL jobs on the board (for closing) and the India + fresh ones.

interface BoardResult { allIds: string[]; jobs: NormalizedJob[] }

/* eslint-disable @typescript-eslint/no-explicit-any */
async function readGreenhouse(board: string, now: number): Promise<BoardResult> {
  const data = (await getJson(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`)) as any;
  const list: any[] = Array.isArray(data?.jobs) ? data.jobs : [];
  const jobs: NormalizedJob[] = [];
  for (const j of list) {
    const location = String(j?.location?.name ?? "");
    const offices = (j?.offices ?? []).map((o: any) => `${o?.name ?? ""} ${o?.location ?? ""}`).join(" ");
    if (!INDIA.test(`${location} ${offices}`)) continue;
    const posted = toIso(j.first_published) ?? toIso(j.updated_at) ?? new Date(now).toISOString();
    const deadline = toIso(j.application_deadline);
    if (!isFreshOrHasFutureDeadline(posted, deadline, now)) continue;
    const title = String(j.title ?? "").trim();
    const description = htmlToText(String(j.content ?? ""));
    const dept = (j?.departments ?? []).map((d: any) => d?.name).join(" ");
    jobs.push({
      external_id: `${board}:${j.id}`,
      title,
      location: location || "India",
      country: "India",
      experience: guessExperience(title, description),
      job_type: guessJobType(title),
      work_mode: guessWorkMode(`${location} ${title}`),
      domain: guessDomain(title, dept),
      skills: extractSkills(`${title}\n${description}`),
      description,
      posted_at: posted,
      application_deadline: deadline,
      source_url: String(j.absolute_url ?? ""),
    });
  }
  return { allIds: list.map((j) => `${board}:${j.id}`), jobs };
}

async function readLever(board: string, now: number): Promise<BoardResult> {
  const list = (await getJson(`https://api.lever.co/v0/postings/${encodeURIComponent(board)}?mode=json`)) as any[];
  if (!Array.isArray(list)) throw new Error("unexpected response");
  const jobs: NormalizedJob[] = [];
  for (const j of list) {
    const cats = j?.categories ?? {};
    const all: string[] = Array.isArray(cats.allLocations) ? cats.allLocations : [cats.location ?? ""];
    const india = all.filter((l) => INDIA.test(String(l)));
    if (!india.length && String(j?.country ?? "").toUpperCase() !== "IN") continue;
    const posted = toIso(j.createdAt) ?? new Date(now).toISOString();
    if (!isFreshOrHasFutureDeadline(posted, null, now)) continue;
    const title = String(j.text ?? "").trim();
    const description = htmlToText(
      [j.descriptionPlain ?? j.description ?? "", ...(j.lists ?? []).map((l: any) => `${l?.text ?? ""}\n${l?.content ?? ""}`), j.additionalPlain ?? ""].join("\n\n"),
    );
    jobs.push({
      external_id: `${board}:${j.id}`,
      title,
      location: (india.length ? india : all).slice(0, 3).join(" · ") || "India",
      country: "India",
      experience: guessExperience(title, description),
      job_type: guessJobType(title, cats.commitment ?? ""),
      work_mode: guessWorkMode(`${j.workplaceType ?? ""} ${cats.location ?? ""}`),
      domain: guessDomain(title, `${cats.department ?? ""} ${cats.team ?? ""}`),
      skills: extractSkills(`${title}\n${description}`),
      description,
      posted_at: posted,
      application_deadline: null,
      source_url: String(j.hostedUrl ?? j.applyUrl ?? ""),
    });
  }
  return { allIds: list.map((j) => `${board}:${j.id}`), jobs };
}

async function readAshby(board: string, now: number): Promise<BoardResult> {
  const data = (await getJson(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}`)) as any;
  const list: any[] = (Array.isArray(data?.jobs) ? data.jobs : []).filter((j: any) => j?.isListed !== false);
  const jobs: NormalizedJob[] = [];
  for (const j of list) {
    const locs = [j.location, ...(j.secondaryLocations ?? []).map((s: any) => s?.location)]
      .map((l) => String(l ?? ""))
      .filter(Boolean);
    const addr = JSON.stringify(j.address ?? {});
    const india = locs.filter((l) => INDIA.test(l));
    if (!india.length && !INDIA.test(addr)) continue;
    const posted = toIso(j.publishedAt) ?? new Date(now).toISOString();
    if (!isFreshOrHasFutureDeadline(posted, null, now)) continue;
    const title = String(j.title ?? "").trim();
    const description = htmlToText(String(j.descriptionPlain ?? j.descriptionHtml ?? ""));
    jobs.push({
      external_id: `${board}:${j.id}`,
      title,
      location: (india.length ? india : locs).slice(0, 3).join(" · ") || "India",
      country: "India",
      experience: guessExperience(title, description),
      job_type: guessJobType(title, j.employmentType ?? ""),
      work_mode: j.isRemote ? "Remote" : guessWorkMode(String(j.workplaceType ?? "")),
      domain: guessDomain(title, `${j.department ?? ""} ${j.team ?? ""}`),
      skills: extractSkills(`${title}\n${description}`),
      description,
      posted_at: posted,
      application_deadline: null,
      source_url: String(j.jobUrl ?? j.applyUrl ?? ""),
    });
  }
  return { allIds: list.map((j) => `${board}:${j.id}`), jobs };
}
// SmartRecruiters: the list has no description, so details are fetched one by
// one - but only for jobs we haven't saved yet (max SR_DETAIL_CAP per crawl;
// the rest arrive on the next crawl).
const SR_DETAIL_CAP = 150;
const SR_EXPERIENCE: Record<string, string> = {
  internship: "Internship", entry_level: "0-1 years", associate: "1-3 years",
  mid_senior_level: "5-8 years", director: "8+ years", executive: "8+ years",
};

const SENIORITY_IN_TITLE = /\b(intern(ship)?|fresher|graduate|trainee|junior|jr\.?|senior|sr\.?|lead|manager|staff|principal|director|head|architect|vp)\b/i;

async function readSmartRecruiters(board: string, now: number, known: Set<string>): Promise<BoardResult> {
  const base = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board)}/postings`;
  const list: any[] = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const page = (await getJson(`${base}?country=in&limit=100&offset=${offset}`)) as any;
    const content: any[] = Array.isArray(page?.content) ? page.content : [];
    list.push(...content);
    if (!content.length || offset + 100 >= Number(page?.totalFound ?? 0)) break;
  }
  const fresh = list.filter((j) => {
    const posted = toIso(j.releasedDate);
    return posted && isFreshOrHasFutureDeadline(posted, null, now);
  });
  const toFetch = fresh.filter((j) => !known.has(`${board}:${j.id}`)).slice(0, SR_DETAIL_CAP);
  const details = new Map<string, any>();
  for (let i = 0; i < toFetch.length; i += 8) {
    await Promise.all(toFetch.slice(i, i + 8).map(async (j) => {
      try { details.set(String(j.id), await getJson(`${base}/${encodeURIComponent(String(j.id))}`)); } catch { /* next crawl */ }
    }));
  }
  const jobs: NormalizedJob[] = [];
  for (const j of fresh) {
    const id = `${board}:${j.id}`;
    const isKnown = known.has(id);
    const d = details.get(String(j.id));
    if (!isKnown && !d) continue; // over the cap or detail failed - next crawl
    const title = String(j.name ?? "").trim();
    const loc = j.location ?? {};
    const sections = d?.jobAd?.sections ?? {};
    const description = d
      ? htmlToText(["jobDescription", "qualifications", "additionalInformation"]
          .map((k) => String(sections?.[k]?.text ?? "")).filter(Boolean).join("<br><br>"))
      : "";
    const level = SR_EXPERIENCE[String(j?.experienceLevel?.id ?? "")];
    jobs.push({
      external_id: id,
      title,
      location: String(loc.city || loc.fullLocation || "India").replace(/\b\w/g, (ch) => ch.toUpperCase()),
      country: "India",
      experience: SENIORITY_IN_TITLE.test(title) || !level ? guessExperience(title, description) : level,
      job_type: guessJobType(title, String(j?.typeOfEmployment?.label ?? "")),
      work_mode: loc.remote ? "Remote" : loc.hybrid ? "Hybrid" : null,
      domain: guessDomain(title, String(j?.function?.label ?? "")),
      skills: extractSkills(`${title}\n${description}`),
      description,
      posted_at: toIso(j.releasedDate) ?? new Date(now).toISOString(),
      application_deadline: null,
      source_url: String(d?.postingUrl ?? `https://jobs.smartrecruiters.com/${encodeURIComponent(board)}/${j.id}`),
      partial: isKnown,
    });
  }
  return { allIds: list.map((j) => `${board}:${j.id}`), jobs };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export const readers: Record<Provider, (board: string, now: number, known: Set<string>) => Promise<BoardResult>> = {
  greenhouse: readGreenhouse,
  lever: readLever,
  ashby: readAshby,
  smartrecruiters: readSmartRecruiters,
};

// ---------------------------------------------------------------- crawl

interface CompanySummary { company: string; status: "ok" | "failed"; found: number; added: number; closed: number; error?: string }

async function crawlCompany(db: SupabaseClient, c: CompanyRow, now: number): Promise<CompanySummary> {
  const base = { company: c.name, found: 0, added: 0, closed: 0 };
  try {
    const { data: existing, error: exErr } = await db
      .from("jobs")
      .select("external_id, status")
      .eq("company_id", c.id)
      .eq("source", c.ats_provider);
    if (exErr) throw new Error(exErr.message);
    const known = new Map((existing ?? []).map((r) => [r.external_id as string, r.status as string]));

    const { allIds, jobs } = await readers[c.ats_provider](c.ats_board, now, new Set(known.keys()));
    const valid = jobs.filter((j) => j.title && /^https:\/\//.test(j.source_url));

    // Never bring back a job the admin removed by hand.
    const rows = valid
      .filter((j) => known.get(j.external_id) !== "removed")
      .map(({ partial, description, experience, skills, ...j }) => ({
        ...j,
        ...(partial ? {} : { description, experience, skills }),
        company_id: c.id,
        source: c.ats_provider,
        status: "active",
        is_demo: false,
        last_checked_at: new Date(now).toISOString(),
      }));
    // Full rows and "keep stored text" rows are saved separately so one never blanks the other.
    for (const group of [rows.filter((r) => "description" in r), rows.filter((r) => !("description" in r))]) {
      for (let i = 0; i < group.length; i += 200) {
        const { error } = await db.from("jobs").upsert(group.slice(i, i + 200), { onConflict: "source,external_id" });
        if (error) throw new Error(error.message);
      }
    }
    const added = rows.filter((r) => !known.has(r.external_id)).length;

    // Jobs no longer on the company's board are closed.
    const onBoard = new Set(allIds);
    const gone = [...known.entries()]
      .filter(([id, st]) => (st === "active" || st === "closing-soon") && !onBoard.has(id))
      .map(([id]) => id);
    for (let i = 0; i < gone.length; i += 200) {
      const { error } = await db
        .from("jobs")
        .update({ status: "expired", last_checked_at: new Date(now).toISOString() })
        .eq("source", c.ats_provider)
        .in("external_id", gone.slice(i, i + 200));
      if (error) throw new Error(error.message);
    }

    await db.from("companies").update({
      last_crawled_at: new Date(now).toISOString(),
      last_crawl_status: "ok",
      last_crawl_count: rows.length,
    }).eq("id", c.id);
    return { ...base, status: "ok", found: rows.length, added, closed: gone.length };
  } catch (e) {
    const error = e instanceof Error ? e.message.slice(0, 200) : "unknown error";
    await db.from("companies").update({
      last_crawled_at: new Date(now).toISOString(),
      last_crawl_status: `failed: ${error}`,
    }).eq("id", c.id);
    return { ...base, status: "failed", error };
  }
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "Crawler is not configured" }, 500);

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const admin = await isAdminRequest(req);

  const { data: recent } = await db
    .from("crawl_runs")
    .select("status, started_at")
    .order("started_at", { ascending: false })
    .limit(1);
  const last = recent?.[0];
  const lastAt = last ? new Date(last.started_at as string).getTime() : 0;
  if (last?.status === "running" && Date.now() - lastAt < 5 * 60_000) {
    return json({ error: "A crawl is already running. Try again in a few minutes." }, 409);
  }
  if (!admin && Date.now() - lastAt < PUBLIC_COOLDOWN_HOURS * 3600_000) {
    return json({ skipped: true, reason: "Crawled recently" });
  }

  const { data: companies, error } = await db
    .from("companies")
    .select("id, name, ats_provider, ats_board")
    .eq("crawl_enabled", true)
    .eq("is_active", true)
    .not("ats_provider", "is", null)
    .not("ats_board", "is", null);
  if (error) return json({ error: "Could not load companies" }, 500);

  const { data: run } = await db
    .from("crawl_runs")
    .insert({ trigger: admin ? "manual" : "schedule" })
    .select("id")
    .single();

  const now = Date.now();
  const list = (companies ?? []) as CompanyRow[];
  const summary: CompanySummary[] = [];
  // 6 companies at a time keeps a crawl of ~80 companies well inside the time limit.
  for (let i = 0; i < list.length; i += 6) {
    summary.push(...(await Promise.all(list.slice(i, i + 6).map((c) => crawlCompany(db, c, now)))));
  }

  const failed = summary.filter((s) => s.status === "failed").length;
  const totals = {
    jobs_found: summary.reduce((n, s) => n + s.found, 0),
    jobs_added: summary.reduce((n, s) => n + s.added, 0),
    jobs_closed: summary.reduce((n, s) => n + s.closed, 0),
  };
  const status = failed === 0 ? "success" : failed === summary.length ? "failed" : "partial";
  if (run?.id) {
    await db.from("crawl_runs").update({ status, finished_at: new Date().toISOString(), summary, ...totals }).eq("id", run.id);
  }
  return json({ status, companies: summary.length, ...totals, summary });
});

// JobsScope crawler - Supabase Edge Function "crawl-jobs"
//
// Reads the public job boards (Greenhouse, Lever, Ashby, SmartRecruiters, Workday) of every company
// with crawling turned on, keeps only jobs in India published in the last
// 30 days (or with a future deadline), and saves them. Jobs that disappear
// from the company's board are marked expired.
//
// Who can start it:
//   * a signed-in JobsScope admin ("Crawl now" button in /admin) - any time
//   * the schedule (or anyone else) - boards: only companies not crawled in the
//     last 20 hours, and at most one run per 45 minutes, so it can't be abused
//     to hammer the boards. Daily run 06:00 IST + catch-ups 07:00 and 08:00 IST.
//
// After each run, new job pages are sent to IndexNow (Bing, Yandex and others)
// so they are picked up quickly. That step can never fail the crawl.
//
// Two separate groups, each its own call (body {"group": "workday"}):
//   * "boards"  - Greenhouse, Lever, Ashby, SmartRecruiters (fast APIs), daily
//   * "workday" - Workday career sites. Workday is slow and rate-limited, so
//     companies are read one at a time with a time budget; whatever doesn't
//     fit is picked up by the next run (scheduled every hour).

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const FRESH_DAYS = 30;
const PUBLIC_COOLDOWN_HOURS = 20;
const WORKDAY_COOLDOWN_HOURS = 0.75; // schedule runs it every hour
/** Boards: catch-up runs (07:00 / 08:00 IST) may start 45 min after the last one,
 *  and only read companies not crawled in the last PUBLIC_COOLDOWN_HOURS. */
const BOARDS_CATCHUP_HOURS = 0.75;
/** Supabase stops a function after 150 s (free plan); stay well below. */
const TIME_BUDGET_MS = 120_000;
const MAX_DESCRIPTION = 6000;
const USER_AGENT = "JobsScopeBot/1.0 (+https://jobsscope.in)";
const SITE_URL = "https://jobsscope.in";
/** Public IndexNow key; the same value is served at https://jobsscope.in/<key>.txt */
const INDEXNOW_KEY = "ba668140b4d3101bba6bc955088692eb";
const INDEXNOW_MAX_URLS = 1000;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// ---------------------------------------------------------------- types

type Provider = "greenhouse" | "lever" | "ashby" | "smartrecruiters" | "workday";
type Group = "boards" | "workday";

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
  // "Campus Recruiter" or "Early Careers Program Manager" are jobs *about* freshers, not for them.
  const aboutFreshers = /\b(recruit\w*|talent|manager|lead|senior|sr\.?|head|director|partner|coordinator)\b/.test(t);
  if (!aboutFreshers && /\b(freshers?|graduates?|new grads?|recent grads?|trainees?|apprentices?|apprenticeship|entry[- ]level|early[- ]careers?|campus|university hire)\b/.test(t)) return "Fresher";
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
  if (/\b(freshers? (can|may) apply|no (prior |previous )?experience (is )?required|open to freshers)\b/i.test(text)) return "Fresher";
  if (/\b(junior|jr\.?|associate)\b/.test(t)) return "0-1 years";
  if (/\b(engineer|developer|analyst|scientist|consultant|specialist)\s+i\b(?!i)/.test(t)) return "0-1 years";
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

interface BoardResult {
  allIds: string[];
  jobs: NormalizedJob[];
  /** false = the full list could not be read, so nothing may be closed */
  complete?: boolean;
  /** true = the site asked us to slow down; what was read is still saved */
  rateLimited?: boolean;
}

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

async function readSmartRecruiters(board: string, now: number, known: Set<string>, deadline: number): Promise<BoardResult> {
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
    if (Date.now() > deadline - 20_000) break; // the rest next run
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

// Workday: board is "tenant.wdN.Site", e.g. "nvidia.wd5.NVIDIAExternalCareerSite"
// (from https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite).
// The list gives title, location and "Posted N Days Ago"; the description
// needs one extra call per job, done only for new jobs (max WD_DETAIL_CAP per
// company per run). Workday rate-limits busy servers, so requests are made one
// at a time with a short gap, 429 "slow down" answers are retried after a
// longer pause, and if it still says no, whatever was already read is saved
// (nothing is closed) instead of failing the whole company.
const WD_PAGE = 20;
const WD_MAX_PAGES = 60; // 1,200 India jobs per company is plenty
const WD_DETAIL_CAP = 30;
const WD_GAP_MS = 700;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class RateLimitedError extends Error {
  constructor() { super("HTTP 429"); }
}

async function wdRequest(url: string, deadline: number, body?: unknown): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    if (Date.now() > deadline) throw new Error("time budget used up");
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return await res.json();
    await res.body?.cancel();
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const retryAfter = Number(res.headers.get("Retry-After"));
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 20) * 1000 : 4000 * 2 ** attempt; // 4s, 8s, 16s
      if (Date.now() + wait < deadline - 5_000) { // only wait if there is time left
        await sleep(wait);
        continue;
      }
    }
    if (res.status === 429) throw new RateLimitedError();
    throw new Error(`HTTP ${res.status}`);
  }
}

/** Finds the "India" value in Workday's location/country filters (they can be nested). */
function findIndiaFacet(facets: any[], parent?: string): { param: string; id: string } | null {
  for (const f of facets ?? []) {
    const param = String(f?.facetParameter ?? parent ?? "");
    for (const v of f?.values ?? []) {
      if (String(v?.descriptor ?? "").trim().toLowerCase() === "india" && v?.id && param) return { param, id: String(v.id) };
      if (Array.isArray(v?.values)) {
        const nested = findIndiaFacet([v], param);
        if (nested) return nested;
      }
    }
  }
  return null;
}

/** "Posted Today" -> 0, "Posted Yesterday" -> 1, "Posted 5 Days Ago" -> 5, "Posted 30+ Days Ago" -> null (too old) */
export function workdayAgeDays(postedOn: string): number | null {
  const s = postedOn.toLowerCase();
  if (s.includes("today")) return 0;
  if (s.includes("yesterday")) return 1;
  if (s.includes("+")) return null;
  const m = s.match(/(\d+)\s*day/);
  return m ? Number(m[1]) : null;
}

async function readWorkday(board: string, now: number, known: Set<string>, deadline: number): Promise<BoardResult> {
  const [tenant, wd, ...rest] = board.split(".");
  const site = rest.join(".");
  if (!tenant || !/^wd\d+$/.test(wd ?? "") || !site) throw new Error("board must look like tenant.wd5.SiteName");
  const host = `https://${tenant}.${wd}.myworkdayjobs.com`;
  const api = `${host}/wday/cxs/${tenant}/${site}`;

  const first = await wdRequest(`${api}/jobs`, deadline, { limit: WD_PAGE, offset: 0, searchText: "", appliedFacets: {} });
  const facet = findIndiaFacet(first?.facets ?? []);
  const query = facet ? { searchText: "", appliedFacets: { [facet.param]: [facet.id] } } : { searchText: "India", appliedFacets: {} };

  const list: any[] = [];
  let total = 0;
  let complete = false;
  let rateLimited = false;
  for (let page = 0; page < WD_MAX_PAGES; page++) {
    await sleep(WD_GAP_MS);
    let data: any;
    try {
      data = await wdRequest(`${api}/jobs`, deadline, { ...query, limit: WD_PAGE, offset: page * WD_PAGE });
    } catch (e) {
      // First page lost: nothing to work with. Later page lost: keep what we have, close nothing.
      if (page === 0) throw e;
      if (e instanceof RateLimitedError) rateLimited = true;
      break;
    }
    if (page === 0) total = Number(data?.total ?? 0); // Workday only sends the total on the first page
    const postings: any[] = Array.isArray(data?.jobPostings) ? data.jobPostings : [];
    list.push(...postings);
    if (!postings.length || list.length >= total) { complete = true; break; }
  }

  const idOf = (j: any) => `${tenant}:${String(j.externalPath ?? "").split("/").pop()}`;
  const india = list.filter((j) => j.externalPath && (facet || INDIA.test(String(j.locationsText ?? ""))));
  const fresh = india
    .map((j) => ({ j, age: workdayAgeDays(String(j.postedOn ?? "")) }))
    .filter((x): x is { j: any; age: number } => x.age !== null && x.age <= FRESH_DAYS);

  const toFetch = fresh.filter(({ j }) => !known.has(idOf(j))).slice(0, WD_DETAIL_CAP);
  const details = new Map<string, any>();
  for (const { j } of toFetch) {
    if (rateLimited || Date.now() > deadline - 10_000) break; // the rest next run
    await sleep(WD_GAP_MS);
    try {
      const d = await wdRequest(`${api}${j.externalPath}`, deadline);
      if (d?.jobPostingInfo) details.set(idOf(j), d.jobPostingInfo);
    } catch (e) {
      if (e instanceof RateLimitedError) rateLimited = true; // stop asking this company for now
    }
  }

  const jobs: NormalizedJob[] = [];
  for (const { j, age } of fresh) {
    const id = idOf(j);
    const isKnown = known.has(id);
    const d = details.get(id);
    if (!isKnown && !d) continue; // over the cap or detail failed - next run
    const title = String(j.title ?? "").trim();
    const location = String(d?.location ?? j.locationsText ?? "India");
    const description = d ? htmlToText(String(d.jobDescription ?? "")) : "";
    const endDate = toIso(d?.endDate);
    jobs.push({
      external_id: id,
      title,
      location: /^\d+ locations?$/i.test(location) ? "India" : location.replace(/^india\s*[-,]\s*/i, ""),
      country: "India",
      experience: guessExperience(title, description),
      job_type: guessJobType(title, String(d?.timeType ?? "")),
      work_mode: guessWorkMode(`${d?.remoteType ?? ""} ${location}`),
      domain: guessDomain(title, ""),
      skills: extractSkills(`${title}\n${description}`),
      description,
      posted_at: toIso(d?.startDate) ?? new Date(now - age * 86_400_000).toISOString(),
      application_deadline: endDate && new Date(endDate).getTime() > now ? endDate : null,
      source_url: String(d?.externalUrl ?? `${host}/${site}${j.externalPath}`),
      partial: isKnown,
    });
  }
  return { allIds: list.filter((j) => j.externalPath).map(idOf), jobs, complete, rateLimited };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export const readers: Record<Provider, (board: string, now: number, known: Set<string>, deadline: number) => Promise<BoardResult>> = {
  greenhouse: readGreenhouse,
  lever: readLever,
  ashby: readAshby,
  smartrecruiters: readSmartRecruiters,
  workday: readWorkday,
};

// ---------------------------------------------------------------- crawl

interface CompanySummary { company: string; status: "ok" | "failed"; found: number; added: number; closed: number; error?: string; slowed?: boolean }

async function crawlCompany(db: SupabaseClient, c: CompanyRow, now: number, deadline: number): Promise<CompanySummary> {
  const base = { company: c.name, found: 0, added: 0, closed: 0 };
  try {
    const { data: existing, error: exErr } = await db
      .from("jobs")
      .select("external_id, status")
      .eq("company_id", c.id)
      .eq("source", c.ats_provider);
    if (exErr) throw new Error(exErr.message);
    const known = new Map((existing ?? []).map((r) => [r.external_id as string, r.status as string]));

    const { allIds, jobs, complete, rateLimited } = await readers[c.ats_provider](c.ats_board, now, new Set(known.keys()), deadline);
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

    // Jobs no longer on the company's board are closed (only if we read the whole board).
    const onBoard = new Set(allIds);
    const gone = complete === false ? [] : [...known.entries()]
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
      last_crawl_status: rateLimited ? "ok (partial: site asked to slow down)" : "ok",
      last_crawl_count: rows.length,
    }).eq("id", c.id);
    return { ...base, status: "ok", found: rows.length, added, closed: gone.length, ...(rateLimited ? { slowed: true } : {}) };
  } catch (e) {
    const error = e instanceof Error ? e.message.slice(0, 200) : "unknown error";
    await db.from("companies").update({
      last_crawled_at: new Date(now).toISOString(),
      last_crawl_status: `failed: ${error}`,
    }).eq("id", c.id);
    return { ...base, status: "failed", error };
  }
}

// ---------------------------------------------------------------- IndexNow

/** Same rule as jobSlug() in src/lib/job-seo.ts, so the URL matches the page's canonical link. */
function jobPath(id: string, title: string, companyName: string): string {
  const words = `${title} ${companyName}`
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return `/jobs/${words ? `${words}--${id}` : id}`;
}

/**
 * Tells Bing, Yandex and other IndexNow search engines about job pages added in this run.
 * Runs after the crawl is saved, never throws, and gives up after 10 seconds,
 * so it can't slow the website or break a crawl.
 */
async function pingIndexNow(
  db: SupabaseClient,
  since: string,
  companyNames: Map<string, string>,
): Promise<{ sent: number; status: number | string }> {
  try {
    const { data, error } = await db
      .from("jobs")
      .select("id, title, company_id")
      .gte("created_at", since)
      .in("status", ["active", "closing-soon"])
      .eq("is_demo", false)
      .order("created_at", { ascending: false })
      .limit(INDEXNOW_MAX_URLS);
    if (error) return { sent: 0, status: `query failed: ${error.message.slice(0, 100)}` };
    const rows = data ?? [];
    if (rows.length === 0) return { sent: 0, status: "nothing new" };

    const urls = rows.map((r) => SITE_URL + jobPath(r.id as string, r.title as string, companyNames.get(r.company_id as string) ?? ""));
    const companyPages = [...new Set(rows.map((r) => `${SITE_URL}/companies/${r.company_id}`))];
    const urlList = [...new Set([`${SITE_URL}/`, `${SITE_URL}/jobs`, ...companyPages, ...urls])].slice(0, INDEXNOW_MAX_URLS);

    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: "jobsscope.in",
        key: INDEXNOW_KEY,
        keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return { sent: urlList.length, status: res.status };
  } catch (e) {
    return { sent: 0, status: e instanceof Error ? e.message.slice(0, 100) : "failed" };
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
  let body: { group?: string } = {};
  try { body = await req.json(); } catch { /* no body */ }
  const group: Group = body.group === "workday" ? "workday" : "boards";
  const cooldownHours = group === "workday" ? WORKDAY_COOLDOWN_HOURS : BOARDS_CATCHUP_HOURS;

  const { data: recent } = await db
    .from("crawl_runs")
    .select("status, started_at")
    .eq("crawl_group", group)
    .order("started_at", { ascending: false })
    .limit(1);
  const last = recent?.[0];
  const lastAt = last ? new Date(last.started_at as string).getTime() : 0;
  if (last?.status === "running" && Date.now() - lastAt < 5 * 60_000) {
    return json({ error: "A crawl is already running. Try again in a few minutes." }, 409);
  }
  if (!admin && Date.now() - lastAt < cooldownHours * 3600_000) {
    return json({ skipped: true, reason: "Crawled recently" });
  }

  let companyQuery = db
    .from("companies")
    .select("id, name, ats_provider, ats_board, last_crawled_at")
    .eq("crawl_enabled", true)
    .eq("is_active", true)
    .not("ats_provider", "is", null)
    .not("ats_board", "is", null)
    .order("last_crawled_at", { ascending: true, nullsFirst: true }); // longest-waiting first
  companyQuery = group === "workday" ? companyQuery.eq("ats_provider", "workday") : companyQuery.neq("ats_provider", "workday");
  const { data: companies, error } = await companyQuery;
  if (error) return json({ error: "Could not load companies" }, 500);

  // Scheduled board runs only read companies that are due (not crawled in the last
  // 20 hours), so the 07:00 / 08:00 catch-ups finish whatever the 06:00 run couldn't.
  const dueBefore = Date.now() - PUBLIC_COOLDOWN_HOURS * 3600_000;
  const list = ((companies ?? []) as (CompanyRow & { last_crawled_at?: string | null })[]).filter(
    (c) => admin || group === "workday" || !c.last_crawled_at || new Date(c.last_crawled_at).getTime() < dueBefore,
  );
  if (!list.length) return json({ skipped: true, reason: "All companies crawled recently" });

  const { data: run } = await db
    .from("crawl_runs")
    .insert({ trigger: admin ? "manual" : "schedule", crawl_group: group })
    .select("id")
    .single();

  const now = Date.now();
  const summary: CompanySummary[] = [];
  const deadline = Date.now() + TIME_BUDGET_MS;
  if (group === "workday") {
    // One company at a time; stop starting new ones when the time budget is nearly used.
    for (const c of list) {
      if (Date.now() > deadline - 15_000) break;
      const result = await crawlCompany(db, c, now, deadline);
      summary.push(result);
      // Workday limits per server; after a "slow down", give it a breather before the next company.
      if (result.error === "HTTP 429" || result.slowed) await sleep(8_000);
    }
  } else {
    // 6 companies at a time. Stop starting new ones near the time limit; the longest-waiting
    // companies come first, so the next run (catch-up schedule or "Crawl now") continues from there.
    for (let i = 0; i < list.length; i += 6) {
      if (Date.now() > deadline - 25_000) break;
      summary.push(...(await Promise.all(list.slice(i, i + 6).map((c) => crawlCompany(db, c, now, deadline)))));
    }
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
  // Only after everything is saved: tell search engines about the new job pages.
  const indexnow = totals.jobs_added > 0
    ? await pingIndexNow(db, new Date(now - 60_000).toISOString(), new Map(list.map((c) => [c.id, c.name])))
    : { sent: 0, status: "nothing new" };
  return json({ status, group, companies: summary.length, waiting: list.length - summary.length, ...totals, indexnow, summary });
});

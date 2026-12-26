/**
 * Matches a resume to live JobsScope jobs. Runs entirely in the browser on the
 * light job list (title, skills, domain, experience, location), so there is no
 * extra server work and the resume never leaves the device.
 */
import type { ExperienceLevel, Job } from "@/types";
import { CITY_PAGES, findLandingPage, type LandingPage } from "@/lib/landing-pages";
import { ROLE_PRESETS, hasTerm, normalise, type RolePreset } from "@/lib/resume-check";

export type LevelKey = "fresher" | "1-3" | "3-5" | "5-plus";

export const LEVELS: { key: LevelKey; label: string }[] = [
  { key: "fresher", label: "Fresher / intern" },
  { key: "1-3", label: "1–3 yrs" },
  { key: "3-5", label: "3–5 yrs" },
  { key: "5-plus", label: "5+ yrs" },
];

/** How well a job's experience level suits the candidate (0 = hide it). */
const FIT: Record<LevelKey, Partial<Record<ExperienceLevel, number>>> = {
  fresher: { Fresher: 1, "0-1 years": 1, Internship: 1, "1-3 years": 0.45 },
  "1-3": { "1-3 years": 1, "0-1 years": 0.75, Fresher: 0.55, "3-5 years": 0.5 },
  "3-5": { "3-5 years": 1, "1-3 years": 0.65, "5-8 years": 0.6, "8+ years": 0.2 },
  "5-plus": { "5-8 years": 1, "8+ years": 1, "3-5 years": 0.6 },
};

/** Title words that say nothing about the actual work. */
const GENERIC = new Set(
  `senior sr junior jr lead staff principal head associate assistant intern internship trainee graduate
   fresher entry level i ii iii iv engineer engineering developer analyst manager specialist executive
   officer consultant representative coordinator member team the and of for in with to - & remote india
   hybrid onsite full time part contract new grad based`.split(/\s+/),
);

export interface ResumeProfile {
  /** Skills found in the resume, as written in our skill list. */
  skills: string[];
  /** Best-fitting role families, strongest first. */
  roles: RolePreset[];
  level: LevelKey;
  /** Years of experience the resume states, if any. */
  years: number | null;
  /** City slug found in the resume, if any. */
  city: string | null;
}

export interface JobMatch {
  job: Job;
  /** 0–100 */
  score: number;
  tier: "strong" | "good" | "possible";
  matchedSkills: string[];
  reasons: string[];
}

function detectYears(raw: string): number | null {
  let best: number | null = null;
  const re =
    /(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?(?:\s+\w+){0,3}?\s+(?:experience|exp)/gi;
  for (const m of raw.matchAll(re)) {
    const n = Number(m[1]);
    if (n > 0 && n < 40) best = Math.max(best ?? 0, n);
  }
  return best;
}

export function levelFromYears(years: number | null): LevelKey {
  if (years === null || years < 1) return "fresher";
  if (years < 3) return "1-3";
  if (years < 5) return "3-5";
  return "5-plus";
}

/** Builds the skill list we look for: our role keywords plus every skill tag on live jobs. */
function skillVocabulary(jobs: Job[]): string[] {
  const set = new Set<string>(ROLE_PRESETS.flatMap((r) => r.keywords));
  for (const j of jobs) for (const s of j.skills) set.add(s.toLowerCase());
  return [...set].filter((s) => s.length > 1);
}

export function profileFromResume(raw: string, jobs: Job[]): ResumeProfile {
  const text = ` ${normalise(raw)} `;
  const skills = skillVocabulary(jobs).filter((s) => hasTerm(text, s));
  const roles = ROLE_PRESETS.map((r) => ({
    r,
    hits: r.keywords.filter((k) => hasTerm(text, k)).length / Math.sqrt(r.keywords.length),
  }))
    .filter((x) => x.hits >= 0.6)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 2)
    .map((x) => x.r);
  const years = detectYears(raw);
  const lower = raw.toLowerCase();
  const city =
    CITY_PAGES.find(
      (c) => c.slug !== "remote" && c.match({ location: lower, workMode: null } as Job),
    )?.slug ?? null;
  return { skills, roles, level: levelFromYears(years), years, city };
}

const roleSlug = (r: RolePreset) => r.jobsPath.split("/").pop() ?? "";

export function matchJobs(
  raw: string,
  profile: ResumeProfile,
  jobs: Job[],
  opts: { level: LevelKey; city: string | null },
): JobMatch[] {
  const text = ` ${normalise(raw)} `;
  const skillSet = new Set(profile.skills);
  const rolePages = profile.roles
    .map((r) => findLandingPage("role", roleSlug(r)))
    .filter((p): p is LandingPage => Boolean(p));
  const cityPage = opts.city ? CITY_PAGES.find((c) => c.slug === opts.city) : undefined;
  const remotePage = CITY_PAGES.find((c) => c.slug === "remote");
  const fits = FIT[opts.level];
  const titleCache = new Map<string, boolean>();
  const inResume = (w: string) => {
    let v = titleCache.get(w);
    if (v === undefined) titleCache.set(w, (v = hasTerm(text, w)));
    return v;
  };

  const out: JobMatch[] = [];
  for (const job of jobs) {
    const fit = fits[job.experience] ?? (job.jobType === "Internship" ? (fits.Internship ?? 0) : 0);
    if (!fit) continue;
    if (cityPage && !cityPage.match(job) && !remotePage?.match(job)) continue;

    const family = rolePages[0]?.match(job) ? 1 : rolePages[1]?.match(job) ? 0.7 : 0;
    const matchedSkills = job.skills.filter((s) => skillSet.has(s.toLowerCase()));
    const skillRatio = job.skills.length ? matchedSkills.length / job.skills.length : 0;
    const words = [
      ...new Set(
        normalise(job.title)
          .split(" ")
          .map((w) => w.replace(/^[.\-/]+|[.\-/,]+$/g, ""))
          .filter((w) => w.length > 2 && !GENERIC.has(w) && !/^\d+$/.test(w)),
      ),
    ];
    const titleHits = words.filter(inResume);
    const titleRatio = words.length ? titleHits.length / words.length : 0;

    if (!family && !matchedSkills.length && !titleHits.length) continue;
    const relevance = job.skills.length
      ? 0.4 * family + 0.35 * skillRatio + 0.25 * titleRatio
      : 0.55 * family + 0.45 * titleRatio;
    let score = relevance * (0.6 + 0.4 * fit);
    if (cityPage?.match(job)) score *= 1.05;
    if (score < 0.22) continue;
    const pct = Math.min(99, Math.round(score * 100));

    const reasons: string[] = [];
    if (family && rolePages[family === 1 ? 0 : 1])
      reasons.push(rolePages[family === 1 ? 0 : 1]!.label);
    if (fit === 1) reasons.push(opts.level === "fresher" ? "Fresher friendly" : "Right experience");
    if (cityPage?.match(job)) reasons.push(cityPage.label);
    else if (remotePage?.match(job)) reasons.push("Remote");

    out.push({
      job,
      score: pct,
      tier: pct >= 60 ? "strong" : pct >= 40 ? "good" : "possible",
      matchedSkills: matchedSkills.length ? matchedSkills : titleHits.slice(0, 3),
      reasons,
    });
  }
  return out.sort(
    (a, b) => b.score - a.score || +new Date(b.job.postedDate) - +new Date(a.job.postedDate),
  );
}

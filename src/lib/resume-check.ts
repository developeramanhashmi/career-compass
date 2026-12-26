/**
 * Free resume checker. Everything runs in the visitor's browser: the resume
 * text is never sent to JobsScope or anyone else.
 */

export interface RolePreset {
  value: string;
  label: string;
  keywords: string[];
  /** Jobs page that matches the role, used for the "find jobs" button. */
  jobsPath: string;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    value: "software",
    label: "Software engineer / developer",
    jobsPath: "/jobs/role/software-engineer",
    keywords: [
      "java",
      "python",
      "javascript",
      "typescript",
      "react",
      "node.js",
      "sql",
      "git",
      "data structures",
      "algorithms",
      "rest api",
      "html",
      "css",
      "aws",
      "docker",
      "testing",
      "agile",
      "debugging",
      "oop",
      "linux",
    ],
  },
  {
    value: "data-analyst",
    label: "Data analyst",
    jobsPath: "/jobs/role/data-analyst",
    keywords: [
      "sql",
      "excel",
      "python",
      "power bi",
      "tableau",
      "statistics",
      "data visualization",
      "dashboard",
      "pandas",
      "data cleaning",
      "reporting",
      "kpi",
      "pivot tables",
      "a/b testing",
      "communication",
      "stakeholders",
    ],
  },
  {
    value: "data-science",
    label: "Data science / ML / AI",
    jobsPath: "/jobs/role/data-science",
    keywords: [
      "python",
      "machine learning",
      "deep learning",
      "pandas",
      "numpy",
      "scikit-learn",
      "tensorflow",
      "pytorch",
      "sql",
      "statistics",
      "nlp",
      "model",
      "feature engineering",
      "data visualization",
      "llm",
      "regression",
      "classification",
    ],
  },
  {
    value: "marketing",
    label: "Marketing / digital marketing",
    jobsPath: "/jobs/role/marketing",
    keywords: [
      "seo",
      "social media",
      "content",
      "google analytics",
      "campaigns",
      "email marketing",
      "copywriting",
      "branding",
      "google ads",
      "meta ads",
      "market research",
      "crm",
      "communication",
      "excel",
      "canva",
      "performance marketing",
    ],
  },
  {
    value: "sales",
    label: "Sales / business development",
    jobsPath: "/jobs/role/sales",
    keywords: [
      "sales",
      "lead generation",
      "crm",
      "negotiation",
      "client",
      "targets",
      "revenue",
      "communication",
      "cold calling",
      "pipeline",
      "b2b",
      "presentation",
      "excel",
      "relationship management",
      "salesforce",
    ],
  },
  {
    value: "finance",
    label: "Finance / accounts",
    jobsPath: "/jobs/role/finance",
    keywords: [
      "excel",
      "accounting",
      "financial analysis",
      "tally",
      "gst",
      "reconciliation",
      "budgeting",
      "forecasting",
      "financial modelling",
      "audit",
      "taxation",
      "reporting",
      "sap",
      "accounts payable",
      "accounts receivable",
    ],
  },
  {
    value: "hr",
    label: "HR / recruitment",
    jobsPath: "/jobs/role/hr",
    keywords: [
      "recruitment",
      "sourcing",
      "screening",
      "onboarding",
      "employee engagement",
      "hr operations",
      "payroll",
      "communication",
      "excel",
      "interviewing",
      "hrms",
      "talent acquisition",
      "policies",
      "stakeholders",
    ],
  },
  {
    value: "design",
    label: "UI / UX design",
    jobsPath: "/jobs/role/design",
    keywords: [
      "figma",
      "user research",
      "wireframes",
      "prototyping",
      "ui design",
      "ux design",
      "design systems",
      "usability testing",
      "adobe xd",
      "typography",
      "accessibility",
      "portfolio",
      "user flows",
      "interaction design",
    ],
  },
];

/** Words that carry no meaning when reading a job description. */
const STOP = new Set(
  `a about above across after again all also am an and any are as at be because been being below between both but by can could did do does doing down during each etc few for from further had has have having he her here hers him his how i if in into is it its itself just like may me more most must my no nor not now of off on once only or other our ours out over own per please same she should so some such than that the their them then there these they this those through to too under until up us very via was we were what when where which while who whom why will with within without would you your yours
  able ability across candidate candidates company role roles job jobs work working team teams strong good great excellent knowledge experience experienced years year required requirements preferred plus looking join opportunity responsibilities responsible including include includes using use used new well across ensure across within skills skill understanding related relevant day based help across apply position office location india time full part across one two three`
    .split(/\s+/)
    .filter(Boolean),
);

export const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .replace(/\s+/g, " ");

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function hasTerm(text: string, term: string) {
  const t = normalise(term).trim();
  if (!t) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRe(t)}($|[^a-z0-9])`).test(text);
}

/** Picks the main skills and repeated phrases from a job description. */
export function keywordsFromJobDescription(jd: string, max = 20): string[] {
  const text = ` ${normalise(jd)} `;
  // 1. Known skills from our role lists that the description mentions.
  const known = [...new Set(ROLE_PRESETS.flatMap((r) => r.keywords))].filter((k) =>
    hasTerm(text, k),
  );
  const out: string[] = [...known].sort((a, b) => b.length - a.length);
  const covered = (k: string) =>
    out.some(
      (o) =>
        o === k || o.split(" ").includes(k) || k.split(" ").some((w) => o.split(" ").includes(w)),
    );

  // 2. Other phrases and words the description repeats.
  const words = normalise(jd)
    .split(" ")
    .map((w) => w.replace(/^[.\-/]+|[.\-/]+$/g, ""))
    .filter(Boolean);
  const ok = (x: string) => x.length > 1 && !STOP.has(x) && !/^\d+$/.test(x);
  const phrases = new Map<string, number>();
  const singles = new Map<string, number>();
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const n = words[i + 1];
    if (ok(w) && w.length > 2) singles.set(w, (singles.get(w) ?? 0) + 1);
    if (n && ok(w) && ok(n)) phrases.set(`${w} ${n}`, (phrases.get(`${w} ${n}`) ?? 0) + 1);
  }
  const rank = (m: Map<string, number>, min: number) =>
    [...m.entries()]
      .filter(([, c]) => c >= min)
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k);
  for (const k of [...rank(phrases, 2), ...rank(singles, 3)]) {
    if (out.length >= max) break;
    if (!covered(k)) out.push(k);
  }
  return out.slice(0, max);
}

const ACTION_VERBS = [
  "built",
  "developed",
  "designed",
  "led",
  "created",
  "improved",
  "increased",
  "reduced",
  "managed",
  "launched",
  "implemented",
  "analysed",
  "analyzed",
  "automated",
  "delivered",
  "optimised",
  "optimized",
  "organised",
  "organized",
  "achieved",
  "won",
  "trained",
  "coordinated",
  "deployed",
  "migrated",
  "handled",
  "conducted",
  "presented",
];

const SECTIONS: { key: string; label: string; re: RegExp; tip: string }[] = [
  {
    key: "education",
    label: "Education",
    re: /\b(education|b\.?\s?tech|b\.?\s?e\b|bca|mca|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|mba|bba|degree|university|college|cgpa|gpa)\b/i,
    tip: "Add an Education section with your degree, college, year and CGPA.",
  },
  {
    key: "skills",
    label: "Skills",
    re: /\b(skills|technical skills|tools|technologies|tech stack)\b/i,
    tip: "Add a clear Skills section. ATS software looks for a heading like “Skills”.",
  },
  {
    key: "experience",
    label: "Experience or projects",
    re: /\b(experience|internship|projects?|work history|employment)\b/i,
    tip: "Add Projects or Internship/Experience. Freshers can list college or personal projects.",
  },
  {
    key: "contact",
    label: "Email and phone",
    re: /@[a-z0-9-]+\.[a-z]{2,}/i,
    tip: "Put your email and phone number at the top.",
  },
];

export interface CheckResult {
  score: number;
  matched: string[];
  missing: string[];
  sections: { label: string; ok: boolean; tip: string }[];
  words: number;
  numbers: number;
  verbs: number;
  hasPhone: boolean;
  hasLinkedIn: boolean;
  hasGithubOrPortfolio: boolean;
  tips: string[];
  parts: { label: string; got: number; max: number }[];
}

export function checkResume(resumeRaw: string, keywords: string[]): CheckResult {
  const text = ` ${normalise(resumeRaw)} `;
  const unique = [...new Set(keywords.map((k) => k.trim().toLowerCase()).filter(Boolean))];
  const matched = unique.filter((k) => hasTerm(text, k));
  const missing = unique.filter((k) => !matched.includes(k));

  const sections = SECTIONS.map((s) => ({
    label: s.label,
    ok: s.re.test(resumeRaw),
    tip: s.tip,
  }));
  const hasPhone = /(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/.test(resumeRaw);
  const hasLinkedIn = /linkedin\.com\//i.test(resumeRaw);
  const hasGithubOrPortfolio =
    /(github\.com\/|behance\.net\/|dribbble\.com\/|portfolio|https?:\/\/)/i.test(resumeRaw);

  const words = resumeRaw.trim() ? resumeRaw.trim().split(/\s+/).length : 0;
  const numbers = (
    resumeRaw.match(/\b\d+(\.\d+)?\s?(%|\+|x|k|lakh|lpa|users|students|hours)?/gi) ?? []
  ).filter((n) => !/^(19|20)\d{2}$/.test(n.trim())).length;
  const verbs = ACTION_VERBS.filter((v) => hasTerm(text, v)).length;

  // Score out of 100.
  const kw = unique.length ? Math.round((matched.length / unique.length) * 45) : 0;
  const sec = sections.filter((s) => s.ok).length * 5 + (hasPhone ? 3 : 0) + (hasLinkedIn ? 2 : 0);
  const impact = Math.min(8, numbers * 2) + Math.min(7, verbs);
  const len =
    words >= 250 && words <= 900 ? 10 : words >= 150 && words <= 1200 ? 6 : words > 50 ? 2 : 0;
  const extra = hasGithubOrPortfolio ? 5 : 0;
  const score = Math.min(100, kw + sec + impact + len + extra);

  const tips: string[] = [];
  if (missing.length)
    tips.push(
      `Add the missing keywords you genuinely know (${missing.slice(0, 5).join(", ")}${missing.length > 5 ? "…" : ""}) to your Skills or Projects. Never add skills you don't have.`,
    );
  for (const s of sections) if (!s.ok) tips.push(s.tip);
  if (!hasPhone) tips.push("Add a phone number. Recruiters in India often call first.");
  if (!hasLinkedIn) tips.push("Add your LinkedIn profile link.");
  if (!hasGithubOrPortfolio)
    tips.push("Add a GitHub, portfolio or project link so recruiters can see your work.");
  if (numbers < 3)
    tips.push(
      "Show results with numbers, e.g. “cut page load time by 40%” or “taught 30 students”.",
    );
  if (verbs < 4)
    tips.push("Start bullet points with action words like Built, Led, Improved, Automated.");
  if (words < 250) tips.push("Your resume looks short. Aim for 300–700 words on one page.");
  if (words > 1000) tips.push("Your resume looks long. Freshers should keep it to one page.");

  return {
    score,
    matched,
    missing,
    sections,
    words,
    numbers,
    verbs,
    hasPhone,
    hasLinkedIn,
    hasGithubOrPortfolio,
    tips,
    parts: [
      { label: "Keyword match", got: kw, max: 45 },
      { label: "Sections & contact", got: sec, max: 25 },
      { label: "Impact (numbers, action words)", got: impact, max: 15 },
      { label: "Length", got: len, max: 10 },
      { label: "Links to your work", got: extra, max: 5 },
    ],
  };
}

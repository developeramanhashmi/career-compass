import type { Job } from "@/types";

/**
 * SEO landing pages: "Jobs in Bengaluru", "Python jobs", "Fresher jobs"…
 * Each page is a fixed address Google can rank, filled with live jobs.
 *   /jobs/in/<city>   - cities (and Remote)
 *   /jobs/role/<role> - skills, job areas and experience levels
 *   /jobs/in/<city>/<role> - both at once ("Python jobs in Pune"); only pages
 *     with at least MIN_COMBO_JOBS open jobs are listed for search engines.
 */

export type LandingKind = "city" | "role" | "combo";

/** A city + role page needs this many open jobs before search engines may index it. */
export const MIN_COMBO_JOBS = 5;

export interface LandingPage {
  kind: LandingKind;
  slug: string;
  /** Short name used in links, e.g. "Bengaluru", "Python" */
  label: string;
  /** Main heading, e.g. "Jobs in Bengaluru" */
  heading: string;
  /** One-line intro under the heading */
  intro: string;
  /** Other name people search for, e.g. "Bangalore" for Bengaluru (cities only). */
  aka?: string;
  /** Where "see all + filters" goes on the search page */
  search: { q: string; loc: string; exp?: string };
  match: (job: Job) => boolean;
}

const text = (job: Job) => `${job.location} ${job.workMode ?? ""}`.toLowerCase();
const hasSkill = (job: Job, skill: string) => job.skills.some((s) => s.toLowerCase() === skill);
const titleHas = (job: Job, re: RegExp) => re.test(job.title);

const city = (slug: string, label: string, re: RegExp, alsoKnownAs = ""): LandingPage => ({
  kind: "city",
  slug,
  label,
  ...(alsoKnownAs && !alsoKnownAs.includes(",") ? { aka: alsoKnownAs } : {}),
  heading: `Jobs in ${label}`,
  intro: `Fresh openings in ${label}${alsoKnownAs ? ` (${alsoKnownAs})` : ""}, posted directly by the companies. Apply on the employer's own page.`,
  search: { q: "", loc: label === "Delhi NCR" ? "Delhi" : label },
  match: (job) => re.test(text(job)),
});

const role = (
  slug: string,
  label: string,
  heading: string,
  intro: string,
  q: string,
  match: (job: Job) => boolean,
  exp?: string,
): LandingPage => ({
  kind: "role",
  slug,
  label,
  heading,
  intro,
  search: exp ? { q, loc: "", exp } : { q, loc: "" },
  match,
});

export const LANDING_PAGES: LandingPage[] = [
  city("bengaluru", "Bengaluru", /bengaluru|bangalore/, "Bangalore"),
  city("hyderabad", "Hyderabad", /hyderabad/),
  city("pune", "Pune", /pune/),
  city("mumbai", "Mumbai", /mumbai|navi mumbai|thane/),
  city(
    "delhi-ncr",
    "Delhi NCR",
    /delhi|gurgaon|gurugram|noida|\bncr\b|faridabad|ghaziabad/,
    "Delhi, Gurugram, Noida",
  ),
  city("chennai", "Chennai", /chennai/),
  city("kolkata", "Kolkata", /kolkata/),
  city("ahmedabad", "Ahmedabad", /ahmedabad|gandhinagar/),
  // Separate pages for places students search by name (they also stay in Delhi NCR).
  city("gurugram", "Gurugram", /gurgaon|gurugram/, "Gurgaon"),
  city("noida", "Noida", /noida/),
  city("coimbatore", "Coimbatore", /coimbatore/),
  city("jaipur", "Jaipur", /jaipur/),
  city("lucknow", "Lucknow", /lucknow/),
  city("vadodara", "Vadodara", /vadodara|baroda/, "Baroda"),
  city("mysuru", "Mysuru", /mysuru|mysore/, "Mysore"),
  {
    kind: "city",
    slug: "remote",
    label: "Remote",
    heading: "Remote & work from home jobs in India",
    intro:
      "Work-from-home (WFH) and remote roles open to people in India, posted directly by the companies.",
    search: { q: "", loc: "Remote" },
    match: (job) => job.workMode === "Remote" || /remote/.test(job.location.toLowerCase()),
  },

  role(
    "fresher",
    "Freshers",
    "Jobs for freshers",
    "Entry-level roles for fresh graduates and people with up to 1 year of experience.",
    "",
    (j) => j.experience === "Fresher" || j.experience === "0-1 years",
    "fresher",
  ),
  role(
    "internship",
    "Internships",
    "Internships",
    "Internships at real companies — apply directly on the company's careers page.",
    "",
    (j) => j.experience === "Internship" || j.jobType === "Internship",
    "internship",
  ),
  role(
    "software-engineer",
    "Software Engineer",
    "Software engineer jobs",
    "Software developer and engineer roles — backend, frontend, full stack and mobile.",
    "Engineer",
    (j) => j.domain === "Software Development" || j.domain === "Web Development",
  ),
  role(
    "data-science",
    "Data Science & AI",
    "Data science, ML & AI jobs",
    "Data scientist, machine learning and AI roles at product and tech companies.",
    "Data",
    (j) => j.domain === "Data Science",
  ),
  role(
    "data-analyst",
    "Data Analyst",
    "Data analyst jobs",
    "Data analyst, business analyst and BI roles.",
    "Analyst",
    (j) => j.domain === "Data Analytics",
  ),
  role(
    "ai-ml",
    "AI & ML Engineer",
    "AI & machine learning engineer jobs",
    "AI, machine learning, GenAI and LLM engineering roles.",
    "AI",
    (j) =>
      titleHas(
        j,
        /\b(ai|ml|genai|llm|machine learning|deep learning|artificial intelligence|computer vision|nlp)\b/i,
      ),
  ),
  role(
    "data-engineer",
    "Data Engineer",
    "Data engineer jobs",
    "Data engineering roles — pipelines, Spark, SQL, Kafka and cloud data platforms.",
    "Data Engineer",
    (j) => titleHas(j, /\bdata engineer/i),
  ),
  role(
    "business-analyst",
    "Business Analyst",
    "Business analyst jobs",
    "Business analyst, process and requirements roles.",
    "Business Analyst",
    (j) => titleHas(j, /business analyst/i),
  ),
  role(
    "full-stack",
    "Full Stack Developer",
    "Full stack developer jobs",
    "Full stack roles working across frontend and backend.",
    "Full Stack",
    (j) => titleHas(j, /full[\s-]?stack/i),
  ),
  role(
    "mobile-developer",
    "Android & iOS",
    "Android & iOS developer jobs",
    "Mobile app roles — Android, iOS, Flutter and React Native.",
    "Mobile",
    (j) =>
      titleHas(j, /\b(android|ios|mobile|flutter|react native)\b/i) ||
      hasSkill(j, "android") ||
      hasSkill(j, "ios") ||
      hasSkill(j, "flutter"),
  ),
  role(
    "qa-testing",
    "QA & Testing",
    "QA & software testing jobs",
    "QA, test automation, SDET and quality engineering roles.",
    "QA",
    (j) => titleHas(j, /\b(qa|quality assurance|quality engineer|test|testing|tester|sdet)\b/i),
  ),
  role(
    "electronics-electrical",
    "Electronics & Electrical",
    "Electronics & electrical engineer jobs",
    "Electrical, electronics, embedded, VLSI and hardware roles for ECE and EEE graduates.",
    "Electrical",
    (j) => titleHas(j, /\b(electrical|electronics?|embedded|vlsi|hardware|firmware|asic|fpga)\b/i),
  ),
  role(
    "mechanical",
    "Mechanical",
    "Mechanical engineer jobs",
    "Mechanical, manufacturing, design and production engineering roles.",
    "Mechanical",
    (j) => titleHas(j, /\b(mechanical|manufacturing|production engineer|cad)\b/i),
  ),
  role(
    "consultant",
    "Consultant",
    "Consultant jobs",
    "Consulting roles — implementation, technical, functional (SAP, Salesforce) and business consultants.",
    "Consultant",
    (j) => titleHas(j, /consultant/i),
  ),
  role(
    "graduate-trainee",
    "Graduate Trainee",
    "Graduate trainee & apprentice jobs",
    "Trainee, graduate engineer trainee (GET) and apprentice programmes for new graduates.",
    "Trainee",
    (j) => titleHas(j, /\b(trainee|apprentice|graduate engineer|graduate program|campus)\b/i),
  ),
  role(
    "python",
    "Python",
    "Python jobs",
    "Roles that ask for Python — engineering, data and automation.",
    "Python",
    (j) => hasSkill(j, "python"),
  ),
  role(
    "java",
    "Java",
    "Java developer jobs",
    "Roles that ask for Java — backend, Android and enterprise engineering.",
    "Java",
    (j) => hasSkill(j, "java"),
  ),
  role(
    "react",
    "React & Frontend",
    "React & frontend jobs",
    "Frontend roles with React, JavaScript and TypeScript.",
    "React",
    (j) =>
      hasSkill(j, "react") ||
      hasSkill(j, "javascript") ||
      hasSkill(j, "typescript") ||
      j.domain === "Web Development",
  ),
  role(
    "devops-cloud",
    "DevOps & Cloud",
    "DevOps & cloud jobs",
    "DevOps, SRE, platform and cloud engineering roles (AWS, Azure, GCP, Kubernetes).",
    "DevOps",
    (j) => j.domain === "DevOps" || j.domain === "Cloud",
  ),
  role(
    "cybersecurity",
    "Cybersecurity",
    "Cybersecurity jobs",
    "Security engineering, threat research and risk roles.",
    "Security",
    (j) => j.domain === "Cybersecurity",
  ),
  role(
    "product-manager",
    "Product Manager",
    "Product manager jobs",
    "Product and program management roles.",
    "Product",
    (j) => j.domain === "Product",
  ),
  role(
    "design",
    "UI/UX Design",
    "UI/UX designer jobs",
    "Product design, UX research and visual design roles.",
    "Design",
    (j) => j.domain === "UI/UX",
  ),
  role(
    "marketing",
    "Marketing",
    "Marketing jobs",
    "Marketing, growth, content and brand roles.",
    "Marketing",
    (j) => j.domain === "Marketing",
  ),
  role(
    "sales",
    "Sales",
    "Sales jobs",
    "Sales, account management and business development roles.",
    "Sales",
    (j) => j.domain === "Sales",
  ),
  role(
    "finance",
    "Finance",
    "Finance & accounting jobs",
    "Finance, accounting, tax and audit roles.",
    "Finance",
    (j) => j.domain === "Finance",
  ),
  role(
    "hr",
    "HR & Recruiting",
    "HR & recruiting jobs",
    "Human resources, people and talent acquisition roles.",
    "HR",
    (j) => j.domain === "HR" || titleHas(j, /\brecruit/i),
  ),
  role(
    "customer-support",
    "Customer Support",
    "Customer support jobs",
    "Customer support, success and experience roles.",
    "Support",
    (j) => j.domain === "Customer Support",
  ),
  role(
    "operations",
    "Operations",
    "Operations jobs",
    "Operations, supply chain, legal and compliance roles.",
    "Operations",
    (j) => j.domain === "Operations",
  ),
];

export const CITY_PAGES = LANDING_PAGES.filter((p) => p.kind === "city");
export const ROLE_PAGES = LANDING_PAGES.filter((p) => p.kind === "role");

const lowerFirst = (s: string) =>
  /^(Python|Java|React|DevOps|UI\/UX|HR|QA|AI|Android)\b/.test(s)
    ? s
    : s.charAt(0).toLowerCase() + s.slice(1);

/** City + role pages, e.g. slug "pune/python" → "Python jobs in Pune". */
export const COMBO_PAGES: (LandingPage & { city: LandingPage; role: LandingPage })[] =
  CITY_PAGES.flatMap((c) =>
    ROLE_PAGES.map((r) => ({
      kind: "combo" as const,
      slug: `${c.slug}/${r.slug}`,
      label: c.slug === "remote" ? `Remote ${lowerFirst(r.heading)}` : `${r.heading} in ${c.label}`,
      heading:
        c.slug === "remote" ? `Remote ${lowerFirst(r.heading)}` : `${r.heading} in ${c.label}`,
      intro: `${r.intro.replace(/\.$/, "")}${c.slug === "remote" ? ", working remotely" : ` in ${c.label}${c.aka ? ` (${c.aka})` : ""}`}. Posted directly by the companies; apply on the employer's own page.`,
      search: r.search.exp
        ? { q: r.search.q, loc: c.search.loc, exp: r.search.exp }
        : { q: r.search.q, loc: c.search.loc },
      match: (job: Job) => c.match(job) && r.match(job),
      city: c,
      role: r,
    })),
  );

export const findLandingPage = (kind: LandingKind, slug: string): LandingPage | undefined => {
  const s = slug.toLowerCase();
  if (kind === "combo") return COMBO_PAGES.find((p) => p.slug === s);
  return LANDING_PAGES.find((p) => p.kind === kind && p.slug === s);
};

export const findComboPage = (slug: string) =>
  COMBO_PAGES.find((p) => p.slug === slug.toLowerCase());

export const landingPath = (p: Pick<LandingPage, "kind" | "slug">) =>
  p.kind === "city"
    ? `/jobs/in/${p.slug}`
    : p.kind === "role"
      ? `/jobs/role/${p.slug}`
      : `/jobs/in/${p.slug}`;

/** How many open jobs each city and role page has right now. */
export function landingCounts(jobs: Job[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of LANDING_PAGES) counts[landingPath(p)] = jobs.filter(p.match).length;
  return counts;
}

/** City + role pages with enough open jobs to be worth a search result. */
export function comboCounts(jobs: Job[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of COMBO_PAGES) {
    const n = jobs.filter(p.match).length;
    if (n >= MIN_COMBO_JOBS) counts[landingPath(p)] = n;
  }
  return counts;
}

const SMALL_WORDS = new Set(["in", "for", "and", "of", "the", "&"]);
/** "Data analyst jobs in Mumbai" → "Data Analyst Jobs in Mumbai" (for page titles). */
export const titleCase = (s: string) =>
  s
    .split(" ")
    .map((w, i) =>
      i > 0 && SMALL_WORDS.has(w.toLowerCase())
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");

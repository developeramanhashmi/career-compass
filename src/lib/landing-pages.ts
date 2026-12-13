import type { Job } from "@/types";

/**
 * SEO landing pages: "Jobs in Bengaluru", "Python jobs", "Fresher jobs"…
 * Each page is a fixed address Google can rank, filled with live jobs.
 *   /jobs/in/<city>   - cities (and Remote)
 *   /jobs/role/<role> - skills, job areas and experience levels
 */

export type LandingKind = "city" | "role";

export interface LandingPage {
  kind: LandingKind;
  slug: string;
  /** Short name used in links, e.g. "Bengaluru", "Python" */
  label: string;
  /** Main heading, e.g. "Jobs in Bengaluru" */
  heading: string;
  /** One-line intro under the heading */
  intro: string;
  /** Where "see all + filters" goes on the search page */
  search: { q: string; loc: string };
  match: (job: Job) => boolean;
}

const text = (job: Job) => `${job.location} ${job.workMode ?? ""}`.toLowerCase();
const hasSkill = (job: Job, skill: string) => job.skills.some((s) => s.toLowerCase() === skill);
const titleHas = (job: Job, re: RegExp) => re.test(job.title);

const city = (slug: string, label: string, re: RegExp, alsoKnownAs = ""): LandingPage => ({
  kind: "city",
  slug,
  label,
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
): LandingPage => ({ kind: "role", slug, label, heading, intro, search: { q, loc: "" }, match });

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
  {
    kind: "city",
    slug: "remote",
    label: "Remote",
    heading: "Remote jobs in India",
    intro:
      "Work-from-home and remote roles open to people in India, posted directly by the companies.",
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
  ),
  role(
    "internship",
    "Internships",
    "Internships",
    "Internships at real companies — apply directly on the company's careers page.",
    "Intern",
    (j) => j.experience === "Internship" || j.jobType === "Internship",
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

export const findLandingPage = (kind: LandingKind, slug: string) =>
  LANDING_PAGES.find((p) => p.kind === kind && p.slug === slug.toLowerCase());

export const landingPath = (p: Pick<LandingPage, "kind" | "slug">) =>
  p.kind === "city" ? `/jobs/in/${p.slug}` : `/jobs/role/${p.slug}`;

/** How many open jobs each landing page has right now. */
export function landingCounts(jobs: Job[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of LANDING_PAGES) counts[landingPath(p)] = jobs.filter(p.match).length;
  return counts;
}

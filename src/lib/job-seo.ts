import type { Job } from "@/types";

export const SITE_URL = "https://jobsscope.in";
const FRESH_DAYS = 30;

/** "Senior Backend Engineer" at Groww → "senior-backend-engineer-groww--<id>" */
export function jobSlug(job: Pick<Job, "id" | "title" | "companyName">): string {
  const words = `${job.title} ${job.companyName}`
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return words ? `${words}--${job.id}` : job.id;
}

/** Reads the job id back from the URL part (works with or without the words in front). */
export function jobIdFromSlug(slug: string): string {
  const at = slug.lastIndexOf("--");
  return at >= 0 ? slug.slice(at + 2) : slug;
}

export const jobPath = (job: Pick<Job, "id" | "title" | "companyName">) => `/jobs/${jobSlug(job)}`;

/** When Google should stop showing the job: the deadline, or 30 days after posting. */
export function jobValidThrough(job: Pick<Job, "applicationDeadline" | "postedDate">): string {
  if (job.applicationDeadline) return new Date(job.applicationDeadline).toISOString();
  return new Date(new Date(job.postedDate).getTime() + FRESH_DAYS * 86_400_000).toISOString();
}

const EMPLOYMENT: Record<string, string> = {
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  Internship: "INTERN",
  Contract: "CONTRACTOR",
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function descriptionHtml(job: Job): string {
  const paragraphs = job.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`);
  const list = (title: string, items: string[]) =>
    items.length
      ? `<p><strong>${title}</strong></p><ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`
      : "";
  return (
    paragraphs.join("") +
      list("Responsibilities", job.responsibilities) +
      list("Requirements", job.requirements) +
      list("Benefits", job.benefits) || `<p>${escapeHtml(job.title)} at ${escapeHtml(job.companyName)}.</p>`
  );
}

/** Short plain-text summary for the page description and social previews. */
export function jobSummary(job: Job): string {
  const lead = `${job.companyName} is hiring a ${job.title} in ${job.location}.`;
  const body = job.description.replace(/\s+/g, " ").trim();
  const text = body ? `${lead} ${body}` : `${lead} Apply directly on the company's website.`;
  return text.length > 158 ? `${text.slice(0, 155).replace(/\s+\S*$/, "")}…` : text;
}

/** Google for Jobs structured data (schema.org JobPosting). */
export function jobPostingJsonLd(job: Job, companyWebsite: string): Record<string, unknown> {
  const remote = job.workMode === "Remote";
  const city = job.location.split(/[·,|/]/)[0]?.trim() || job.location;
  const logo = /^https?:\/\//.test(job.companyLogo) ? job.companyLogo : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: descriptionHtml(job),
    identifier: { "@type": "PropertyValue", name: job.companyName, value: job.id },
    datePosted: new Date(job.postedDate).toISOString(),
    validThrough: jobValidThrough(job),
    employmentType: EMPLOYMENT[job.jobType] ?? "FULL_TIME",
    hiringOrganization: {
      "@type": "Organization",
      name: job.companyName,
      ...(companyWebsite ? { sameAs: companyWebsite } : {}),
      ...(logo ? { logo } : {}),
    },
    ...(remote
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "India" },
        }
      : {}),
    ...(remote && /remote|anywhere/i.test(city)
      ? {}
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: city,
              addressCountry: "IN",
            },
          },
        }),
    directApply: false,
    url: `${SITE_URL}${jobPath(job)}`,
  };
}

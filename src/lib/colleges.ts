import { CITY_PAGES, type LandingPage } from "@/lib/landing-pages";
import type { Job } from "@/types";

/** Address of a college page, e.g. /colleges/abc-engineering-college */
export const collegePath = (slug: string) => `/colleges/${slug}`;

/** Visits from a college's widget and page links carry ?ref=widget-<slug>. */
export const collegeRef = (slug: string) => `widget-${slug}`;

/** The "Jobs in <city>" page for a college's city, when we have one (Bangalore → Bengaluru). */
export function collegeCityPage(city: string): LandingPage | undefined {
  const probe = { location: city, workMode: null } as unknown as Job;
  return CITY_PAGES.find((p) => p.slug !== "remote" && p.match(probe));
}

/** Titles that are clearly not for freshers, even when a career page tags them wrongly. */
const SENIOR_TITLE =
  /\b(senior|sr\.?|lead|principal|staff|manager|head|director|architect|vp)\b|\b(engineer|developer|analyst|scientist|consultant)\s+(ii|iii|iv|[2-9])\b/i;

/** Freshers, interns and up to 1 year of experience. */
export const isEntryLevel = (j: Job) =>
  (j.experience === "Fresher" ||
    j.experience === "0-1 years" ||
    j.experience === "Internship" ||
    j.jobType === "Internship") &&
  !SENIOR_TITLE.test(j.title);

export const isInternship = (j: Job) => j.experience === "Internship" || j.jobType === "Internship";

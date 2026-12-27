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

/** Freshers, interns and up to 1 year of experience. */
export const isEntryLevel = (j: Job) =>
  j.experience === "Fresher" ||
  j.experience === "0-1 years" ||
  j.experience === "Internship" ||
  j.jobType === "Internship";

export const isInternship = (j: Job) => j.experience === "Internship" || j.jobType === "Internship";

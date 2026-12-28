import type { Job } from "@/types";
import { landingPath } from "@/lib/landing-pages";
import { collegeCityPage, isEntryLevel, isInternship } from "@/lib/colleges";
import type { CollegePage } from "@/services/liveData";

const SHOW = 12;
const SHOW_INDIA = 8;

export interface CollegeData {
  college: CollegePage;
  cityLabel: string;
  cityPath: string | null;
  near: Job[];
  nearTotal: number;
  india: Job[];
  entryTotal: number;
  internships: number;
  companies: number;
  updatedOn: string;
}

/** Newest first, at most `per` jobs from one company so the list stays varied. */
function pick(jobs: Job[], n: number, per = 2) {
  const out: Job[] = [];
  const seen = new Map<string, number>();
  for (const j of jobs) {
    const c = seen.get(j.companyId) ?? 0;
    if (c >= per) continue;
    seen.set(j.companyId, c + 1);
    out.push(j);
    if (out.length >= n) break;
  }
  return out;
}

/** Fresher jobs near the campus and across India for one college page. */
export function collegeStats(college: CollegePage, all: Job[]): CollegeData {
  const entry = all
    .filter(isEntryLevel)
    .sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
  const cityPage = collegeCityPage(college.city);
  const cityText = college.city.toLowerCase();
  const isNear = (j: Job) =>
    cityPage ? cityPage.match(j) : j.location.toLowerCase().includes(cityText);
  const nearAll = entry.filter(isNear);
  const near = pick(nearAll, SHOW);
  const nearIds = new Set(near.map((j) => j.id));
  const india = pick(
    entry.filter((j) => !nearIds.has(j.id) && !isNear(j)),
    SHOW_INDIA,
  );
  return {
    college,
    cityLabel: cityPage?.label ?? college.city,
    cityPath: cityPage ? landingPath(cityPage) : null,
    near,
    nearTotal: nearAll.length,
    india,
    entryTotal: entry.length,
    internships: entry.filter(isInternship).length,
    companies: new Set(entry.map((j) => j.companyId)).size,
    updatedOn: new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }),
  };
}

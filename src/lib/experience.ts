import type { ExperienceLevel } from "@/types";

/**
 * One-tap experience choices for the jobs search ("Freshers", "Internships"…).
 * The slug goes in the address (/jobs?exp=fresher), so a link shared in a
 * WhatsApp group opens the same list.
 */
export interface ExperienceChoice {
  slug: string;
  label: string;
  levels: ExperienceLevel[];
}

export const EXPERIENCE_CHOICES: ExperienceChoice[] = [
  { slug: "fresher", label: "Freshers (0–1 yr)", levels: ["Fresher", "0-1 years"] },
  { slug: "internship", label: "Internships", levels: ["Internship"] },
  { slug: "1-3", label: "1–3 yrs", levels: ["1-3 years"] },
  { slug: "3-5", label: "3–5 yrs", levels: ["3-5 years"] },
  { slug: "5-plus", label: "5+ yrs", levels: ["5-8 years", "8+ years"] },
];

export const findExperienceChoice = (slug: string | undefined) =>
  slug ? EXPERIENCE_CHOICES.find((c) => c.slug === slug.toLowerCase()) : undefined;

/** The choice whose levels are exactly the selected ones, if any. */
export function matchExperienceChoice(selected: string[]): ExperienceChoice | undefined {
  if (selected.length === 0) return undefined;
  return EXPERIENCE_CHOICES.find(
    (c) => c.levels.length === selected.length && c.levels.every((l) => selected.includes(l)),
  );
}

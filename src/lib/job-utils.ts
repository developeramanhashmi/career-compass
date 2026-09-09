import type { Job } from "@/types";

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3600_000);
  if (hours < 1) return "Posted just now";
  if (hours < 24) return `Posted ${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  const months = Math.floor(days / 30);
  return `Posted ${months} month${months === 1 ? "" : "s"} ago`;
}

export function isFresh(iso: string): boolean {
  return Date.now() - new Date(iso).getTime() < 48 * 3600_000;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "Not specified";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function deadlineLabel(job: Job): string {
  if (!job.applicationDeadline) return "Deadline not specified";
  return `Apply by ${formatDate(job.applicationDeadline)}`;
}

export function daysUntilDeadline(job: Job): number | null {
  if (!job.applicationDeadline) return null;
  return Math.ceil((new Date(job.applicationDeadline).getTime() - Date.now()) / 86_400_000);
}

export const salaryLabel = (job: Job) => job.salary ?? "Salary not disclosed";
export const workModeLabel = (job: Job) => job.workMode ?? "Work mode not specified";

import { Briefcase, Clock, MapPin, Building2, AlertTriangle, Sparkles, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Job } from "@/types";
import { daysUntilDeadline, isFresh, relativeTime, workModeLabel } from "@/lib/job-utils";

function Chip({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SkillBadge({ skill, active }: { skill: string; active?: boolean }) {
  return (
    <Chip
      className={cn(
        "border-transparent bg-accent text-accent-foreground",
        active && "border-primary/40",
      )}
    >
      {skill}
    </Chip>
  );
}

export function ExperienceBadge({ value }: { value: string }) {
  return (
    <Chip>
      <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {value}
    </Chip>
  );
}

export function LocationBadge({ location }: { location: string }) {
  return (
    <Chip>
      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {location}
    </Chip>
  );
}

export function WorkModeBadge({ job }: { job: Job }) {
  return (
    <Chip className={cn(!job.workMode && "text-muted-foreground")}>
      <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {workModeLabel(job)}
    </Chip>
  );
}

export function JobTypeBadge({ value }: { value: string }) {
  return <Chip>{value}</Chip>;
}

export function FreshnessBadge({ job }: { job: Job }) {
  const fresh = isFresh(job.postedDate);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium",
        fresh ? "text-success" : "text-muted-foreground",
      )}
    >
      {fresh ? (
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {relativeTime(job.postedDate)}
    </span>
  );
}

export function DeadlineBadge({ job }: { job: Job }) {
  const days = daysUntilDeadline(job);
  if (days === null)
    return <span className="text-xs text-muted-foreground">Deadline not specified</span>;
  const urgent = days <= 5;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium",
        urgent ? "text-warning" : "text-muted-foreground",
      )}
    >
      {urgent && <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {days <= 0 ? "Deadline passed" : `Closes in ${days} day${days === 1 ? "" : "s"}`}
    </span>
  );
}

export function FeaturedBadge({ job, className }: { job: Job; className?: string }) {
  if (!job.featured) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-100 to-orange-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-300/60",
        className,
      )}
      title="Promoted by the employer"
    >
      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
      Featured
    </span>
  );
}

export function StatusBadge({ job }: { job: Job }) {
  if (job.status !== "closing-soon") return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning-foreground">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Closing soon
    </span>
  );
}

export function CompanyAvatar({
  label,
  size = "md",
}: {
  label: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-xl border border-border bg-surface font-semibold text-foreground",
        size === "sm" && "h-9 w-9 text-xs",
        size === "md" && "h-12 w-12 text-sm",
        size === "lg" && "h-16 w-16 text-lg",
      )}
    >
      {label}
    </span>
  );
}

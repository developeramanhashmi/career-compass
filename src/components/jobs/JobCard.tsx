import { Bookmark, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import type { Job } from "@/types";
import {
  CompanyAvatar,
  DeadlineBadge,
  ExperienceBadge,
  FreshnessBadge,
  JobTypeBadge,
  LocationBadge,
  SkillBadge,
  StatusBadge,
  WorkModeBadge,
} from "./badges";

interface JobCardProps {
  job: Job;
  onViewDetails: (job: Job) => void;
  compact?: boolean;
}

export function JobCard({ job, onViewDetails, compact }: JobCardProps) {
  const { isSaved, toggleSaved } = useSavedJobs();
  const saved = isSaved(job.id);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <CompanyAvatar label={job.companyLogo} />
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">{job.title}</h3>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{job.companyName}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            const nowSaved = toggleSaved(job.id);
            toast(nowSaved ? "Saved to your list" : "Removed from saved jobs", {
              description: job.title,
            });
          }}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border transition-all duration-150 active:scale-90",
            saved
              ? "border-primary/30 bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <Bookmark className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <LocationBadge location={job.location} />
        <ExperienceBadge value={job.experience} />
        <WorkModeBadge job={job} />
        <JobTypeBadge value={job.jobType} />
      </div>

      {!compact && (
        <div className="mt-3 flex flex-wrap gap-2">
          {job.skills.slice(0, 4).map((s) => (
            <SkillBadge key={s} skill={s} />
          ))}
          {job.skills.length > 4 && (
            <span className="self-center text-xs text-muted-foreground">
              +{job.skills.length - 4} more
            </span>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <FreshnessBadge job={job} />
        <DeadlineBadge job={job} />
        <StatusBadge job={job} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
        <Button variant="outline" size="sm" onClick={() => onViewDetails(job)}>
          View Details
        </Button>
        <Button asChild size="sm">
          <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer">
            Apply Now
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </Button>
      </div>
    </article>
  );
}

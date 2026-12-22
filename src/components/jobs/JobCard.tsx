import { ArrowUpRight, Bookmark, Briefcase, Building2, IndianRupee, MapPin } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { prefetchJobDetails } from "@/services/jobService";
import type { Job } from "@/types";
import { jobPath } from "@/lib/job-seo";
import { ShareJobButton } from "./ShareJobButton";
import { CompanyAvatar, DeadlineBadge, FeaturedBadge, FreshnessBadge, StatusBadge } from "./badges";

interface JobCardProps {
  job: Job;
  onViewDetails: (job: Job) => void;
  compact?: boolean;
  /** Soft gradient border (used on the homepage). */
  gradientBorder?: boolean;
}

function Meta({ icon: Icon, children }: { icon: typeof MapPin; children: React.ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
      <Icon className="h-3.5 w-3.5 shrink-0 text-primary/70" aria-hidden="true" />
      <span className="truncate">{children}</span>
    </span>
  );
}

export function JobCard({ job, onViewDetails, compact, gradientBorder }: JobCardProps) {
  const { isSaved, toggleSaved } = useSavedJobs();
  const saved = isSaved(job.id);

  return (
    <article
      onPointerEnter={() => prefetchJobDetails(job)}
      onTouchStart={() => prefetchJobDetails(job)}
      onFocusCapture={() => prefetchJobDetails(job)}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover motion-reduce:transform-none",
        gradientBorder ? "border-gradient" : "border border-border bg-card hover:border-primary/25",
        job.featured && "ring-1 ring-amber-300/70",
      )}
    >
      {/* gradient accent on hover */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[oklch(0.55_0.2_268)] via-[oklch(0.6_0.16_230)] to-[oklch(0.72_0.14_190)] transition-transform duration-300 group-hover:scale-x-100"
      />

      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <CompanyAvatar label={job.companyLogo} />
        <div className="min-w-0">
          <a
            href={jobPath(job)}
            onClick={(e) => {
              // Normal click opens the quick view; Ctrl/Cmd-click or middle-click opens the job page.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              onViewDetails(job);
            }}
            className="block max-w-full text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base">
              {job.title}
            </h3>
          </a>
          <p className="mt-0.5 truncate text-sm font-medium text-muted-foreground">
            {job.companyName}
          </p>
          <FeaturedBadge job={job} className="mt-1.5" />
        </div>
        <div className="flex items-center gap-1.5">
          <ShareJobButton job={job} />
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
              "relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-all duration-150 active:scale-90",
              saved
                ? "border-primary/30 bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:border-primary/30 hover:text-primary",
            )}
          >
            <Bookmark className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
        <Meta icon={MapPin}>{job.location}</Meta>
        <Meta icon={Briefcase}>{job.experience}</Meta>
        <Meta icon={Building2}>{job.workMode ?? job.jobType}</Meta>
        <Meta icon={IndianRupee}>{job.salary ?? "Not disclosed"}</Meta>
      </div>

      {!compact && job.skills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {job.skills.slice(0, 4).map((s) => (
            <span
              key={s}
              className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground"
            >
              {s}
            </span>
          ))}
          {job.skills.length > 4 && (
            <span className="self-center text-[11px] font-medium text-muted-foreground">
              +{job.skills.length - 4}
            </span>
          )}
        </div>
      )}

      <div className="flex-1" />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex min-w-0 flex-col gap-1">
          <FreshnessBadge job={job} />
          <div className="flex flex-wrap items-center gap-2">
            <DeadlineBadge job={job} />
            <StatusBadge job={job} />
          </div>
        </div>
        <a
          href={job.sourceUrl}
          data-track="apply"
          data-job-id={job.id}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm transition-all hover:gap-1.5 hover:shadow-md"
        >
          Apply
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

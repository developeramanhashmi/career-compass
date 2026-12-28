import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { prefetchJobDetails } from "@/services/jobService";
import { jobPath } from "@/lib/job-seo";
import { isFresh, relativeTime } from "@/lib/job-utils";
import { isInternship } from "@/lib/colleges";
import { cn } from "@/lib/utils";
import { CompanyAvatar } from "@/components/jobs/badges";
import type { Job } from "@/types";

/** Compact job tile for college pages: 3–4 per row on laptops, one tap opens the quick view. */
export function CollegeJobTile({ job, onOpen }: { job: Job; onOpen: (j: Job) => void }) {
  const intern = isInternship(job);
  const fresh = isFresh(job.postedDate);
  return (
    <article
      onPointerEnter={() => prefetchJobDetails(job)}
      onTouchStart={() => prefetchJobDetails(job)}
      onFocusCapture={() => prefetchJobDetails(job)}
      className="border-gradient group relative flex h-full min-w-0 flex-col rounded-2xl p-3 transition-all sm:p-3.5 duration-200 hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transform-none"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-3 top-0 h-0.5 origin-left scale-x-0 rounded-full bg-gradient-to-r from-[oklch(0.55_0.2_268)] via-[oklch(0.6_0.16_230)] to-[oklch(0.72_0.14_190)] transition-transform duration-300 group-hover:scale-x-100"
      />
      <div className="flex min-w-0 items-start gap-2.5">
        <CompanyAvatar label={job.companyLogo} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-muted-foreground">{job.companyName}</p>
          <a
            href={jobPath(job)}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              onOpen(job);
            }}
            className="block after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none"
          >
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
              {job.title}
            </h3>
          </a>
        </div>
        <ArrowUpRight
          className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>

      <div className="flex-1" />
      <div className="mt-2.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
        <MapPin className="h-3 w-3 shrink-0 text-primary/70" aria-hidden="true" />
        <span className="truncate">
          {job.location}
          {job.workMode &&
          job.workMode !== "On-site" &&
          !job.location.toLowerCase().includes(job.workMode.toLowerCase())
            ? ` · ${job.workMode}`
            : ""}
        </span>
      </div>
      <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
            intern ? "bg-violet-100 text-violet-800" : "bg-emerald-100 text-emerald-800",
          )}
        >
          {intern ? "Internship" : job.experience === "0-1 years" ? "0–1 yr" : "Fresher"}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 text-[11px]",
            fresh ? "font-semibold text-primary" : "text-muted-foreground",
          )}
        >
          <Clock className="h-3 w-3" aria-hidden="true" />
          {relativeTime(job.postedDate).replace("Posted ", "")}
        </span>
      </div>
    </article>
  );
}

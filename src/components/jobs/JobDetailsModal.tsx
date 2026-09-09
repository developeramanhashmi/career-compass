import { Link } from "@tanstack/react-router";
import { Bookmark, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { formatDate, relativeTime, salaryLabel, workModeLabel } from "@/lib/job-utils";
import type { Job } from "@/types";
import {
  CompanyAvatar,
  ExperienceBadge,
  JobTypeBadge,
  LocationBadge,
  SkillBadge,
  StatusBadge,
  WorkModeBadge,
} from "./badges";

function Facts({ job }: { job: Job }) {
  const rows = [
    { label: "Posted", value: relativeTime(job.postedDate).replace("Posted ", "") },
    { label: "Application deadline", value: formatDate(job.applicationDeadline) },
    { label: "Salary", value: salaryLabel(job) },
    { label: "Work mode", value: workModeLabel(job) },
    { label: "Job ID", value: job.id },
    { label: "Last checked", value: formatDate(job.lastCheckedAt) },
  ];
  return (
    <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
      {rows.map((r) => (
        <div key={r.label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{r.label}</dt>
          <dd className="mt-0.5 truncate text-sm font-medium text-foreground">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
            <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function JobDetailsModal({
  job,
  open,
  onOpenChange,
}: {
  job: Job | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { isSaved, toggleSaved } = useSavedJobs();
  if (!job) return null;
  const saved = isSaved(job.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:w-full">
        <DialogHeader className="space-y-0 border-b border-border p-5 text-left sm:p-6">
          <div className="flex items-start gap-4 pr-8">
            <CompanyAvatar label={job.companyLogo} />
            <div className="min-w-0">
              <DialogTitle className="text-lg leading-snug sm:text-xl">{job.title}</DialogTitle>
              <DialogDescription className="mt-1">
                <Link
                  to="/companies/$company"
                  params={{ company: job.companyId }}
                  onClick={() => onOpenChange(false)}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {job.companyName}
                </Link>
              </DialogDescription>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <LocationBadge location={job.location} />
            <ExperienceBadge value={job.experience} />
            <JobTypeBadge value={job.jobType} />
            <WorkModeBadge job={job} />
            <StatusBadge job={job} />
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 overflow-y-auto">
          <div className="space-y-6 p-5 sm:p-6">
            <Facts job={job} />

            <section>
              <h3 className="text-sm font-semibold text-foreground">Skills</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {job.skills.map((s) => (
                  <SkillBadge key={s} skill={s} />
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-foreground">Job description</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {job.description}
              </p>
            </section>

            <Section title="Responsibilities" items={job.responsibilities} />
            <Section title="Requirements" items={job.requirements} />
            <Section title="Benefits" items={job.benefits} />
          </div>
        </ScrollArea>

        <div className="border-t border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild className="sm:flex-1">
              <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer">
                Apply on Company Website
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const nowSaved = toggleSaved(job.id);
                toast(nowSaved ? "Saved to your list" : "Removed from saved jobs");
              }}
              aria-pressed={saved}
            >
              <Bookmark className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
              {saved ? "Saved" : "Save job"}
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            You will be redirected to the company's official application page. Verify all
            details on the employer's website before applying.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

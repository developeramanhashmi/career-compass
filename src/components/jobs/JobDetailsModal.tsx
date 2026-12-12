import { Link } from "@tanstack/react-router";
import { BadgeCheck, Bookmark, Briefcase, Building2, ExternalLink, IndianRupee, MapPin } from "lucide-react";
import { GradientGlow, HERO_GRADIENT } from "@/components/layout/PageHero";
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
import { jobPath } from "@/lib/job-seo";
import { SkillBadge } from "./badges";

export function Facts({ job }: { job: Job }) {
  const rows = [
    { label: "Posted", value: relativeTime(job.postedDate).replace("Posted ", "") },
    { label: "Application deadline", value: formatDate(job.applicationDeadline) },
    { label: "Salary", value: salaryLabel(job) },
    { label: "Work mode", value: workModeLabel(job) },
    { label: "Job ID", value: job.id },
    { label: "Last checked", value: formatDate(job.lastCheckedAt) },
  ];
  return (
    <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-3">
      {rows.map((r) => (
        <div key={r.label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{r.label}</dt>
          <dd className="mt-0.5 truncate text-sm font-medium text-foreground">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({ title, items }: { title: string; items: string[] }) {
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
      <DialogContent className="flex max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:w-full [&>button:last-child]:z-10 [&>button:last-child]:grid [&>button:last-child]:h-8 [&>button:last-child]:w-8 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-white/15 [&>button:last-child]:text-white [&>button:last-child]:opacity-100">
        <DialogHeader
          className="relative space-y-0 overflow-hidden p-5 text-left text-white sm:p-6"
          style={{ backgroundImage: HERO_GRADIENT }}
        >
          <GradientGlow />
          <div className="relative flex items-start gap-4 pr-8">
            <span
              aria-hidden="true"
              className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-sm font-extrabold text-[oklch(0.3_0.1_262)] shadow-lg"
            >
              {job.companyLogo}
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-extrabold leading-snug text-white sm:text-2xl">
                {job.title}
              </DialogTitle>
              <DialogDescription className="mt-1 flex items-center gap-1.5 text-white/75">
                <Link
                  to="/companies/$company"
                  params={{ company: job.companyId }}
                  onClick={() => onOpenChange(false)}
                  className="font-semibold text-white underline-offset-4 hover:underline"
                >
                  {job.companyName}
                </Link>
                <BadgeCheck className="h-4 w-4 text-[oklch(0.82_0.12_188)]" aria-label="Verified employer" />
              </DialogDescription>
            </div>
          </div>
          <div className="relative mt-5 flex flex-wrap gap-2">
            {[
              { icon: MapPin, label: job.location },
              { icon: Briefcase, label: job.experience },
              { icon: Building2, label: `${job.workMode ?? "Work mode not specified"} · ${job.jobType}` },
              { icon: IndianRupee, label: job.salary ?? "Salary not disclosed" },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur"
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </span>
            ))}
            {job.status === "closing-soon" && (
              <span className="inline-flex items-center rounded-full bg-[oklch(0.85_0.15_80)] px-3 py-1 text-xs font-bold text-[oklch(0.3_0.08_60)]">
                Closing soon
              </span>
            )}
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
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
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
            <Button asChild size="lg" className="rounded-full sm:flex-1">
              <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer">
                Apply on Employer Website
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="rounded-full"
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
            <a
              href={jobPath(job)}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Open full job page
            </a>
            {" · "}
            You will be redirected to the company's official application page. Verify all
            details on the employer's website before applying.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

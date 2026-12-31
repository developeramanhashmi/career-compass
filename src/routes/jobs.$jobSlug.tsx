import { createFileRoute, Link, notFound, redirect, useNavigate } from "@tanstack/react-router";
import { ShareJobButton } from "@/components/jobs/ShareJobButton";
import { TelegramChannelCompact, WhatsAppChannelCompact } from "@/components/common/WhatsAppJoin";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  ExternalLink,
  IndianRupee,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { GradientGlow, HERO_GRADIENT } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { Facts, Section } from "@/components/jobs/JobDetailsModal";
import { SkillBadge } from "@/components/jobs/badges";
import { JobCard } from "@/components/jobs/JobCard";
import { PartnerLinks } from "@/components/jobs/PartnerLinks";
import { AmbassadorPromo } from "@/components/ambassador/AmbassadorPromo";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { cn } from "@/lib/utils";
import {
  SITE_URL,
  jobIdFromSlug,
  jobPath,
  jobPostingJsonLd,
  jobSlug,
  jobSummary,
} from "@/lib/job-seo";
import { getCompany, getJobPage } from "@/services/jobService";

export const Route = createFileRoute("/jobs/$jobSlug")({
  // Job pages are listed in the sitemap by sitemap.xml itself.
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    const page = await getJobPage(jobIdFromSlug(params.jobSlug));
    if (!page) throw notFound();
    // Old or shortened links go to the one proper address for this job.
    const slug = jobSlug(page.job);
    if (params.jobSlug !== slug) {
      throw redirect({ to: "/jobs/$jobSlug", params: { jobSlug: slug }, statusCode: 301 });
    }
    return page;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Job not found — JobsScope" }] };
    const { job, companyWebsite } = loaderData;
    const title = `${job.title} at ${job.companyName}, ${job.location} — JobsScope`;
    const description = jobSummary(job);
    const url = `${SITE_URL}${jobPath(job)}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: `${job.title} at ${job.companyName}` },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "article" },
        { "script:ld+json": jobPostingJsonLd(job, companyWebsite) },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  notFoundComponent: JobGone,
  component: JobPage,
});

function JobGone() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-2xl font-extrabold text-foreground">This job is no longer open</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        The company has closed it or its last date has passed. There are plenty of other fresh
        openings waiting.
      </p>
      <Button asChild size="lg" className="mt-6 rounded-full">
        <Link to="/jobs" search={{}}>
          Browse open jobs
        </Link>
      </Button>
    </div>
  );
}

function JobPage() {
  const { job } = Route.useLoaderData();
  const { isSaved, toggleSaved } = useSavedJobs();
  const navigate = useNavigate();
  const saved = isSaved(job.id);

  const more = useQuery({
    queryKey: ["company", job.companyId],
    queryFn: () => getCompany(job.companyId),
  });
  const otherJobs = (more.data?.jobs ?? []).filter((j) => j.id !== job.id).slice(0, 4);

  const chips = [
    { icon: MapPin, label: job.location },
    { icon: Briefcase, label: job.experience },
    { icon: Building2, label: `${job.workMode ?? "Work mode not specified"} · ${job.jobType}` },
    { icon: IndianRupee, label: job.salary ?? "Salary not disclosed" },
  ];

  return (
    <div className="pb-20 lg:pb-0">
      <header
        className="relative overflow-hidden text-white"
        style={{ backgroundImage: HERO_GRADIENT }}
      >
        <GradientGlow />
        <div className="relative mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
          <Link
            to="/jobs"
            search={{}}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All jobs
          </Link>
          <div className="mt-5 flex items-start gap-4">
            <span
              aria-hidden="true"
              className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-sm font-extrabold text-[oklch(0.3_0.1_262)] shadow-lg sm:h-16 sm:w-16"
            >
              {job.companyLogo}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{job.title}</h1>
              <p className="mt-1.5 flex items-center gap-1.5 text-white/80">
                <Link
                  to="/companies/$company"
                  params={{ company: job.companyId }}
                  className="font-semibold text-white underline-offset-4 hover:underline"
                >
                  {job.companyName}
                </Link>
                <BadgeCheck
                  className="h-4 w-4 text-[oklch(0.82_0.12_188)]"
                  aria-label="Verified employer"
                />
              </p>
            </div>
            <ShareJobButton job={job} tone="dark" className="mt-1" />
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {chips.map(({ icon: Icon, label }) => (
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
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:px-8">
        <article className="min-w-0 space-y-7">
          <Facts job={job} />

          {job.skills.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-foreground">Skills</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {job.skills.map((s) => (
                  <SkillBadge key={s} skill={s} />
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-sm font-semibold text-foreground">Job description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {job.description}
            </p>
          </section>

          <Section title="Responsibilities" items={job.responsibilities} />
          <Section title="Requirements" items={job.requirements} />
          <Section title="Benefits" items={job.benefits} />
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-border bg-card p-5 shadow-card">
            <Button asChild size="lg" className="w-full rounded-full">
              <a
                href={job.sourceUrl}
                data-track="apply"
                data-job-id={job.id}
                target="_blank"
                rel="noopener noreferrer"
              >
                Apply on company website
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="mt-3 w-full rounded-full"
              aria-pressed={saved}
              onClick={() => {
                const nowSaved = toggleSaved(job.id);
                toast(nowSaved ? "Saved to your list" : "Removed from saved jobs");
              }}
            >
              <Bookmark className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
              {saved ? "Saved" : "Save job"}
            </Button>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              This job comes straight from {job.companyName}'s own careers page. You apply on their
              website, JobsScope never asks you for money.
            </p>
          </div>
          <WhatsAppChannelCompact className="mt-4" />
          <TelegramChannelCompact className="mt-2" />
          <AmbassadorPromo className="mt-4" />
          <PartnerLinks domain={job.domain} className="mt-4" />
        </aside>
      </div>

      {/* Mobile: keep Apply in reach while reading a long description */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-5xl gap-2">
          <Button asChild size="lg" className="flex-1 rounded-full">
            <a
              href={job.sourceUrl}
              data-track="apply"
              data-job-id={job.id}
              target="_blank"
              rel="noopener noreferrer"
            >
              Apply now
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="rounded-full"
            aria-pressed={saved}
            aria-label={saved ? "Remove from saved jobs" : "Save job"}
            onClick={() => {
              const nowSaved = toggleSaved(job.id);
              toast(nowSaved ? "Saved to your list" : "Removed from saved jobs");
            }}
          >
            <Bookmark className={cn("h-4 w-4", saved && "fill-current")} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {otherJobs.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pb-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-lg font-extrabold text-foreground">
              More jobs at {job.companyName}
            </h2>
            <Link
              to="/companies/$company"
              params={{ company: job.companyId }}
              className="text-sm font-semibold text-primary hover:underline"
            >
              See all
            </Link>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {otherJobs.map((j) => (
              <JobCard
                key={j.id}
                job={j}
                onViewDetails={() =>
                  navigate({ to: "/jobs/$jobSlug", params: { jobSlug: jobSlug(j) } })
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import { lazy, Suspense, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Briefcase, Building2 } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/components/jobs/JobCard";
import { EmptyState } from "@/components/common/states";
import { SITE_URL } from "@/lib/job-seo";
import {
  CITY_PAGES,
  ROLE_PAGES,
  findLandingPage,
  landingCounts,
  landingPath,
  type LandingKind,
  type LandingPage,
} from "@/lib/landing-pages";
import { cn } from "@/lib/utils";
import { listVisibleJobs } from "@/services/jobService";
import type { Job } from "@/types";

const JobDetailsModal = lazy(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

const SHOW = 30;

export interface LandingData {
  kind: LandingKind;
  slug: string;
  total: number;
  companies: number;
  jobs: Job[];
  counts: Record<string, number>;
}

/** Loader for /jobs/in/$city and /jobs/role/$role. Returns null when the page doesn't exist. */
export async function loadLanding(kind: LandingKind, slug: string): Promise<LandingData | null> {
  const page = findLandingPage(kind, slug);
  if (!page) return null;
  const all = await listVisibleJobs().catch(() => [] as Job[]);
  const matched = all
    .filter(page.match)
    .sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
  return {
    kind,
    slug: page.slug,
    total: matched.length,
    companies: new Set(matched.map((j) => j.companyId)).size,
    jobs: matched.slice(0, SHOW),
    counts: landingCounts(all),
  };
}

export function landingHead(data: LandingData | undefined) {
  const page = data && findLandingPage(data.kind, data.slug);
  if (!data || !page) return { meta: [{ title: "Page not found — JobsScope" }] };
  const count = data.total > 0 ? `${data.total.toLocaleString("en-IN")} ` : "";
  const title = `${count}${page.heading}${page.kind === "role" ? " in India" : ""} — JobsScope`;
  const description =
    data.total > 0
      ? `${data.total} open ${page.heading.toLowerCase()} from ${data.companies} companies, updated daily. ${page.intro}`
      : page.intro;
  const url = `${SITE_URL}${landingPath(page)}`;
  return {
    meta: [
      { title },
      { name: "description", content: description.slice(0, 160) },
      { property: "og:title", content: title },
      { property: "og:description", content: description.slice(0, 200) },
      { property: "og:url", content: url },
      // An empty page shouldn't be shown in Google until jobs arrive.
      ...(data.total === 0 ? [{ name: "robots", content: "noindex, follow" }] : []),
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "Jobs", item: `${SITE_URL}/jobs` },
            { "@type": "ListItem", position: 3, name: page.heading, item: url },
          ],
        },
      },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function LandingView({ data }: { data: LandingData }) {
  const page = findLandingPage(data.kind, data.slug) as LandingPage;
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <BadgeCheck className="h-3.5 w-3.5 text-[oklch(0.82_0.12_188)]" aria-hidden="true" />
            Updated daily · Direct from companies
          </>
        }
        title={page.heading}
        description={page.intro}
      >
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold text-white">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            {data.total.toLocaleString("en-IN")} open jobs
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold text-white">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            {data.companies} companies
          </span>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <Link to="/jobs" search={{ q: "", loc: "" }} className="hover:text-foreground">
            Jobs
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-foreground">{page.heading}</span>
        </nav>

        {data.jobs.length === 0 ? (
          <EmptyState
            title="No open jobs here right now"
            description="New jobs arrive every day. Meanwhile, browse all open jobs."
            action={
              <Button asChild variant="outline">
                <Link to="/jobs" search={{ q: "", loc: "" }}>
                  Browse all jobs
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {data.jobs.map((job) => (
                <JobCard key={job.id} job={job} onViewDetails={setActiveJob} />
              ))}
            </div>
            {data.total > data.jobs.length && (
              <div className="mt-8 flex justify-center">
                <Button asChild size="lg" className="rounded-full">
                  <Link to="/jobs" search={page.search}>
                    See all {data.total.toLocaleString("en-IN")} jobs with filters
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}
          </>
        )}

        <BrowseLinks counts={data.counts} current={landingPath(page)} className="mt-12" />
      </div>

      {activeJob && (
        <Suspense fallback={null}>
          <JobDetailsModal
            job={activeJob}
            open
            onOpenChange={(open) => !open && setActiveJob(null)}
          />
        </Suspense>
      )}
    </div>
  );
}

/** "Jobs by city" and "Jobs by role" link blocks. Used on landing pages and /jobs. */
export function BrowseLinks({
  counts,
  current,
  className,
}: {
  counts?: Record<string, number> | undefined;
  current?: string | undefined;
  className?: string | undefined;
}) {
  const group = (title: string, pages: LandingPage[]) => {
    const visible = pages.filter((p) => !counts || (counts[landingPath(p)] ?? 0) > 0);
    if (!visible.length) return null;
    return (
      <div>
        <h2 className="text-sm font-bold text-foreground">{title}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {visible.map((p) => {
            const path = landingPath(p);
            const active = path === current;
            return (
              <li key={path}>
                <a
                  href={path}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-primary/5",
                  )}
                >
                  {p.label}
                  {counts && (
                    <span
                      className={cn(
                        "tabular-nums",
                        active ? "opacity-80" : "text-muted-foreground",
                      )}
                    >
                      {counts[path]}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };
  return (
    <section
      aria-label="Browse jobs"
      className={cn(
        "grid gap-6 rounded-3xl border border-border bg-muted/30 p-5 sm:p-6 md:grid-cols-2",
        className,
      )}
    >
      {group("Jobs by city", CITY_PAGES)}
      {group("Jobs by role", ROLE_PAGES)}
    </section>
  );
}

import { Suspense, useState } from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  Briefcase,
  ChevronRight,
  ExternalLink,
  Globe,
  Linkedin,
  MapPin,
} from "lucide-react";
import { GradientGlow, HERO_GRADIENT } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/components/jobs/JobCard";
import {
  DetailsSkeleton,
  EmptyState,
  CompanyErrorState,
  JobCardSkeletonList,
} from "@/components/common/states";
import { getCompany } from "@/services/jobService";
import type { Job } from "@/types";

const JobDetailsModal = lazyWithRetry(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

export const Route = createFileRoute("/companies/$company")({
  staticData: { sitemap: true },
  // Loaded on the server too, so Google and AI crawlers see the company and its jobs in the HTML.
  loader: async ({ params }) => {
    const detail = await getCompany(params.company).catch(() => null);
    return { name: detail?.company.name ?? null, openJobs: detail?.jobs.length ?? 0, detail };
  },
  head: ({ params, loaderData }) => {
    const name =
      loaderData?.name ?? params.company.charAt(0).toUpperCase() + params.company.slice(1);
    return {
      meta: [
        {
          title: loaderData?.openJobs
            ? `${name} Careers: ${loaderData.openJobs} Jobs in India — Apply Direct | JobsScope`
            : `${name} Careers & Jobs in India — JobsScope`,
        },
        {
          name: "description",
          content: loaderData?.openJobs
            ? `${name} careers: ${loaderData.openJobs} open jobs in India, taken from ${name}'s official career page and updated daily. See roles, locations and experience, then apply directly on ${name}'s site.`
            : `Open roles at ${name} discovered from their official career page, with direct links to apply.`,
        },
        { property: "og:title", content: `${name} careers & jobs in India — JobsScope` },
        {
          property: "og:description",
          content: `Current openings at ${name}, linked to the official career page.`,
        },
        { property: "og:url", content: `https://jobsscope.in/companies/${params.company}` },
        ...(loaderData?.detail
          ? [
              {
                "script:ld+json": {
                  "@context": "https://schema.org",
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    {
                      "@type": "ListItem",
                      position: 1,
                      name: "Home",
                      item: "https://jobsscope.in/",
                    },
                    {
                      "@type": "ListItem",
                      position: 2,
                      name: "Companies",
                      item: "https://jobsscope.in/companies",
                    },
                    {
                      "@type": "ListItem",
                      position: 3,
                      name: `${name} jobs`,
                      item: `https://jobsscope.in/companies/${params.company}`,
                    },
                  ],
                },
              },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: `https://jobsscope.in/companies/${params.company}` }],
    };
  },
  component: CompanyDetailsPage,
});

function CompanyDetailsPage() {
  const { company: companyId } = Route.useParams();
  const loaded = Route.useLoaderData();
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  const detail = useQuery({
    queryKey: ["company", companyId],
    queryFn: () => getCompany(companyId),
    initialData: loaded.detail ?? undefined,
  });

  if (detail.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <DetailsSkeleton />
        <JobCardSkeletonList count={4} />
      </div>
    );
  }

  if (detail.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <CompanyErrorState onRetry={() => detail.refetch()} />
      </div>
    );
  }

  if (!detail.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Company not found"
          description="We don't track this company yet. Browse the companies we do cover."
          action={
            <Button asChild>
              <Link to="/companies">Back to companies</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { company, jobs } = detail.data;

  return (
    <div>
      <section
        className="relative overflow-hidden text-white"
        style={{ backgroundImage: HERO_GRADIENT }}
      >
        <GradientGlow />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-white/65">
            <Link to="/companies" className="hover:text-white">
              Companies
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="truncate text-white">{company.name}</span>
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="relative -mt-12 rounded-3xl border border-border bg-card p-6 shadow-card-hover sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span
                aria-hidden="true"
                className="grid h-16 w-16 sm:-mt-14 sm:h-20 sm:w-20 shrink-0 place-items-center rounded-3xl border border-border bg-white text-lg sm:border-4 sm:border-card sm:text-xl font-extrabold text-[oklch(0.3_0.1_262)] shadow-lg"
              >
                {company.logo}
              </span>
              <div className="min-w-0">
                <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  <span className="truncate">{company.name}</span>
                  <BadgeCheck
                    className="h-6 w-6 shrink-0 text-primary"
                    aria-label="Verified employer"
                  />
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">{company.industry}</p>
              </div>
            </div>
            <Button asChild className="rounded-full">
              <a href={company.careerPage} target="_blank" rel="noopener noreferrer">
                View Career Page
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </Button>
          </div>

          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {company.description}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <span className="inline-flex items-center gap-2 rounded-2xl bg-surface px-4 py-2.5 text-sm text-foreground">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{company.headquarters}</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-2xl bg-[oklch(0.95_0.05_150)] px-4 py-2.5 text-sm font-semibold text-[oklch(0.42_0.12_155)]">
              <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
              {jobs.length} open jobs
            </span>
            <a
              className="inline-flex items-center gap-2 rounded-2xl bg-surface px-4 py-2.5 text-sm text-foreground transition-colors hover:text-primary"
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Globe className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              Website
            </a>
            <a
              className="inline-flex items-center gap-2 rounded-2xl bg-surface px-4 py-2.5 text-sm text-foreground transition-colors hover:text-primary"
              href={company.linkedin}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Linkedin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              LinkedIn
            </a>
          </div>
        </header>

        <section className="mt-10">
          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            Open positions <span className="text-muted-foreground">({jobs.length})</span>
          </h2>
          <div className="mt-5">
            {jobs.length === 0 ? (
              <EmptyState
                title="No open positions right now"
                description="We re-check this career page regularly. Try browsing other companies meanwhile."
                action={
                  <Button asChild variant="outline">
                    <Link to="/jobs" search={{}}>
                      Explore Jobs
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {jobs.map((job) => (
                  <JobCard key={job.id} job={job} onViewDetails={setActiveJob} />
                ))}
              </div>
            )}
          </div>
        </section>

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
    </div>
  );
}

import { lazy, Suspense, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Globe, Linkedin, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompanyAvatar } from "@/components/jobs/badges";
import { JobCard } from "@/components/jobs/JobCard";
import {
  DetailsSkeleton,
  EmptyState,
  CompanyErrorState,
  JobCardSkeletonList,
} from "@/components/common/states";
import { getCompany } from "@/services/jobService";
import type { Job } from "@/types";

const JobDetailsModal = lazy(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

export const Route = createFileRoute("/companies/$company")({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const name = params.company.charAt(0).toUpperCase() + params.company.slice(1);
    return {
      meta: [
        { title: `${name} jobs — JobScope` },
        {
          name: "description",
          content: `Open roles at ${name} discovered from their official career page, with direct links to apply.`,
        },
        { property: "og:title", content: `${name} jobs — JobScope` },
        {
          property: "og:description",
          content: `Current openings at ${name}, linked to the official career page.`,
        },
      ],
    };
  },
  component: CompanyDetailsPage,
});

function CompanyDetailsPage() {
  const { company: companyId } = Route.useParams();
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  const detail = useQuery({
    queryKey: ["company", companyId],
    queryFn: () => getCompany(companyId),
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link to="/companies" className="hover:text-foreground">
          Companies
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">{company.name}</span>
      </nav>

      <header className="mt-4 rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4">
          <CompanyAvatar label={company.logo} size="lg" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {company.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{company.industry}</p>
          </div>
        </div>

        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {company.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            {company.headquarters}
          </span>
          <a
            className="inline-flex items-center gap-1.5 hover:text-foreground"
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
            Website
          </a>
          <a
            className="inline-flex items-center gap-1.5 hover:text-foreground"
            href={company.linkedin}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Linkedin className="h-4 w-4 shrink-0" aria-hidden="true" />
            LinkedIn
          </a>
          <span className="font-medium text-success">{jobs.length} open positions</span>
        </div>

        <div className="mt-6">
          <Button asChild>
            <a href={company.careerPage} target="_blank" rel="noopener noreferrer">
              View Career Page
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </header>

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Open Positions</h2>
        <div className="mt-5">
          {jobs.length === 0 ? (
            <EmptyState
              title="No open positions right now"
              description="We re-check this career page regularly. Try browsing other companies meanwhile."
              action={
                <Button asChild variant="outline">
                  <Link to="/jobs" search={{ q: "", loc: "" }}>
                    Explore Jobs
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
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
  );
}

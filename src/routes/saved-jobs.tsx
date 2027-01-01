import { Suspense, useState } from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/components/jobs/JobCard";
import { EmptyState, JobCardSkeletonList, JobsErrorState } from "@/components/common/states";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { getJobsByIds } from "@/services/jobService";
import type { Job } from "@/types";

const JobDetailsModal = lazyWithRetry(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

export const Route = createFileRoute("/saved-jobs")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Saved Jobs — JobsScope" },
      { name: "robots", content: "noindex" },
      {
        name: "description",
        content: "Every job you bookmarked on JobsScope, kept in one place on this device.",
      },
      { property: "og:title", content: "Saved Jobs — JobsScope" },
      { property: "og:description", content: "Your bookmarked roles, ready to revisit." },
    ],
  }),
  component: SavedJobsPage,
});

function SavedJobsPage() {
  const { savedIds, hydrated, synced } = useSavedJobs();
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  const savedQuery = useQuery({
    queryKey: ["saved-jobs", savedIds],
    queryFn: () => getJobsByIds(savedIds),
    enabled: hydrated,
  });
  const saved = savedQuery.data ?? [];
  const loading = !hydrated || (savedIds.length > 0 && savedQuery.isPending);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Saved jobs
        </h1>
        {synced ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Synced to your account — available on every device.
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-secondary/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Saved on this device only. Sign in to keep them on your phone and laptop.
            </p>
            <Button asChild size="sm" className="shrink-0 rounded-full">
              <Link to="/login" search={{ mode: "signup", next: "/saved-jobs" }}>
                Create free account
              </Link>
            </Button>
          </div>
        )}
      </header>

      <div className="mt-8">
        {loading && <JobCardSkeletonList count={2} />}
        {savedQuery.isError && <JobsErrorState onRetry={() => savedQuery.refetch()} />}
        {!loading && !savedQuery.isError && saved.length === 0 && (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" aria-hidden="true" />}
            title="No saved jobs yet"
            description="Save jobs you are interested in and come back to them later."
            action={
              <Button asChild>
                <Link to="/jobs" search={{}}>
                  Explore Jobs
                </Link>
              </Button>
            }
          />
        )}
        {!loading && saved.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {saved.map((job) => (
              <JobCard key={job.id} job={job} onViewDetails={setActiveJob} />
            ))}
          </div>
        )}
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

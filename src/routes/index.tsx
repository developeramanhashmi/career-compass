import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  Layers,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/search/SearchBar";
import { JobCard } from "@/components/jobs/JobCard";
import { JobDetailsModal } from "@/components/jobs/JobDetailsModal";
import { JobCardSkeletonList, ErrorState } from "@/components/common/states";
import { getPlatformStats, listFeaturedJobs } from "@/services/jobService";
import type { Job } from "@/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "JobScope — Find the right job from the right company" },
      {
        name: "description",
        content:
          "Discover fresh job openings collected from hundreds of official company career pages. Search by skills, role, experience and location.",
      },
      { property: "og:title", content: "JobScope — Find the right job from the right company" },
      {
        property: "og:description",
        content:
          "One search across many company career pages. Fresh listings, official applications.",
      },
    ],
  }),
  component: Home,
});

const QUICK_SEARCHES = [
  "Data Analyst",
  "Software Developer",
  "Python",
  "React",
  "Remote",
  "Fresher Jobs",
];

const USPS = [
  {
    icon: Building2,
    title: "Multiple Companies, One Search",
    body: "Find opportunities across many company career pages without visiting each one.",
  },
  {
    icon: Layers,
    title: "Skill-Based Discovery",
    body: "Find jobs based on what you already know, not just job titles.",
  },
  {
    icon: RefreshCw,
    title: "Fresh Listings",
    body: "Job information is regularly re-checked and closed roles are removed.",
  },
  {
    icon: ShieldCheck,
    title: "Direct Applications",
    body: "Apply directly through official company career pages — no middleman.",
  },
  {
    icon: SlidersHorizontal,
    title: "Smart Filtering",
    body: "Narrow results by experience, domain, location and work mode in seconds.",
  },
  {
    icon: Search,
    title: "Built for Every Stage",
    body: "Internships and fresher roles through to senior and specialist positions.",
  },
];

function Home() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  const featured = useQuery({ queryKey: ["featured-jobs"], queryFn: () => listFeaturedJobs(6) });
  const stats = useQuery({ queryKey: ["platform-stats"], queryFn: getPlatformStats });

  const search = (q: string, loc = "") =>
    navigate({ to: "/jobs", search: { q, loc } });

  return (
    <>
      <section className="relative overflow-hidden border-b border-border bg-surface">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 h-80 bg-primary/5 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Many companies → one search → fresh jobs → official apply
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Find the Right Job.
              <br className="hidden sm:block" /> From the Right Company.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Discover fresh job opportunities from hundreds of companies, all in one place.
              Search by skills, role, experience, location, and more.
            </p>
          </div>

          <SearchBar
            className="mx-auto mt-10 max-w-4xl"
            size="lg"
            keyword={keyword}
            location={location}
            onKeywordChange={setKeyword}
            onLocationChange={setLocation}
            onSubmit={() => search(keyword, location)}
          />

          <div className="mx-auto mt-5 flex max-w-4xl flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-muted-foreground">Try:</span>
            {QUICK_SEARCHES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => search(q === "Fresher Jobs" ? "" : q, q === "Remote" ? "Remote" : "")}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Platform statistics" className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {[
              { label: "Companies tracked", value: stats.data?.companies ?? "—" },
              { label: "Jobs discovered", value: stats.data?.jobs ?? "—" },
              { label: "Skills covered", value: stats.data?.skills ?? "—" },
              { label: "Listing refresh", value: stats.data?.freshness ?? "—" },
            ].map((s) => (
              <div key={s.label}>
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            Sample values shown for this demo. These figures will come from the platform API.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Latest Opportunities
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Fresh opportunities discovered from company career pages.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/jobs" search={{ q: "", loc: "" }}>
              Browse all jobs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="mt-8">
          {featured.isLoading && <JobCardSkeletonList count={6} />}
          {featured.isError && <ErrorState onRetry={() => featured.refetch()} />}
          {featured.data && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {featured.data.map((job) => (
                <JobCard key={job.id} job={job} onViewDetails={setActiveJob} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Why JobScope is different
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            A discovery layer over official career pages — not another job board that sits
            between you and the employer.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {USPS.map((usp) => (
              <div
                key={usp.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-card transition-shadow duration-200 hover:shadow-card-hover"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <usp.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-foreground">{usp.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{usp.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-card sm:px-12">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Stop checking career pages one by one
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
            Search once, filter by what matters to you, and apply on the company's official
            website. No account needed to browse.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/jobs" search={{ q: "", loc: "" }}>
                Start searching
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/how-it-works">How it works</Link>
            </Button>
          </div>
        </div>
      </section>

      <JobDetailsModal
        job={activeJob}
        open={Boolean(activeJob)}
        onOpenChange={(open) => !open && setActiveJob(null)}
      />
    </>
  );
}

import { lazy, Suspense, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, ExternalLink, Minus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/search/SearchBar";
import { JobCard } from "@/components/jobs/JobCard";
import { JobCardSkeletonList, JobsErrorState } from "@/components/common/states";
import { AnimatedStat } from "@/components/common/AnimatedStat";
import { CompanyAvatar } from "@/components/jobs/badges";
import { getPlatformStats, listCompanies, listFeaturedJobs } from "@/services/jobService";
import type { Job } from "@/types";

const JobDetailsModal = lazy(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "JobScope — Find the right job from the right company" },
      {
        name: "description",
        content:
          "Discover fresh opportunities from company career pages, all in one place. Search by skills, role, experience, location and domain.",
      },
      { property: "og:title", content: "JobScope — Find the right job from the right company" },
      {
        property: "og:description",
        content: "One search across many company career pages. Fresh listings, official applications.",
      },
    ],
  }),
  component: Home,
});

const POPULAR = [
  { label: "Data Analyst", q: "Data Analyst", loc: "" },
  { label: "Python", q: "Python", loc: "" },
  { label: "SQL", q: "SQL", loc: "" },
  { label: "Software Developer", q: "Software Developer", loc: "" },
  { label: "Fresher", q: "Fresher", loc: "" },
  { label: "Remote", q: "", loc: "Remote" },
] as const;

const STEPS = [
  {
    no: "01",
    title: "Discover",
    body: "We check company career pages.",
  },
  {
    no: "02",
    title: "Collect",
    body: "Important job information is structured and organized.",
  },
  {
    no: "03",
    title: "Refresh",
    body: "Listings are regularly checked for changes and closed positions.",
  },
  {
    no: "04",
    title: "Apply",
    body: "You apply directly through the company's official website.",
  },
];

const TRADITIONAL = [
  "Check companies individually",
  "Search career pages manually",
  "Miss newly posted jobs",
  "Repeat the same process",
];

const JOBSCOPE = [
  "One search",
  "Multiple companies",
  "Skill-based discovery",
  "Fresh listings",
  "Official application links",
];

const formatCompanies = (value: number) => `${value.toLocaleString()}+`;
const formatJobs = (value: number) => `${Math.round(value / 1000)}K+`;
const formatSkills = (value: number) => `${value}+`;

function Home() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  const featured = useQuery({ queryKey: ["featured-jobs"], queryFn: () => listFeaturedJobs(6) });
  const stats = useQuery({ queryKey: ["platform-stats"], queryFn: getPlatformStats });
  const companies = useQuery({ queryKey: ["companies", ""], queryFn: () => listCompanies("") });

  const search = (q: string, loc = "") => navigate({ to: "/jobs", search: { q, loc } });

  return (
    <div className="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-surface" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.55]"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(70% 60% at 50% 30%, black, transparent)",
            WebkitMaskImage: "radial-gradient(70% 60% at 50% 30%, black, transparent)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-32 -z-10 h-96 bg-[radial-gradient(45rem_22rem_at_50%_50%,var(--color-accent),transparent)]"
        />

        <div className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Company career pages → one search → fresh opportunities → official apply
            </span>
            <h1 className="mt-7 text-4xl font-semibold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-[3.75rem]">
              Find the Right Job.
              <br />
              <span className="text-muted-foreground">From the Right Company.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
              Discover fresh opportunities from company career pages, all in one place. Search by skills, role,
              experience, location and domain.
            </p>
          </div>

          <div className="relative z-10 mx-auto mt-11 w-full max-w-4xl px-0 lg:w-[min(56rem,calc(100vw-12rem))] lg:py-14 xl:py-0">
            {/* <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[clamp(1rem,4%,2.5rem)] top-0 hidden rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-card lg:block xl:left-[clamp(-1.5rem,-2vw,-0.5rem)] xl:top-[-2rem]"
            >
              Data Analyst
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-[clamp(1rem,4%,2.5rem)] top-0 hidden rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-card lg:block xl:right-[clamp(-1rem,-1.5vw,-0.25rem)] xl:top-[-2.5rem]"
            >
              Python
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-[clamp(1.5rem,6%,3rem)] hidden rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-card lg:block xl:bottom-[-2.5rem]"
            >
              Hyderabad
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-[clamp(1.25rem,5%,2.5rem)] hidden items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-success shadow-card lg:inline-flex xl:bottom-[-2.75rem]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Posted today
            </span> */}

            <SearchBar
              size="lg"
              withLabels
              keyword={keyword}
              location={location}
              onKeywordChange={setKeyword}
              onLocationChange={setLocation}
              onSubmit={() => search(keyword, location)}
            />
            {/* <div className="relative z-20">
              <SearchBar
                size="lg"
                withLabels
                keyword={keyword}
                location={location}
                onKeywordChange={setKeyword}
                onLocationChange={setLocation}
                onSubmit={() => search(keyword, location)}
              />
            </div> */}
          </div>

          <div className="mx-auto mt-14 flex max-w-4xl flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Popular searches</span>
            {POPULAR.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => search(p.q, p.loc)}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all duration-200 hover:border-primary/40 hover:text-foreground"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section aria-label="Platform statistics" className="border-y border-border bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 divide-border sm:divide-x lg:grid-cols-4">
            {[
              { label: "Companies", target: 1600, format: formatCompanies },
              { label: "Job Opportunities", target: 10000, format: formatJobs },
              { label: "Skills", target: 100, format: formatSkills },
              { label: "Updates", text: stats.data?.freshness ?? "Daily" },
            ].map((s) => (
              <div key={s.label} className="px-2 py-8 text-center sm:px-6 sm:py-10">
                <AnimatedStat target={s.target} format={s.format} text={s.text} />
                <dt className="mt-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {s.label}
                </dt>
              </div>
            ))}
          </dl>
          <p className="pb-6 text-center text-xs text-muted-foreground">
            Sample values for this demo — these figures will come from the platform API.
          </p>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">How JobScope Works</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A discovery layer over official career pages — from finding a listing to applying on the employer's own
            website.
          </p>
        </div>

        <ol className="relative mt-12 grid gap-8 md:grid-cols-4 md:gap-6">
          <span
            aria-hidden="true"
            className="absolute left-[1.1rem] top-2 hidden h-[calc(100%-1rem)] w-px bg-border sm:block md:left-0 md:top-[1.15rem] md:h-px md:w-full"
          />
          {STEPS.map((s) => (
            <li key={s.no} className="relative pl-12 sm:pl-14 md:pl-0">
              <span className="absolute left-0 top-0 grid h-9 w-9 place-items-center rounded-full border border-border bg-background text-xs font-semibold text-primary shadow-card md:relative md:mb-5">
                {s.no}
              </span>
              <h3 className="text-base font-semibold text-foreground md:mt-0">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FRESH OPPORTUNITIES */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Fresh Opportunities</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Recently discovered opportunities from company career pages.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/jobs" search={{ q: "", loc: "" }}>
                Browse all jobs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-10">
            {featured.isLoading && <JobCardSkeletonList count={6} />}
            {featured.isError && <JobsErrorState onRetry={() => featured.refetch()} />}
            {featured.data && (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {featured.data.map((job) => (
                  <JobCard key={job.id} job={job} onViewDetails={setActiveJob} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* COMPANIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Explore Companies</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Opportunities discovered from career pages across well-known employers.
            </p>
          </div>
          <Button asChild variant="ghost">
            <Link to="/companies">
              View All Companies
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(companies.data ?? []).slice(0, 8).map((c) => (
            <Link
              key={c.id}
              to="/companies/$company"
              params={{ company: c.id }}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <CompanyAvatar label={c.logo} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">{c.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{c.activeJobsCount} open roles</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* DIFFERENTIATION */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              Stop Checking Hundreds of Career Pages.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Instead of visiting company career pages one by one, discover opportunities from multiple companies
              through one search.
            </p>
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-background p-6">
              <h3 className="text-sm font-semibold text-muted-foreground">Traditional search</h3>
              <ul className="mt-5 space-y-3">
                {TRADITIONAL.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-primary/25 bg-card p-6 shadow-card">
              <h3 className="text-sm font-semibold text-foreground">JobScope</h3>
              <ul className="mt-5 space-y-3">
                {JOBSCOPE.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-sm text-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* OFFICIAL APPLY */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl border border-border bg-card px-6 py-12 shadow-card sm:px-12 lg:grid-cols-[auto_minmax(0,1fr)]">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <ExternalLink className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              Apply Directly. No Middleman.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              JobScope helps you discover opportunities. When you're ready to apply, you're taken directly to the
              company's official career or application page.
            </p>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border bg-surface px-6 py-16 text-center sm:px-12">
          <h2 className="mx-auto max-w-2xl text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
            Your Next Opportunity
            <br className="hidden sm:block" /> Could Be One Search Away.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Search opportunities across multiple companies based on your skills, experience, location and goals.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to="/jobs" search={{ q: "", loc: "" }}>
                Explore Jobs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/companies">
                Explore Companies
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {activeJob && (
        <Suspense fallback={null}>
          <JobDetailsModal job={activeJob} open onOpenChange={(open) => !open && setActiveJob(null)} />
        </Suspense>
      )}
    </div>
  );
}

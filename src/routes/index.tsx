import { lazy, Suspense, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Check,
  Clock,
  IndianRupee,
  Languages,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/search/SearchBar";
import { JobCard } from "@/components/jobs/JobCard";
import { JobCardSkeletonList, JobsErrorState } from "@/components/common/states";
import { CompanyAvatar } from "@/components/jobs/badges";
import { listCompanies, listFeaturedJobs } from "@/services/jobService";
import { CONTACT } from "@/config/contact";
import { cn } from "@/lib/utils";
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
      { title: "JobsScope | Jobs from verified employers, matched to you" },
      {
        name: "description",
        content:
          "JobsScope connects job seekers with verified employers. Clear salaries, fresh listings that expire on time, and direct applications.",
      },
      { property: "og:title", content: "JobsScope | Jobs from verified employers, matched to you" },
      {
        property: "og:description",
        content: "Verified employers, clear salaries, fresh listings. Find your next job on JobsScope.",
      },
      { property: "og:url", content: "https://jobsscope.in/" },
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

type Audience = "seekers" | "employers";

const STEPS: Record<Audience, { title: string; body: string }[]> = {
  seekers: [
    { title: "Create your profile", body: "Add your skills, experience and the kind of role you want." },
    { title: "See matched jobs", body: "Get roles that fit you, with a short note on why each one matches." },
    { title: "Apply in one click", body: "Apply directly to verified employers. No middlemen, no spam." },
    { title: "Track every application", body: "See when your application is viewed, shortlisted or closed." },
  ],
  employers: [
    { title: "Verify your company", body: "A quick check so candidates know your listings are genuine." },
    { title: "Post a job", body: "Add the role, salary range and deadline in a few minutes." },
    { title: "Review candidates", body: "Shortlist, reject or move people forward from one simple pipeline." },
    { title: "Hire faster", body: "Responsive employers rank higher, so good candidates find you first." },
  ],
};

const PROMISES = [
  {
    icon: BadgeCheck,
    title: "Verified employers only",
    body: "Every company is checked before it can post. No fake listings, no consultancies posing as employers.",
  },
  {
    icon: Clock,
    title: "No stale jobs",
    body: "Listings close on their deadline, or automatically after 30 days. What you see is actually open.",
  },
  {
    icon: IndianRupee,
    title: "Salary upfront",
    body: "Employers share a salary range with every job, so you know before you apply.",
  },
  {
    icon: Sparkles,
    title: "Why this match",
    body: "Each recommended job explains which of your skills and preferences it fits.",
  },
  {
    icon: ShieldCheck,
    title: "Responsive recruiters",
    body: "Employers who reply on time get a responsiveness badge. Ghosting is visible.",
  },
  {
    icon: Languages,
    title: "Hindi and English",
    body: "Built for India, with support for Hindi and Hinglish on the way.",
  },
];

function Home() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [audience, setAudience] = useState<Audience>("seekers");

  const featured = useQuery({ queryKey: ["featured-jobs"], queryFn: () => listFeaturedJobs(6) });
  const companies = useQuery({ queryKey: ["companies", ""], queryFn: () => listCompanies("") });

  const search = (q: string, loc = "") => navigate({ to: "/jobs", search: { q, loc } });

  return (
    <div className="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-surface" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-50"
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
              <BadgeCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Verified employers · Clear salaries · Fresh listings
            </span>
            <h1 className="mt-7 text-4xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-[3.75rem]">
              Your next job,
              <br />
              <span className="text-primary">matched to you.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
              JobsScope connects job seekers with verified employers across India. Search by skill, role or city and
              apply directly, without the spam.
            </p>
          </div>

          <div className="relative z-10 mx-auto mt-11 w-full max-w-4xl">
            <SearchBar
              size="lg"
              withLabels
              keyword={keyword}
              location={location}
              onKeywordChange={setKeyword}
              onLocationChange={setLocation}
              onSubmit={() => search(keyword, location)}
            />
          </div>

          <div className="mx-auto mt-8 flex max-w-4xl flex-wrap items-center justify-center gap-2">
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

          <div className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-2">
            <Link
              to="/jobs"
              search={{ q: "", loc: "" }}
              className="group flex items-center gap-4 rounded-2xl border border-border bg-background p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">I'm looking for a job</span>
                <span className="block text-xs text-muted-foreground">Browse open roles from verified companies</span>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <a
              href="#employers"
              className="group flex items-center gap-4 rounded-2xl border border-border bg-background p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">I'm hiring</span>
                <span className="block text-xs text-muted-foreground">Post jobs and reach the right candidates</span>
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">How JobsScope works</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Simple for job seekers, simple for employers.
            </p>
          </div>
          <div role="tablist" aria-label="Choose audience" className="inline-flex rounded-full border border-border bg-surface p-1">
            {(
              [
                { id: "seekers", label: "For job seekers" },
                { id: "employers", label: "For employers" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={audience === tab.id}
                onClick={() => setAudience(tab.id)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  audience === tab.id
                    ? "bg-background text-foreground shadow-card"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS[audience].map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-5 text-base font-semibold text-foreground">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FRESH JOBS */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Fresh jobs</h2>
              <p className="mt-3 text-sm text-muted-foreground">Recently posted roles. Every listing has an expiry date.</p>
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

      {/* WHY JOBSSCOPE */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
            Job search, without the usual frustrations.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Fake listings, hidden salaries and recruiters who never reply. We built JobsScope to fix exactly that.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROMISES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-base font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* COMPANIES */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Companies hiring</h2>
              <p className="mt-3 text-sm text-muted-foreground">Explore employers and their open roles.</p>
            </div>
            <Button asChild variant="ghost">
              <Link to="/companies">
                View all companies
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
        </div>
      </section>

      {/* FOR EMPLOYERS */}
      <section id="employers" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 overflow-hidden rounded-3xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1 text-xs font-medium">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              For employers
            </span>
            <h2 className="mt-5 text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
              Hire from candidates who actually want the role.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-primary-foreground/80">
              Post verified jobs, review applicants in one simple pipeline, and build a reputation as a responsive
              employer. Early employers get free job posts during launch.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" variant="secondary">
                <a href={`mailto:${CONTACT.email}?subject=Hiring%20on%20JobsScope`}>
                  Talk to us about hiring
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
          <ul className="space-y-3">
            {[
              "Verified company badge on every listing",
              "Salary range and deadline on each job",
              "Shortlist, reject or move candidates forward",
              "Responsiveness badge for employers who reply",
              "Free job posts for early employers",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-xl bg-primary-foreground/10 px-4 py-3 text-sm">
                <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border bg-surface px-6 py-16 text-center sm:px-12">
          <h2 className="mx-auto max-w-2xl text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
            Your next opportunity is one search away.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Search by skill, experience, city and work mode. Apply to verified employers in minutes.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to="/jobs" search={{ q: "", loc: "" }}>
                Explore jobs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/companies">
                Explore companies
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

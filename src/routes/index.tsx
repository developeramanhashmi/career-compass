import { lazy, Suspense, useEffect, useState } from "react";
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
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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

const ROLES = ["Data Analyst", "Developer", "Designer", "Fresher", "Marketer", "Product Manager"];

const MARQUEE_TOP = [
  "Data Analyst · Bengaluru",
  "React Developer · Remote",
  "Python Intern · Pune",
  "UI/UX Designer · Mumbai",
  "Business Analyst · Gurugram",
  "Java Developer · Hyderabad",
  "Digital Marketing · Delhi",
  "SQL Developer · Chennai",
];

const MARQUEE_BOTTOM = [
  "Verified employer",
  "Salary shown",
  "Posted today",
  "Remote friendly",
  "Fresher friendly",
  "Closes in 5 days",
  "Hybrid",
  "Immediate joining",
];

const HERO_CARDS = [
  { title: "Data Analyst", company: "Finlytics", meta: "Bengaluru · ₹6–9 LPA", tag: "92% match", pos: "left-0 top-6", delay: "0s" },
  { title: "Frontend Developer", company: "Cloudnest", meta: "Remote · ₹10–14 LPA", tag: "Posted today", pos: "right-0 top-36", delay: "1.5s" },
  { title: "Product Design Intern", company: "Pixelyard", meta: "Pune · ₹25k/month", tag: "Verified", pos: "left-10 bottom-4", delay: "3s" },
];

const HERO_CSS = `
@keyframes js-blob { 0%,100% { transform: translate(0,0) scale(1); } 33% { transform: translate(40px,-30px) scale(1.08); } 66% { transform: translate(-30px,25px) scale(0.95); } }
@keyframes js-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
@keyframes js-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes js-word { from { opacity: 0; transform: translateY(0.4em); filter: blur(4px); } to { opacity: 1; transform: translateY(0); filter: blur(0); } }
@keyframes js-shine { from { background-position: 0% 50%; } to { background-position: 200% 50%; } }
.js-blob { animation: js-blob 18s ease-in-out infinite; }
.js-float { animation: js-float 6s ease-in-out infinite; }
.js-marquee { animation: js-marquee 40s linear infinite; }
.js-marquee-rev { animation: js-marquee 48s linear infinite reverse; }
.js-word { display: inline-block; animation: js-word 0.6s cubic-bezier(.2,.8,.2,1) both; }
.js-shine { background-size: 200% auto; animation: js-shine 6s linear infinite; }
.js-marquee-wrap:hover .js-marquee, .js-marquee-wrap:hover .js-marquee-rev { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .js-blob, .js-float, .js-marquee, .js-marquee-rev, .js-word, .js-shine { animation: none !important; }
}
`;

function Marquee({ items, reverse = false }: { items: readonly string[]; reverse?: boolean }) {
  const loop = [...items, ...items];
  return (
    <div className="js-marquee-wrap relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <div className={cn("flex w-max gap-3", reverse ? "js-marquee-rev" : "js-marquee")}>
        {loop.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 backdrop-blur"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-highlight" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function Home() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [audience, setAudience] = useState<Audience>("seekers");
  const [roleIndex, setRoleIndex] = useState(0);

  const featured = useQuery({ queryKey: ["featured-jobs"], queryFn: () => listFeaturedJobs(6) });
  const companies = useQuery({ queryKey: ["companies", ""], queryFn: () => listCompanies("") });

  useEffect(() => {
    const id = window.setInterval(() => setRoleIndex((i) => (i + 1) % ROLES.length), 2400);
    return () => window.clearInterval(id);
  }, []);

  const search = (q: string, loc = "") => navigate({ to: "/jobs", search: { q, loc } });

  return (
    <div className="home-page">
      <style>{HERO_CSS}</style>

      {/* HERO */}
      <section className="relative -mt-20 overflow-hidden bg-[oklch(0.2_0.06_258)] pt-20 text-white sm:-mt-[92px] sm:pt-[92px]">
        {/* animated background */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="js-blob absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[oklch(0.55_0.15_255)] opacity-40 blur-3xl" />
          <div className="js-blob absolute -right-24 top-20 h-[26rem] w-[26rem] rounded-full bg-[oklch(0.65_0.13_188)] opacity-35 blur-3xl [animation-delay:-6s]" />
          <div className="js-blob absolute bottom-[-10rem] left-1/3 h-[24rem] w-[24rem] rounded-full bg-[oklch(0.5_0.18_290)] opacity-25 blur-3xl [animation-delay:-12s]" />
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
              backgroundSize: "56px 56px",
              maskImage: "radial-gradient(80% 70% at 50% 40%, black, transparent)",
              WebkitMaskImage: "radial-gradient(80% 70% at 50% 40%, black, transparent)",
            }}
          />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-10 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:pb-14">
          {/* left */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/80 backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-highlight opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-highlight" />
              </span>
              New jobs from verified employers, every day
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Find your dream job as a
              <br />
              <span
                key={roleIndex}
                className="js-word js-shine bg-gradient-to-r from-[oklch(0.8_0.12_188)] via-[oklch(0.85_0.1_230)] to-[oklch(0.8_0.12_188)] bg-clip-text text-transparent"
              >
                {ROLES[roleIndex]}
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Verified companies, salary upfront, and listings that never go stale. Search once, apply directly.
            </p>

            {/* search */}
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                search(keyword, location);
              }}
              className="mt-8 flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/95 p-2 shadow-2xl shadow-black/30 sm:flex-row sm:items-center sm:rounded-full"
            >
              <label className="flex flex-1 items-center gap-3 rounded-full px-4 py-2.5">
                <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="sr-only">Job title or skill</span>
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Job title, skill or company"
                  className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              </label>
              <span aria-hidden="true" className="hidden h-8 w-px bg-border sm:block" />
              <label className="flex flex-1 items-center gap-3 rounded-full px-4 py-2.5">
                <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="sr-only">Location</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or Remote"
                  className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.98] sm:rounded-full"
              >
                Search jobs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-white/50">Trending:</span>
              {POPULAR.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => search(p.q, p.loc)}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/75 transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/jobs"
                search={{ q: "", loc: "" }}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-primary transition-transform hover:scale-[1.02]"
              >
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                I'm looking for a job
              </Link>
              <a
                href="#employers"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                I'm hiring
              </a>
            </div>
          </div>

          {/* right: floating cards */}
          <div aria-hidden="true" className="relative hidden h-[26rem] lg:block">
            <div className="absolute inset-8 rounded-[2rem] border border-white/10 bg-white/[0.03]" />
            {HERO_CARDS.map((c) => (
              <div
                key={c.title}
                className={cn(
                  "js-float absolute w-72 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl shadow-black/20 backdrop-blur-xl",
                  c.pos,
                )}
                style={{ animationDelay: c.delay }}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sm font-bold text-primary">
                    {c.company.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{c.title}</p>
                    <p className="flex items-center gap-1 truncate text-xs text-white/60">
                      {c.company}
                      <BadgeCheck className="h-3.5 w-3.5 text-highlight" />
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-white/70">{c.meta}</span>
                  <span className="rounded-full bg-highlight/20 px-2 py-0.5 text-[11px] font-semibold text-[oklch(0.85_0.1_188)]">
                    {c.tag}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* moving strips */}
        <div className="relative space-y-3 border-t border-white/10 py-6">
          <Marquee items={MARQUEE_TOP} />
          <Marquee items={MARQUEE_BOTTOM} reverse />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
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
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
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
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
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
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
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
      <section id="employers" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-16 sm:px-6 lg:px-8">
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

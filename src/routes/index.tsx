import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Gift,
  GraduationCap,
  IndianRupee,
  Megaphone,
  MapPin,
  Palette,
  Rocket,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/components/jobs/JobCard";
import { JobCardSkeletonList, JobsErrorState } from "@/components/common/states";
import { CompanyAvatar } from "@/components/jobs/badges";
import { listCompanies, listFeaturedJobs, listJobs } from "@/services/jobService";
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
      { title: "JobsScope | Jobs from verified employers" },
      {
        name: "description",
        content:
          "JobsScope connects job seekers with verified employers across India. Free for job seekers, clear salaries and fresh listings.",
      },
      { property: "og:title", content: "JobsScope | Jobs from verified employers" },
      {
        property: "og:description",
        content: "Verified employers, clear salaries, fresh listings. Free for job seekers.",
      },
      { property: "og:url", content: "https://jobsscope.in/" },
    ],
  }),
  component: Home,
});

/* ---------------------------------- data ---------------------------------- */

const POPULAR = [
  { label: "Data Analyst", q: "Data Analyst", loc: "" },
  { label: "Python", q: "Python", loc: "" },
  { label: "Software Developer", q: "Software Developer", loc: "" },
  { label: "Fresher", q: "Fresher", loc: "" },
  { label: "Remote", q: "", loc: "Remote" },
] as const;

type Slide = {
  id: string;
  eyebrow: string;
  title: string;
  highlight: string;
  subtitle: string;
  theme: { bg: string; accent: string; chip: string };
  points: { icon: typeof BadgeCheck; title: string; body: string }[];
  cta: { label: string; kind: "jobs" | "employers"; q?: string };
  notice: string;
};

const SLIDES: Slide[] = [
  {
    id: "verified",
    eyebrow: "Welcome to JobsScope",
    title: "Jobs from",
    highlight: "Verified Employers",
    subtitle: "Search once. Apply directly to the company.",
    theme: {
      bg: "from-[oklch(0.3_0.1_258)] to-[oklch(0.22_0.07_260)]",
      accent: "text-[oklch(0.82_0.12_188)]",
      chip: "bg-[oklch(0.82_0.12_188)] text-[oklch(0.22_0.07_260)]",
    },
    points: [
      { icon: BadgeCheck, title: "Every company verified", body: "We check each employer before they can post." },
      { icon: IndianRupee, title: "Salary shown upfront", body: "Know the pay range before you apply." },
      { icon: Clock, title: "No stale listings", body: "Jobs close on their deadline or after 30 days." },
    ],
    cta: { label: "Explore jobs", kind: "jobs" },
    notice: "Fresh jobs are added every day.",
  },
  {
    id: "free",
    eyebrow: "Important notice",
    title: "JobsScope is",
    highlight: "FREE for Job Seekers",
    subtitle: "We never charge you for applying or getting a job.",
    theme: {
      bg: "from-[oklch(0.45_0.13_45)] to-[oklch(0.32_0.1_35)]",
      accent: "text-[oklch(0.9_0.12_85)]",
      chip: "bg-[oklch(0.9_0.12_85)] text-[oklch(0.3_0.1_35)]",
    },
    points: [
      { icon: Gift, title: "Zero fees, always", body: "Searching and applying is completely free." },
      { icon: Users, title: "No agents involved", body: "You deal directly with the hiring company." },
      { icon: ShieldAlert, title: "Beware of fraud", body: "Never pay anyone who promises a job in our name." },
    ],
    cta: { label: "Start searching", kind: "jobs" },
    notice: "JobsScope will never ask you for money.",
  },
  {
    id: "freshers",
    eyebrow: "Freshers & interns",
    title: "Your first job",
    highlight: "starts here",
    subtitle: "Internships and entry-level roles from real companies.",
    theme: {
      bg: "from-[oklch(0.42_0.1_190)] to-[oklch(0.28_0.07_210)]",
      accent: "text-[oklch(0.9_0.1_150)]",
      chip: "bg-[oklch(0.9_0.1_150)] text-[oklch(0.28_0.07_210)]",
    },
    points: [
      { icon: GraduationCap, title: "Fresher-friendly roles", body: "Filter jobs that need 0–1 years of experience." },
      { icon: Sparkles, title: "Skill-based search", body: "Search by Python, SQL, Excel, design and more." },
      { icon: MapPin, title: "Remote or near you", body: "Find roles in your city or work from home." },
    ],
    cta: { label: "See fresher jobs", kind: "jobs", q: "Fresher" },
    notice: "No experience? No problem.",
  },
  {
    id: "employers",
    eyebrow: "For employers",
    title: "Hiring? Post jobs",
    highlight: "free during launch",
    subtitle: "Reach job seekers who actually want the role.",
    theme: {
      bg: "from-[oklch(0.38_0.14_290)] to-[oklch(0.25_0.09_280)]",
      accent: "text-[oklch(0.85_0.1_320)]",
      chip: "bg-[oklch(0.85_0.1_320)] text-[oklch(0.25_0.09_280)]",
    },
    points: [
      { icon: Building2, title: "Verified company badge", body: "Stand out as a genuine employer." },
      { icon: Rocket, title: "Simple hiring pipeline", body: "Shortlist and move candidates forward easily." },
      { icon: ShieldCheck, title: "Responsiveness badge", body: "Reply on time and rank higher." },
    ],
    cta: { label: "Talk to us", kind: "employers" },
    notice: "Early employers get free job posts.",
  },
];

const CATEGORIES = [
  { label: "Software & IT", q: "Developer", icon: Code2, tint: "bg-[oklch(0.95_0.04_255)] text-[oklch(0.4_0.13_255)]" },
  { label: "Data & Analytics", q: "Data", icon: BarChart3, tint: "bg-[oklch(0.95_0.05_188)] text-[oklch(0.42_0.1_195)]" },
  { label: "Design", q: "Design", icon: Palette, tint: "bg-[oklch(0.95_0.05_320)] text-[oklch(0.45_0.15_330)]" },
  { label: "Marketing", q: "Marketing", icon: Megaphone, tint: "bg-[oklch(0.96_0.05_60)] text-[oklch(0.5_0.14_50)]" },
  { label: "Sales", q: "Sales", icon: TrendingUp, tint: "bg-[oklch(0.95_0.05_150)] text-[oklch(0.45_0.12_155)]" },
  { label: "Finance", q: "Finance", icon: Wallet, tint: "bg-[oklch(0.96_0.05_90)] text-[oklch(0.48_0.11_80)]" },
  { label: "HR & Operations", q: "HR", icon: Users, tint: "bg-[oklch(0.95_0.04_290)] text-[oklch(0.45_0.14_290)]" },
  { label: "Internships", q: "Intern", icon: GraduationCap, tint: "bg-[oklch(0.95_0.05_20)] text-[oklch(0.5_0.17_25)]" },
];

type Audience = "seekers" | "employers";

const STEPS: Record<Audience, { title: string; body: string }[]> = {
  seekers: [
    { title: "Search", body: "Type a skill, role or city." },
    { title: "Compare", body: "See salary, location and deadline at a glance." },
    { title: "Apply", body: "Apply directly to the verified employer." },
    { title: "Track", body: "Follow your applications in one place." },
  ],
  employers: [
    { title: "Verify", body: "A quick check of your company." },
    { title: "Post", body: "Add role, salary range and deadline." },
    { title: "Review", body: "Shortlist candidates in one pipeline." },
    { title: "Hire", body: "Responsive employers rank higher." },
  ],
};

const PROMISES = [
  { icon: BadgeCheck, title: "Verified employers only", body: "No fake listings, no consultancies posing as employers.", tint: "bg-[oklch(0.95_0.04_255)] text-[oklch(0.4_0.13_255)]" },
  { icon: Clock, title: "No stale jobs", body: "Listings close on time, so what you see is actually open.", tint: "bg-[oklch(0.95_0.05_188)] text-[oklch(0.42_0.1_195)]" },
  { icon: IndianRupee, title: "Salary upfront", body: "Every job shows a pay range before you apply.", tint: "bg-[oklch(0.96_0.05_90)] text-[oklch(0.48_0.11_80)]" },
  { icon: ShieldCheck, title: "Responsive recruiters", body: "Employers who reply on time earn a visible badge.", tint: "bg-[oklch(0.95_0.05_150)] text-[oklch(0.45_0.12_155)]" },
];

const CSS = `
@keyframes js-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes js-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes js-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes js-spin { to { transform: rotate(360deg); } }
.js-in { animation: js-in .6s cubic-bezier(.2,.8,.2,1) both; }
.js-progress { transform-origin: left; animation: js-progress 6s linear both; }
.js-marquee { animation: js-marquee 35s linear infinite; }
.js-marquee-wrap:hover .js-marquee { animation-play-state: paused; }
.js-spin { animation: js-spin 40s linear infinite; }
@media (prefers-reduced-motion: reduce) { .js-in, .js-progress, .js-marquee, .js-spin { animation: none !important; } }
`;

const SLIDE_MS = 6000;

/* ------------------------------- components ------------------------------- */

function SlideCard({ slide, onCta }: { slide: Slide; onCta: (s: Slide) => void }) {
  return (
    <div
      key={slide.id}
      className={cn(
        "relative h-full overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white shadow-2xl shadow-black/20 sm:p-10",
        slide.theme.bg,
      )}
    >
      {/* decoration */}
      <div aria-hidden="true" className="js-spin pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border-[28px] border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-6 top-6 h-16 w-24 opacity-40"
        style={{ backgroundImage: "radial-gradient(white 1.5px, transparent 1.5px)", backgroundSize: "12px 12px" }}
      />

      <div className="relative grid h-full gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div className="js-in">
          <span className={cn("inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider", slide.theme.chip)}>
            {slide.eyebrow}
          </span>
          <h2 className="mt-5 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl xl:text-5xl">
            {slide.title}
            <br />
            <span className={slide.theme.accent}>{slide.highlight}</span>
          </h2>
          <span aria-hidden="true" className="mt-5 block h-1 w-16 rounded-full bg-white/70" />
          <p className="mt-4 max-w-md text-base text-white/80 sm:text-lg">{slide.subtitle}</p>
          <button
            type="button"
            onClick={() => onCta(slide)}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[oklch(0.25_0.07_260)] shadow-lg transition-transform hover:scale-[1.03]"
          >
            {slide.cta.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="hidden space-y-3 sm:block">
          {slide.points.map((p, i) => (
            <div
              key={p.title}
              className="js-in flex items-start gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur"
              style={{ animationDelay: `${0.12 * (i + 1)}s` }}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[oklch(0.3_0.1_258)]">
                <p.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-base font-bold">{p.title}</span>
                <span className="block text-sm text-white/75">{p.body}</span>
              </span>
            </div>
          ))}
          <div className="js-in flex items-center gap-3 rounded-2xl bg-black/25 px-4 py-3 text-sm" style={{ animationDelay: ".5s" }}>
            <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
            {slide.notice}
          </div>
        </div>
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
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const featured = useQuery({ queryKey: ["featured-jobs"], queryFn: () => listFeaturedJobs(6) });
  const companies = useQuery({ queryKey: ["companies", ""], queryFn: () => listCompanies("") });
  const allJobs = useQuery({ queryKey: ["jobs-count"], queryFn: () => listJobs({ pageSize: 1 }) });

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => setSlide((s) => (s + 1) % SLIDES.length), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [slide, paused]);

  const go = (dir: number) => setSlide((s) => (s + dir + SLIDES.length) % SLIDES.length);
  const search = (q: string, loc = "") => navigate({ to: "/jobs", search: { q, loc } });
  const onCta = (s: Slide) => {
    if (s.cta.kind === "employers") {
      document.getElementById("employers")?.scrollIntoView({ behavior: "smooth" });
    } else {
      search(s.cta.q ?? "");
    }
  };

  const stats = [
    { icon: Briefcase, value: allJobs.data ? String(allJobs.data.total) : "–", label: "Open jobs right now" },
    { icon: Building2, value: companies.data ? String(companies.data.length) : "–", label: "Companies hiring" },
    { icon: Clock, value: "Daily", label: "New jobs added" },
    { icon: Gift, value: "₹0", label: "Fees for job seekers" },
  ];

  return (
    <div className="home-page">
      <style>{CSS}</style>

      {/* =============================== HERO =============================== */}
      <section className="relative -mt-20 overflow-hidden bg-[oklch(0.97_0.015_250)] pt-20 sm:-mt-[92px] sm:pt-[92px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(40rem 20rem at 10% 10%, oklch(0.9 0.06 255 / .6), transparent), radial-gradient(35rem 20rem at 90% 30%, oklch(0.92 0.06 188 / .6), transparent)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div
            className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {/* main banner */}
            <div className="relative min-h-[420px] sm:min-h-[440px]" aria-roledescription="carousel" aria-label="Highlights">
              <SlideCard key={SLIDES[slide].id} slide={SLIDES[slide]} onCta={onCta} />
              {/* progress */}
              <div className="absolute inset-x-6 bottom-4 flex gap-1.5 sm:inset-x-10">
                {SLIDES.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Go to slide ${i + 1}`}
                    onClick={() => setSlide(i)}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
                  >
                    {i === slide && (
                      <span
                        key={`${slide}-${paused}`}
                        className={cn("block h-full w-full rounded-full bg-white", !paused && "js-progress")}
                      />
                    )}
                    {i < slide && <span className="block h-full w-full rounded-full bg-white/70" />}
                  </button>
                ))}
              </div>
            </div>

            {/* thumbnails */}
            <div className="hidden flex-col gap-3 lg:flex">
              {SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlide(i)}
                  className={cn(
                    "group relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-br p-3 text-left text-white transition-all",
                    s.theme.bg,
                    i === slide ? "ring-4 ring-[oklch(0.64_0.12_188)] ring-offset-2" : "opacity-70 hover:opacity-100",
                  )}
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-white/70">{s.eyebrow}</span>
                  <span className="mt-1 block text-sm font-bold leading-tight">
                    {s.title} <span className={s.theme.accent}>{s.highlight}</span>
                  </span>
                </button>
              ))}
              <div className="flex items-center justify-center gap-3 pt-1">
                <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="grid h-9 w-9 place-items-center rounded-full border border-border bg-background shadow-card hover:bg-secondary">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-muted-foreground">
                  {slide + 1} / {SLIDES.length}
                </span>
                <button type="button" onClick={() => go(1)} aria-label="Next slide" className="grid h-9 w-9 place-items-center rounded-full border border-border bg-background shadow-card hover:bg-secondary">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* search card */}
          <div className="relative z-10 mx-auto -mt-2 max-w-5xl pt-6">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                search(keyword, location);
              }}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-background p-2 shadow-card-hover sm:flex-row sm:items-center sm:rounded-full"
            >
              <label className="flex flex-1 items-center gap-3 px-4 py-2.5">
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
              <label className="flex flex-1 items-center gap-3 px-4 py-2.5">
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
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3 text-sm font-bold text-primary-foreground transition-transform hover:scale-[1.02] sm:rounded-full"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Search
              </button>
            </form>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">Trending:</span>
              {POPULAR.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => search(p.q, p.loc)}
                  className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* stats */}
          <dl className="relative mt-8 grid grid-cols-2 gap-3 pb-12 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4 shadow-card sm:p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-[oklch(0.64_0.12_188)]/40 bg-accent text-accent-foreground">
                  <s.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dd className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{s.value}</dd>
                  <dt className="truncate text-xs font-semibold text-muted-foreground sm:text-sm">{s.label}</dt>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ============================ CATEGORIES ============================ */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHead title="Browse by category" subtitle="Jump straight to the kind of work you want." />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => search(c.q)}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-card-hover"
            >
              <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-110", c.tint)}>
                <c.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-foreground">{c.label}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
                  View jobs <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ============================ FRESH JOBS ============================ */}
      <section className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHead
            title="Fresh jobs"
            subtitle="Recently posted roles. Every listing has an expiry date."
            action={
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/jobs" search={{ q: "", loc: "" }}>
                  Browse all jobs <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            }
          />
          <div className="mt-8">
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

      {/* =========================== HOW IT WORKS =========================== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.3_0.1_258)] to-[oklch(0.22_0.07_260)] p-6 text-white sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">How JobsScope works</h2>
              <p className="mt-2 text-sm text-white/70">Four simple steps, for both sides.</p>
            </div>
            <div role="tablist" aria-label="Choose audience" className="inline-flex rounded-full bg-white/10 p-1">
              {(
                [
                  { id: "seekers", label: "Job seekers" },
                  { id: "employers", label: "Employers" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={audience === tab.id}
                  onClick={() => setAudience(tab.id)}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                    audience === tab.id ? "bg-white text-[oklch(0.25_0.07_260)]" : "text-white/75 hover:text-white",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <ol key={audience} className="relative mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <span aria-hidden="true" className="absolute left-6 right-6 top-6 hidden h-px border-t border-dashed border-white/30 lg:block" />
            {STEPS[audience].map((s, i) => (
              <li key={s.title} className="js-in relative" style={{ animationDelay: `${i * 0.1}s` }}>
                <span className="relative grid h-12 w-12 place-items-center rounded-full bg-[oklch(0.82_0.12_188)] text-lg font-extrabold text-[oklch(0.22_0.07_260)] ring-8 ring-[oklch(0.27_0.09_259)]">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-white/70">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ========================== WHY JOBSSCOPE ========================== */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <SectionHead title="Why job seekers choose JobsScope" subtitle="Built to fix fake listings, hidden salaries and ghosting." />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map((p) => (
            <div key={p.title} className="rounded-2xl border border-border bg-card p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-card-hover">
              <span className={cn("grid h-12 w-12 place-items-center rounded-xl", p.tint)}>
                <p.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-base font-bold text-foreground">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
            </div>
          ))}
        </div>

        {/* safety band */}
        <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-[oklch(0.85_0.1_60)] bg-[oklch(0.97_0.03_75)] p-5 sm:flex-row sm:items-center">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[oklch(0.7_0.16_55)] text-white">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="text-sm text-[oklch(0.35_0.06_55)]">
            <span className="font-bold">Stay safe:</span> JobsScope never asks for money to apply or get a job. If anyone
            asks you to pay in our name, do not pay and report it to{" "}
            <a href={`mailto:${CONTACT.email}`} className="font-semibold underline">
              {CONTACT.email}
            </a>
            .
          </p>
        </div>
      </section>

      {/* ============================ COMPANIES ============================ */}
      <section className="border-y border-border bg-surface py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHead
            title="Companies hiring on JobsScope"
            action={
              <Button asChild variant="ghost" className="rounded-full">
                <Link to="/companies">
                  View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            }
          />
        </div>
        <div className="js-marquee-wrap mt-8 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div className="js-marquee flex w-max gap-4 px-4">
            {[...(companies.data ?? []), ...(companies.data ?? [])].map((c, i) => (
              <Link
                key={`${c.id}-${i}`}
                to="/companies/$company"
                params={{ company: c.id }}
                className="flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <CompanyAvatar label={c.logo} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-foreground">{c.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{c.activeJobsCount} open roles</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =========================== FOR EMPLOYERS =========================== */}
      <section id="employers" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.38_0.14_290)] to-[oklch(0.25_0.09_280)] p-8 text-white sm:p-10">
            <div aria-hidden="true" className="js-spin absolute -bottom-20 -right-20 h-64 w-64 rounded-full border-[24px] border-white/10" />
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> For employers
            </span>
            <h2 className="mt-5 text-2xl font-extrabold leading-tight sm:text-3xl">Hire people who actually want the role.</h2>
            <ul className="mt-6 space-y-2.5">
              {["Verified company badge", "Salary and deadline on each job", "Simple candidate pipeline", "Free job posts during launch"].map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-sm text-white/85">
                  <Check className="h-4 w-4 shrink-0 text-[oklch(0.85_0.1_320)]" aria-hidden="true" /> {t}
                </li>
              ))}
            </ul>
            <a
              href={`mailto:${CONTACT.email}?subject=Hiring%20on%20JobsScope`}
              className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[oklch(0.3_0.1_285)] transition-transform hover:scale-[1.03]"
            >
              Talk to us about hiring <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.42_0.1_190)] to-[oklch(0.28_0.07_210)] p-8 text-white sm:p-10">
            <div aria-hidden="true" className="js-spin absolute -bottom-20 -right-20 h-64 w-64 rounded-full border-[24px] border-white/10" />
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" /> For job seekers
            </span>
            <h2 className="mt-5 text-2xl font-extrabold leading-tight sm:text-3xl">Your next job is one search away.</h2>
            <p className="mt-4 max-w-md text-sm text-white/80">
              Search by skill, experience, city and work mode. Apply to verified employers in minutes, completely free.
            </p>
            <div className="relative mt-8 flex flex-wrap gap-3">
              <Link
                to="/jobs"
                search={{ q: "", loc: "" }}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[oklch(0.3_0.08_205)] transition-transform hover:scale-[1.03]"
              >
                Explore jobs <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/companies"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/10"
              >
                Explore companies
              </Link>
            </div>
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

function SectionHead({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          <span aria-hidden="true" className="h-7 w-1.5 rounded-full bg-gradient-to-b from-primary to-[oklch(0.64_0.12_188)]" />
          {title}
        </h2>
        {subtitle && <p className="mt-2 pl-[18px] text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

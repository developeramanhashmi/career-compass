import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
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
  Flame,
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
import type { Company, Job } from "@/types";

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

const SEARCH_MODES = [
  { id: "all", label: "All jobs", icon: Briefcase, q: "", loc: "" },
  { id: "intern", label: "Internships", icon: GraduationCap, q: "Intern", loc: "" },
  { id: "remote", label: "Remote", icon: MapPin, q: "", loc: "Remote" },
  { id: "tech", label: "Tech", icon: Code2, q: "Developer", loc: "" },
] as const;

type SearchModeId = (typeof SEARCH_MODES)[number]["id"];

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
@keyframes js-ping { 75%, 100% { transform: scale(2.2); opacity: 0; } }
.js-ping { animation: js-ping 1.6s cubic-bezier(0,0,.2,1) infinite; }
.js-in { animation: js-in .6s cubic-bezier(.2,.8,.2,1) both; }
.js-progress { transform-origin: left; animation: js-progress 6s linear both; }
.js-marquee { animation: js-marquee 35s linear infinite; }
.js-marquee-wrap:hover .js-marquee { animation-play-state: paused; }
.js-spin { animation: js-spin 40s linear infinite; }
@media (prefers-reduced-motion: reduce) { .js-in, .js-progress, .js-marquee, .js-spin, .js-ping { animation: none !important; } }
`;

const SLIDE_MS = 6000;

/* ------------------------------- components ------------------------------- */

function SlideCard({ slide, onCta }: { slide: Slide; onCta: (s: Slide) => void }) {
  return (
    <div
      key={slide.id}
      className={cn(
        "relative h-full min-h-[340px] overflow-hidden rounded-3xl bg-gradient-to-br p-6 pb-12 text-white sm:min-h-[440px] shadow-2xl shadow-black/20 sm:p-10",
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

/* --------------------------- company auto rail --------------------------- */

type RailItem = { company: Company; jobs: Job[] };

const RAIL_THEMES = [
  "from-[oklch(0.32_0.1_258)] to-[oklch(0.45_0.12_220)]",
  "from-[oklch(0.42_0.1_190)] to-[oklch(0.55_0.11_170)]",
  "from-[oklch(0.38_0.14_290)] to-[oklch(0.5_0.15_320)]",
  "from-[oklch(0.5_0.14_45)] to-[oklch(0.62_0.14_70)]",
  "from-[oklch(0.35_0.08_230)] to-[oklch(0.5_0.1_255)]",
];

/** Slowly scrolls a horizontal list forever; pauses on hover, touch or focus and stays swipeable. */
function useAutoScroll(ref: RefObject<HTMLDivElement | null>, reverse = false, speed = 0.45) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let paused = false;
    let resumeTimer = 0;
    let pos = -1;

    const pause = () => {
      paused = true;
      window.clearTimeout(resumeTimer);
    };
    const resume = (delay: number) => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        pos = el.scrollLeft;
        paused = false;
      }, delay);
    };

    const tick = () => {
      const half = el.scrollWidth / 2;
      if (half > el.clientWidth) {
        if (pos < 0) pos = reverse ? half : 0;
        if (!paused) {
          pos += reverse ? -speed : speed;
          if (pos >= half) pos -= half;
          if (pos <= 0) pos += half;
          el.scrollLeft = pos;
        } else if (el.scrollLeft >= half) {
          el.scrollLeft -= half;
        } else if (el.scrollLeft <= 0) {
          el.scrollLeft += half;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    const onEnter = (e: PointerEvent) => e.pointerType === "mouse" && pause();
    const onLeave = (e: PointerEvent) => e.pointerType === "mouse" && resume(400);
    const onTouchStart = () => pause();
    const onTouchEnd = () => resume(2500);
    const onFocusIn = () => pause();
    const onFocusOut = () => resume(800);

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resumeTimer);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
    };
  }, [ref, reverse, speed]);
}

function AutoRail({
  items,
  onOpenJob,
  reverse = false,
}: {
  items: RailItem[];
  onOpenJob: (job: Job) => void;
  reverse?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useAutoScroll(ref, reverse);
  const loop = [...items, ...items];

  return (
    <div
      ref={ref}
      className="flex gap-4 overflow-x-auto px-4 pb-2 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
    >
      {loop.map((item, i) => (
        <CompanyJobsCard
          key={`${item.company.id}-${i}`}
          item={item}
          theme={RAIL_THEMES[(i % items.length) % RAIL_THEMES.length]}
          onOpenJob={onOpenJob}
          hidden={i >= items.length}
        />
      ))}
    </div>
  );
}

function CompanyJobsCard({
  item,
  theme,
  onOpenJob,
  hidden,
}: {
  item: RailItem;
  theme: string;
  onOpenJob: (job: Job) => void;
  hidden: boolean;
}) {
  const { company, jobs } = item;
  return (
    <article
      aria-hidden={hidden || undefined}
      className="group flex w-[272px] shrink-0 flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover sm:w-[320px]"
    >
      {/* cover */}
      <div className={cn("relative h-20 bg-gradient-to-br", theme)}>
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-30"
          style={{ backgroundImage: "radial-gradient(white 1px, transparent 1px)", backgroundSize: "14px 14px" }}
        />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[oklch(0.35_0.1_255)]">
          <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
        </span>
        <div className="absolute -bottom-6 left-4 rounded-2xl bg-card p-1 shadow-md">
          <CompanyAvatar label={company.logo} />
        </div>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col px-4 pb-4 pt-8">
        <h3 className="truncate text-base font-extrabold text-foreground">{company.name}</h3>
        <p className="truncate text-xs text-muted-foreground">
          {[company.industry, company.headquarters].filter(Boolean).join(" · ")}
        </p>

        <ul className="mt-3 flex-1 space-y-1.5">
          {jobs.slice(0, 3).map((job) => (
            <li key={job.id}>
              <button
                type="button"
                tabIndex={hidden ? -1 : undefined}
                onClick={() => onOpenJob(job)}
                className="flex w-full items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2 text-left transition-colors hover:bg-accent"
              >
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-foreground">{job.title}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {[job.location, job.workMode].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
          {jobs.length === 0 && <li className="rounded-xl bg-secondary/60 px-3 py-3 text-xs text-muted-foreground">New roles coming soon</li>}
        </ul>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <span className="text-xs font-bold text-foreground">
            {company.activeJobsCount} open role{company.activeJobsCount === 1 ? "" : "s"}
          </span>
          <Link
            to="/companies/$company"
            params={{ company: company.id }}
            tabIndex={hidden ? -1 : undefined}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary"
          >
            View company <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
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
  const railJobs = useQuery({ queryKey: ["rail-jobs"], queryFn: () => listJobs({ pageSize: 500, sort: "newest" }) });
  const [mode, setMode] = useState<SearchModeId>("all");

  const companyRail = useMemo<RailItem[]>(() => {
    const list = companies.data ?? [];
    const jobs = railJobs.data?.items ?? [];
    return list
      .map((company) => ({ company, jobs: jobs.filter((j) => j.companyId === company.id) }))
      .sort((a, b) => b.jobs.length - a.jobs.length)
      .slice(0, 12);
  }, [companies.data, railJobs.data]);

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => setSlide((s) => (s + 1) % SLIDES.length), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [slide, paused]);

  const runSearch = () => {
    const m = SEARCH_MODES.find((x) => x.id === mode) ?? SEARCH_MODES[0];
    const q = [keyword.trim(), m.q].filter(Boolean).join(" ");
    search(q, location.trim() || m.loc);
  };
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
      <section className="relative overflow-hidden bg-[oklch(0.97_0.015_250)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(40rem 20rem at 10% 10%, oklch(0.9 0.06 255 / .6), transparent), radial-gradient(35rem 20rem at 90% 30%, oklch(0.92 0.06 188 / .6), transparent)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
          <div
            className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {/* main banner */}
            <div className="relative min-h-[340px] sm:min-h-[440px]" aria-roledescription="carousel" aria-label="Highlights">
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

          {/* ======================= SEARCH DOCK (premium) ======================= */}
          <div className="relative z-10 mx-auto mt-5 max-w-5xl sm:mt-6">
            <div className="rounded-[28px] bg-gradient-to-r from-primary via-[oklch(0.64_0.12_188)] to-[oklch(0.55_0.16_290)] p-[1.5px] shadow-[0_24px_60px_-20px_oklch(0.3_0.1_258/0.45)]">
              <div className="rounded-[26px] bg-background/95 p-3 backdrop-blur-xl sm:p-4">
                {/* mode tabs */}
                <div role="tablist" aria-label="Search type" className="flex gap-1.5 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {SEARCH_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={mode === m.id}
                      onClick={() => setMode(m.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm",
                        mode === m.id
                          ? "bg-[oklch(0.25_0.08_260)] text-white shadow-md"
                          : "bg-secondary text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <m.icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {m.label}
                    </button>
                  ))}
                </div>

                <form
                  role="search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    runSearch();
                  }}
                  className="grid gap-2 sm:grid-cols-[1.4fr_1fr_auto]"
                >
                  <label className="group flex h-14 items-center gap-3 rounded-2xl border border-transparent bg-secondary/70 px-4 transition-colors focus-within:border-primary/40 focus-within:bg-background">
                    <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">What</span>
                      <input
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        placeholder="Role, skill or company"
                        aria-label="Job title, skill or company"
                        className="w-full bg-transparent text-sm font-semibold text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
                      />
                    </span>
                  </label>
                  <label className="group flex h-14 items-center gap-3 rounded-2xl border border-transparent bg-secondary/70 px-4 transition-colors focus-within:border-primary/40 focus-within:bg-background">
                    <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Where</span>
                      <input
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="City or Remote"
                        aria-label="Location"
                        className="w-full bg-transparent text-sm font-semibold text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
                      />
                    </span>
                  </label>
                  <button
                    type="submit"
                    className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-[oklch(0.5_0.12_200)] px-8 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search jobs
                  </button>
                </form>

                {/* trending */}
                <div className="mt-3 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[oklch(0.6_0.17_40)]">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" /> Trending
                  </span>
                  {POPULAR.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => search(p.q, p.loc)}
                      className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ============================ STATS BAR ============================ */}
          <dl className="relative mt-6 grid grid-cols-2 overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.27_0.09_259)] to-[oklch(0.2_0.06_262)] text-white shadow-xl sm:grid-cols-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{ backgroundImage: "radial-gradient(28rem 10rem at 85% 0%, oklch(0.64 0.12 188 / .6), transparent)" }}
            />
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={cn(
                  "relative flex items-center gap-3 p-4 sm:p-6",
                  i % 2 === 0 && "border-r border-white/10",
                  i < 2 && "border-b border-white/10 sm:border-b-0",
                  i === 1 && "sm:border-r",
                )}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 sm:h-12 sm:w-12">
                  <s.icon className="h-5 w-5 text-[oklch(0.82_0.12_188)]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dd className="bg-gradient-to-r from-white to-[oklch(0.85_0.1_188)] bg-clip-text text-xl font-extrabold tracking-tight text-transparent sm:text-3xl">
                    {s.value}
                  </dd>
                  <dt className="truncate text-[11px] font-semibold text-white/65 sm:text-sm">{s.label}</dt>
                </div>
              </div>
            ))}
          </dl>
        </div>

        {/* ===================== COMPANIES HIRING (auto-scroll) ===================== */}
        <div className="relative pb-14 pt-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[oklch(0.95_0.05_150)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[oklch(0.42_0.12_155)]">
                  <span className="relative flex h-2 w-2">
                    <span className="js-ping absolute inline-flex h-full w-full rounded-full bg-[oklch(0.62_0.17_150)]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[oklch(0.55_0.17_150)]" />
                  </span>
                  Hiring now
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Top companies hiring</h2>
                <p className="mt-1 text-sm text-muted-foreground">Verified employers and their latest open roles.</p>
              </div>
              <Link
                to="/companies"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-background px-4 py-2 text-xs font-bold text-foreground shadow-card transition-colors hover:border-primary/40 hover:text-primary sm:text-sm"
              >
                View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {companyRail.length > 0 ? (
            <div className="mt-7 space-y-4">
              <AutoRail items={companyRail} onOpenJob={setActiveJob} />
              {companyRail.length >= 4 && (
                <div className="hidden md:block">
                  <AutoRail items={[...companyRail].reverse()} onOpenJob={setActiveJob} reverse />
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto mt-7 flex max-w-7xl gap-4 overflow-hidden px-4 sm:px-6 lg:px-8">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[300px] w-[280px] shrink-0 animate-pulse rounded-3xl bg-secondary" />
              ))}
            </div>
          )}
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

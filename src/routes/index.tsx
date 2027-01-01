import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ResumeMatchPill } from "@/components/resume/ResumeMatchPromo";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  Heart,
  RefreshCw,
  Flame,
  Gift,
  GraduationCap,
  IndianRupee,
  Megaphone,
  MapPin,
  Palette,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { JobCard } from "@/components/jobs/JobCard";
import { JobCardSkeletonList, JobsErrorState } from "@/components/common/states";
import { CompanyAvatar } from "@/components/jobs/badges";
import {
  listCompanies,
  listFeaturedJobs,
  listJobs,
  prefetchJobDetails,
} from "@/services/jobService";
import { CONTACT } from "@/config/contact";
import { WhatsAppChannelBanner } from "@/components/common/WhatsAppJoin";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/job-utils";
import type { Company, Job } from "@/types";

const JobDetailsModal = lazyWithRetry(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

import { findExperienceChoice } from "@/lib/experience";
import { CollegeWidgetPromo } from "@/components/colleges/CollegeWidgetPromo";
export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "JobsScope — Fresh jobs in India, direct from company career pages" },
      {
        name: "description",
        content:
          "Search fresh jobs in India collected daily from the official career pages of top companies. Free for job seekers, and you apply directly on the employer's site.",
      },
      {
        property: "og:title",
        content: "JobsScope — Fresh jobs in India, direct from company career pages",
      },
      {
        property: "og:description",
        content: "Verified employers, clear salaries, fresh listings. Free for job seekers.",
      },
      { property: "og:url", content: "https://jobsscope.in/" },
    ],
    links: [{ rel: "canonical", href: "https://jobsscope.in/" }],
  }),
  component: Home,
});

/* ---------------------------------- data ---------------------------------- */

const POPULAR: { label: string; q: string; loc: string; exp?: string }[] = [
  { label: "Freshers", q: "", loc: "", exp: "fresher" },
  { label: "Internships", q: "", loc: "", exp: "internship" },
  { label: "Data Analyst", q: "Data Analyst", loc: "" },
  { label: "Python", q: "Python", loc: "" },
  { label: "Software Developer", q: "Software Developer", loc: "" },
  { label: "Remote", q: "", loc: "Remote" },
];

const ROLES = ["Developer", "Data Analyst", "Designer", "Marketing", "Internship", "Remote"];
const ROLE_MS = 2400;

const CATEGORIES = [
  {
    label: "Software & IT",
    q: "Developer",
    icon: Code2,
    tint: "bg-[oklch(0.95_0.04_255)] text-[oklch(0.4_0.13_255)]",
  },
  {
    label: "Data & Analytics",
    q: "Data",
    icon: BarChart3,
    tint: "bg-[oklch(0.95_0.05_188)] text-[oklch(0.42_0.1_195)]",
  },
  {
    label: "Design",
    q: "Design",
    icon: Palette,
    tint: "bg-[oklch(0.95_0.05_320)] text-[oklch(0.45_0.15_330)]",
  },
  {
    label: "Marketing",
    q: "Marketing",
    icon: Megaphone,
    tint: "bg-[oklch(0.96_0.05_60)] text-[oklch(0.5_0.14_50)]",
  },
  {
    label: "Sales",
    q: "Sales",
    icon: TrendingUp,
    tint: "bg-[oklch(0.95_0.05_150)] text-[oklch(0.45_0.12_155)]",
  },
  {
    label: "Finance",
    q: "Finance",
    icon: Wallet,
    tint: "bg-[oklch(0.96_0.05_90)] text-[oklch(0.48_0.11_80)]",
  },
  {
    label: "HR & Operations",
    q: "HR",
    icon: Users,
    tint: "bg-[oklch(0.95_0.04_290)] text-[oklch(0.45_0.14_290)]",
  },
  {
    label: "Internships",
    q: "",
    exp: "internship",
    icon: GraduationCap,
    tint: "bg-[oklch(0.95_0.05_20)] text-[oklch(0.5_0.17_25)]",
  },
];

type Audience = "seekers" | "employers";

type Step = { title: string; body: string; icon: typeof Search };
const STEPS: Record<Audience, Step[]> = {
  seekers: [
    {
      icon: RefreshCw,
      title: "We collect jobs daily",
      body: "Every morning we read the official career pages of top companies hiring in India.",
    },
    {
      icon: Search,
      title: "You search in seconds",
      body: "Filter by skill, city, experience and work mode. No sign-up needed to search.",
    },
    {
      icon: Heart,
      title: "Save what you like",
      body: "A free account keeps your saved jobs on your phone and laptop.",
    },
    {
      icon: ExternalLink,
      title: "Apply on the company site",
      body: "The Apply button opens the employer's own job page. No middleman, no fees.",
    },
  ],
  employers: [
    {
      icon: Building2,
      title: "Share your career page",
      body: "Send us the link to your public jobs page. That's all we need.",
    },
    {
      icon: RefreshCw,
      title: "We connect it",
      body: "Works with Greenhouse, Lever, Ashby, SmartRecruiters and Workday.",
    },
    {
      icon: Sparkles,
      title: "Jobs go live automatically",
      body: "New openings appear every day and closed ones disappear on their own.",
    },
    {
      icon: Users,
      title: "Candidates apply to you",
      body: "Applications go straight into your own hiring system. Free during launch.",
    },
  ],
};

const PROMISES = [
  {
    icon: BadgeCheck,
    title: "Straight from employers",
    body: "Every job comes from a company's own careers page. No consultancies, no reposts.",
    tint: "bg-[oklch(0.95_0.04_255)] text-[oklch(0.4_0.13_255)]",
  },
  {
    icon: Clock,
    title: "Checked every day",
    body: "Jobs that close on the company site are removed automatically, so what you see is open.",
    tint: "bg-[oklch(0.95_0.05_188)] text-[oklch(0.42_0.1_195)]",
  },
  {
    icon: ExternalLink,
    title: "Apply on the real site",
    body: "One tap takes you to the official application page of the employer.",
    tint: "bg-[oklch(0.96_0.05_90)] text-[oklch(0.48_0.11_80)]",
  },
  {
    icon: ShieldCheck,
    title: "Free, always",
    body: "No fees, no paid placements and no spam calls. Ever.",
    tint: "bg-[oklch(0.95_0.05_150)] text-[oklch(0.45_0.12_155)]",
  },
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
@keyframes js-word { from { opacity: 0; transform: translateY(70%); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes js-feed { from { transform: translateY(0); } to { transform: translateY(-50%); } }
@keyframes js-drift-a { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(60px,40px) scale(1.1); } }
@keyframes js-drift-b { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-50px,60px) scale(1.15); } }
@keyframes js-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
.js-word { animation: js-word .55s cubic-bezier(.2,.8,.2,1) both; }
.js-feed { animation: js-feed 38s linear infinite; }
.js-feed-wrap:hover .js-feed { animation-play-state: paused; }
.js-aurora-a { animation: js-drift-a 18s ease-in-out infinite; }
.js-aurora-b { animation: js-drift-b 22s ease-in-out infinite; }
.js-float { animation: js-float 5s ease-in-out infinite; }
.js-float-b { animation: js-float 6s ease-in-out infinite .8s; }
@media (prefers-reduced-motion: reduce) { .js-in, .js-progress, .js-marquee, .js-spin, .js-ping, .js-word, .js-feed, .js-aurora-a, .js-aurora-b, .js-float, .js-float-b { animation: none !important; } }
`;

/* ------------------------------- components ------------------------------- */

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
      className="flex gap-3 overflow-x-auto px-4 pb-2 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
    >
      {loop.map((item, i) => (
        <CompanyJobsCard
          key={`${item.company.id}-${i}`}
          item={item}
          theme={RAIL_THEMES[(i % items.length) % RAIL_THEMES.length] ?? ""}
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
      className="group border-gradient relative flex w-[252px] shrink-0 flex-col overflow-hidden rounded-2xl shadow-[0_1px_2px_oklch(0.2_0.02_260/0.05)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover sm:w-[296px]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-10 h-1 origin-left scale-x-0 bg-gradient-to-r from-[oklch(0.55_0.2_268)] via-[oklch(0.6_0.16_230)] to-[oklch(0.72_0.14_190)] transition-transform duration-300 group-hover:scale-x-100"
      />
      {/* cover */}
      <div className={cn("relative h-14 bg-gradient-to-br", theme)}>
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "radial-gradient(white 1px, transparent 1px)",
            backgroundSize: "14px 14px",
          }}
        />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[oklch(0.35_0.1_255)]">
          <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
        </span>
        <div className="absolute -bottom-5 left-3.5 rounded-xl bg-card p-0.5 shadow-md">
          <CompanyAvatar label={company.logo} />
        </div>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col px-3.5 pb-3 pt-7">
        <h3 className="truncate text-[15px] font-extrabold text-foreground">{company.name}</h3>
        <p className="truncate text-[11.5px] text-muted-foreground">
          {[company.industry, company.headquarters].filter(Boolean).join(" · ")}
        </p>

        <ul className="mt-2.5 flex-1 space-y-1">
          {jobs.slice(0, 3).map((job) => (
            <li key={job.id}>
              <button
                type="button"
                tabIndex={hidden ? -1 : undefined}
                onClick={() => onOpenJob(job)}
                onPointerEnter={() => prefetchJobDetails(job)}
                onTouchStart={() => prefetchJobDetails(job)}
                className="flex w-full items-center gap-2 rounded-lg bg-secondary/50 px-2.5 py-1.5 text-left transition-colors hover:bg-accent"
              >
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-foreground">
                    {job.title}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {[job.location, job.workMode].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
          {jobs.length === 0 && (
            <li className="rounded-xl bg-secondary/60 px-3 py-3 text-xs text-muted-foreground">
              New roles coming soon
            </li>
          )}
        </ul>

        <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5">
          <span className="text-xs font-bold text-foreground">
            {company.activeJobsCount} open role{company.activeJobsCount === 1 ? "" : "s"}
          </span>
          <Link
            to="/companies/$company"
            params={{ company: company.id }}
            tabIndex={hidden ? -1 : undefined}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary"
          >
            View company{" "}
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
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
  const [roleIdx, setRoleIdx] = useState(0);

  const featured = useQuery({ queryKey: ["featured-jobs"], queryFn: () => listFeaturedJobs(6) });
  const companies = useQuery({ queryKey: ["companies", ""], queryFn: () => listCompanies("") });
  const allJobs = useQuery({ queryKey: ["jobs-count"], queryFn: () => listJobs({ pageSize: 1 }) });
  const railJobs = useQuery({
    queryKey: ["rail-jobs"],
    queryFn: () => listJobs({ pageSize: 500, sort: "newest" }),
  });

  const companyRail = useMemo<RailItem[]>(() => {
    const list = companies.data ?? [];
    const jobs = railJobs.data?.items ?? [];
    return list
      .map((company) => ({ company, jobs: jobs.filter((j) => j.companyId === company.id) }))
      .sort((a, b) => b.jobs.length - a.jobs.length)
      .slice(0, 12);
  }, [companies.data, railJobs.data]);

  const categoryCounts = useQuery({
    queryKey: ["category-counts"],
    queryFn: async () => {
      const totals = await Promise.all(
        CATEGORIES.map((c) =>
          listJobs({
            keyword: c.q,
            pageSize: 1,
            ...("exp" in c ? { experience: findExperienceChoice(c.exp)?.levels ?? [] } : {}),
          }),
        ),
      );
      return Object.fromEntries(
        CATEGORIES.map((c, i) => [c.label, totals[i]?.total ?? 0]),
      ) as Record<string, number>;
    },
    staleTime: 60_000,
  });

  const feedJobs = useMemo(() => (railJobs.data?.items ?? []).slice(0, 10), [railJobs.data]);

  useEffect(() => {
    const id = window.setInterval(() => setRoleIdx((i) => (i + 1) % ROLES.length), ROLE_MS);
    return () => window.clearInterval(id);
  }, []);

  const search = (q: string, loc = "", exp?: string) =>
    navigate({ to: "/jobs", search: exp ? { q, loc, exp } : { q, loc } });

  const stats = [
    {
      icon: Briefcase,
      value: allJobs.data ? String(allJobs.data.total) : "–",
      label: "Open jobs right now",
    },
    {
      icon: Building2,
      value: companies.data ? String(companies.data.length) : "–",
      label: "Companies hiring",
    },
    { icon: Clock, value: "Daily", label: "New jobs added" },
    { icon: Gift, value: "₹0", label: "Fees for job seekers" },
  ];

  return (
    <div className="home-page">
      <style>{CSS}</style>

      {/* =============================== HERO =============================== */}
      <section
        className="relative -mt-16 overflow-hidden pt-16 text-white"
        style={{
          backgroundImage:
            "linear-gradient(135deg, oklch(0.2 0.08 265) 0%, oklch(0.25 0.12 275) 38%, oklch(0.3 0.11 220) 72%, oklch(0.36 0.09 192) 100%)",
        }}
      >
        {/* modern mesh gradient background (no grid) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="js-aurora-a absolute -left-48 -top-48 h-[38rem] w-[38rem] rounded-full bg-[oklch(0.55_0.2_268)] opacity-55 blur-[130px]" />
          <div className="js-aurora-b absolute -right-40 -top-20 h-[34rem] w-[34rem] rounded-full bg-[oklch(0.72_0.14_190)] opacity-45 blur-[130px]" />
          <div className="js-aurora-b absolute bottom-[-14rem] left-[8%] h-[30rem] w-[30rem] rounded-full bg-[oklch(0.6_0.2_320)] opacity-35 blur-[140px]" />
          <div className="js-aurora-a absolute bottom-[-10rem] right-[12%] h-[26rem] w-[26rem] rounded-full bg-[oklch(0.78_0.13_75)] opacity-20 blur-[140px]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,oklch(0.15_0.06_265/0.35)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-10 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12 lg:px-8 lg:pb-14 lg:pt-20">
          {/* ---------- left: copy + search ---------- */}
          <div className="js-in min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold text-white/85 backdrop-blur sm:text-xs">
              <span className="relative flex h-2 w-2">
                <span className="js-ping absolute inline-flex h-full w-full rounded-full bg-[oklch(0.75_0.17_150)]" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[oklch(0.72_0.17_150)]" />
              </span>
              Verified employers only · 100% free for job seekers
            </span>

            <h1 className="mt-5 text-[2.15rem] font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              Find your next
              <span className="relative block h-[1.18em] overflow-hidden">
                <span
                  key={roleIdx}
                  className="js-word absolute left-0 top-0 whitespace-nowrap bg-gradient-to-r from-[oklch(0.85_0.13_188)] via-[oklch(0.82_0.1_220)] to-[oklch(0.8_0.12_290)] bg-clip-text pr-2 text-transparent"
                >
                  {ROLES[roleIdx]}
                </span>
              </span>
              <span className="block">job, the right way.</span>
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/70 sm:text-lg">
              Real openings from companies we've checked. Salary shown upfront, no stale listings,
              and you apply directly to the employer.
            </p>

            <div className="mt-6 flex justify-center">
              <ResumeMatchPill />
            </div>

            {/* search */}
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                search(keyword.trim(), location.trim());
              }}
              className="mt-3 rounded-[22px] border border-white/15 bg-white/[0.08] p-2 shadow-[0_30px_80px_-30px_oklch(0.1_0.05_262)] backdrop-blur-xl"
            >
              <div className="grid gap-2 rounded-2xl bg-white p-1.5 text-foreground sm:grid-cols-[1.3fr_1fr_auto]">
                <label className="flex h-12 items-center gap-3 rounded-xl px-3 transition-colors focus-within:bg-secondary sm:h-14">
                  <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Role, skill or company"
                    aria-label="Job title, skill or company"
                    className="w-full bg-transparent text-[15px] font-medium placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
                  />
                </label>
                <label className="flex h-12 items-center gap-3 rounded-xl border-t border-border px-3 transition-colors focus-within:bg-secondary sm:h-14 sm:border-l sm:border-t-0">
                  <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City or Remote"
                    aria-label="Location"
                    className="w-full bg-transparent text-[15px] font-medium placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[oklch(0.42_0.14_258)] to-[oklch(0.52_0.12_200)] px-7 text-sm font-bold text-white shadow-lg shadow-primary/30 transition-transform hover:scale-[1.02] active:scale-[0.98] sm:h-14"
                >
                  Search jobs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>

            <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-white/60">
                <Flame className="h-3.5 w-3.5 text-[oklch(0.78_0.16_55)]" aria-hidden="true" />{" "}
                Popular:
              </span>
              {POPULAR.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => search(p.q, p.loc, p.exp)}
                  className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white/80 transition-colors hover:border-white/40 hover:bg-white/15 hover:text-white"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* trust row */}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2.5">
                  {(companies.data ?? []).slice(0, 4).map((c) => (
                    <span
                      key={c.id}
                      className="grid h-9 w-9 place-items-center rounded-full border-2 border-[oklch(0.25_0.11_270)] bg-white text-[9px] font-bold text-[oklch(0.3_0.1_258)]"
                    >
                      {c.logo}
                    </span>
                  ))}
                </div>
                <span className="text-sm text-white/70">
                  <span className="font-bold text-white">
                    {companies.data?.length ?? "–"} companies
                  </span>{" "}
                  hiring now
                </span>
              </div>
              <span className="hidden h-5 w-px bg-white/15 sm:block" />
              <span className="inline-flex items-center gap-1.5 text-sm text-white/70">
                <BadgeCheck className="h-4 w-4 text-[oklch(0.8_0.12_188)]" aria-hidden="true" />{" "}
                Every employer verified
              </span>
            </div>
          </div>

          {/* ---------- right: live job feed ---------- */}
          <div className="js-in relative min-w-0" style={{ animationDelay: ".15s" }}>
            <div
              aria-hidden="true"
              className="absolute -inset-4 rounded-[36px] bg-gradient-to-br from-[oklch(0.62_0.13_188)/0.35] to-[oklch(0.5_0.17_290)/0.25] blur-2xl"
            />
            <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.07] shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10">
                    <Sparkles className="h-4 w-4 text-[oklch(0.85_0.13_188)]" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold">Fresh on JobsScope</p>
                    <p className="text-[11px] text-white/55">Latest openings, updated daily</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[oklch(0.72_0.17_150)/0.15] px-2.5 py-1 text-[11px] font-bold text-[oklch(0.82_0.15_150)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[oklch(0.75_0.17_150)]" /> Live
                </span>
              </div>

              <div className="js-feed-wrap relative h-[300px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_88%,transparent)] sm:h-[380px]">
                {feedJobs.length > 0 ? (
                  <ul className="js-feed space-y-2.5 p-4">
                    {[...feedJobs, ...feedJobs].map((job, i) => (
                      <li key={`${job.id}-${i}`} aria-hidden={i >= feedJobs.length || undefined}>
                        <button
                          type="button"
                          tabIndex={i >= feedJobs.length ? -1 : undefined}
                          onClick={() => setActiveJob(job)}
                          onPointerEnter={() => prefetchJobDetails(job)}
                          onTouchStart={() => prefetchJobDetails(job)}
                          className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 text-left transition-colors hover:border-white/25 hover:bg-white/[0.12]"
                        >
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-xs font-bold text-[oklch(0.3_0.1_258)]">
                            {job.companyLogo}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-white">
                              {job.title}
                            </span>
                            <span className="block truncate text-xs text-white/60">
                              {job.companyName} · {job.location}
                            </span>
                          </span>
                          <span className="hidden shrink-0 text-right sm:block">
                            <span className="block text-[11px] font-semibold text-[oklch(0.85_0.13_188)]">
                              {job.workMode ?? job.jobType}
                            </span>
                            <span className="block text-[10px] text-white/45">
                              {relativeTime(job.postedDate)}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="space-y-2.5 p-4">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-[66px] animate-pulse rounded-2xl bg-white/[0.06]" />
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/jobs"
                search={{}}
                className="flex items-center justify-center gap-1.5 border-t border-white/10 py-3.5 text-sm font-bold text-white/85 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                See all {allJobs.data?.total ?? ""} jobs{" "}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* floating badges (desktop) */}
            <div className="js-float absolute -left-8 top-16 hidden items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-foreground shadow-xl xl:flex">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[oklch(0.95_0.05_150)] text-[oklch(0.45_0.12_155)]">
                <IndianRupee className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold leading-tight">
                Salary shown
                <br />
                <span className="font-medium text-muted-foreground">before you apply</span>
              </span>
            </div>
            <div className="js-float-b absolute -right-6 bottom-20 hidden items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-foreground shadow-xl xl:flex">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[oklch(0.95_0.04_255)] text-[oklch(0.4_0.13_255)]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold leading-tight">
                No fake jobs
                <br />
                <span className="font-medium text-muted-foreground">every company checked</span>
              </span>
            </div>
          </div>
        </div>

        {/* stats strip */}
        <div className="relative mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] backdrop-blur sm:grid-cols-4">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={cn(
                  "flex items-center gap-3 p-4 sm:p-5",
                  i % 2 === 0 && "border-r border-white/10",
                  i < 2 && "border-b border-white/10 sm:border-b-0",
                  i === 1 && "sm:border-r",
                )}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10">
                  <s.icon className="h-5 w-5 text-[oklch(0.85_0.13_188)]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dd className="text-xl font-extrabold tracking-tight sm:text-2xl">{s.value}</dd>
                  <dt className="text-[11px] font-medium leading-tight text-white/60 sm:text-xs">
                    {s.label}
                  </dt>
                </div>
              </div>
            ))}
          </dl>
        </div>

        {/* curved edge into the light page */}
        <div
          aria-hidden="true"
          className="relative h-8 rounded-t-[32px] bg-background sm:h-10 sm:rounded-t-[48px]"
        />
      </section>

      {/* ===================== COMPANIES HIRING (auto-scroll) ===================== */}
      <section className="relative py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHead
            eyebrow="Hiring now"
            title="Top companies hiring"
            subtitle="Verified employers and their latest open roles."
            action={<ViewAll to="/companies">All companies</ViewAll>}
          />
        </div>

        {companyRail.length > 0 ? (
          <div className="mt-6 space-y-3 sm:mt-8 sm:space-y-4">
            <AutoRail items={companyRail} onOpenJob={setActiveJob} />
            {companyRail.length >= 4 && (
              <div className="hidden md:block">
                <AutoRail items={[...companyRail].reverse()} onOpenJob={setActiveJob} reverse />
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto mt-6 flex max-w-7xl gap-3 overflow-hidden px-4 sm:px-6 lg:px-8">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[236px] w-[252px] shrink-0 animate-pulse rounded-2xl bg-secondary"
              />
            ))}
          </div>
        )}
      </section>

      {/* ============================ CATEGORIES ============================ */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
        <SectionHead
          eyebrow="Explore"
          title="Browse by category"
          subtitle="Jump straight to the kind of work you want."
        />
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-3 lg:grid-cols-4">
          {CATEGORIES.map((c) => {
            const count = categoryCounts.data?.[c.label];
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => search(c.q, "", "exp" in c ? c.exp : undefined)}
                className="group border-gradient relative flex items-center gap-3 overflow-hidden rounded-2xl p-3 text-left shadow-[0_1px_2px_oklch(0.2_0.02_260/0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover active:scale-[0.98] sm:gap-3.5 sm:p-4"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[oklch(0.55_0.2_268)] via-[oklch(0.6_0.16_230)] to-[oklch(0.72_0.14_190)] transition-transform duration-300 group-hover:scale-x-100"
                />
                <span
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11",
                    c.tint,
                  )}
                >
                  <c.icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-bold leading-tight text-foreground sm:text-[15px]">
                    {c.label}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] font-medium text-muted-foreground sm:text-xs">
                    {count === undefined ? (
                      <span className="inline-block h-2.5 w-12 animate-pulse rounded bg-secondary align-middle" />
                    ) : count > 0 ? (
                      `${count} open ${count === 1 ? "job" : "jobs"}`
                    ) : (
                      "View jobs"
                    )}
                  </span>
                </span>
                <ChevronRight
                  className="hidden h-4 w-4 shrink-0 text-muted-foreground/60 transition-all group-hover:translate-x-0.5 group-hover:text-primary sm:block"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* ============================ FRESH JOBS ============================ */}
      <section className="border-y border-border/60 bg-surface">
        <div className="mx-auto max-w-7xl py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="px-4 sm:px-0">
            <SectionHead
              eyebrow="Just in"
              title="Fresh jobs"
              subtitle="Recently posted roles. Every listing has an expiry date."
              action={
                <ViewAll to="/jobs" search={{}}>
                  All jobs
                </ViewAll>
              }
            />
          </div>
          <div className="mt-6 sm:mt-8">
            {featured.isLoading && (
              <div className="px-4 sm:px-0">
                <JobCardSkeletonList count={3} />
              </div>
            )}
            {featured.isError && (
              <div className="px-4 sm:px-0">
                <JobsErrorState onRetry={() => featured.refetch()} />
              </div>
            )}
            {featured.data && (
              <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-3 [&::-webkit-scrollbar]:hidden">
                {featured.data.map((job) => (
                  <div key={job.id} className="w-[86%] shrink-0 snap-start sm:w-auto">
                    <JobCard job={job} onViewDetails={setActiveJob} gradientBorder />
                  </div>
                ))}
              </div>
            )}
            {featured.data && featured.data.length > 1 && (
              <p className="mt-3 px-4 text-center text-[11px] font-medium text-muted-foreground sm:hidden">
                Swipe for more →
              </p>
            )}
          </div>
        </div>
      </section>

      {/* =========================== HOW IT WORKS =========================== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[oklch(0.22_0.07_265)] p-5 text-white sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_20rem_at_0%_0%,oklch(0.5_0.18_268/0.45),transparent),radial-gradient(36rem_22rem_at_100%_100%,oklch(0.62_0.12_195/0.35),transparent)]"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[oklch(0.85_0.11_188)]">
                Simple and free
              </p>
              <h2 className="mt-1.5 text-[1.6rem] font-extrabold leading-tight tracking-tight sm:text-3xl">
                How JobsScope works
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-white/65">
                {audience === "seekers"
                  ? "Real jobs from company career pages, in one place."
                  : "Your openings in front of job seekers, with zero extra work."}
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Choose audience"
              className="grid w-full grid-cols-2 rounded-full bg-white/10 p-1 ring-1 ring-white/10 sm:inline-grid sm:w-auto"
            >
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
                    "whitespace-nowrap rounded-full px-5 py-2 text-[13px] font-semibold transition-all",
                    audience === tab.id
                      ? "bg-white text-[oklch(0.25_0.07_260)] shadow"
                      : "text-white/70 hover:text-white",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <ol
            key={audience}
            className="relative mt-6 grid gap-px overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/10 sm:mt-8 sm:grid-cols-2 lg:grid-cols-4"
          >
            {STEPS[audience].map((s, i) => (
              <li
                key={s.title}
                className="js-in flex items-start gap-3.5 bg-[oklch(0.24_0.07_265)] p-4 sm:flex-col sm:gap-0 sm:p-5"
                style={{ animationDelay: `${i * 0.06}s` }}
              >
                <span className="flex shrink-0 items-center gap-2.5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[oklch(0.86_0.11_188)] to-[oklch(0.74_0.12_225)] text-[oklch(0.22_0.07_260)]">
                    <s.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="hidden text-[11px] font-bold tabular-nums tracking-wider text-white/40 sm:inline">
                    0{i + 1}
                  </span>
                </span>
                <span className="min-w-0">
                  <h3 className="text-[15px] font-bold leading-snug sm:mt-4">{s.title}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-white/65">{s.body}</p>
                </span>
              </li>
            ))}
          </ol>

          <div className="relative mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row">
            {audience === "seekers" ? (
              <>
                <Link
                  to="/jobs"
                  search={{}}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[oklch(0.25_0.07_260)] transition-transform hover:scale-[1.02]"
                >
                  Start searching <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/login"
                  search={{ mode: "signup", next: "/profile" }}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white ring-1 ring-white/25 transition-colors hover:bg-white/10"
                >
                  Create free account
                </Link>
              </>
            ) : (
              <a
                href={`mailto:${CONTACT.email}?subject=Add%20our%20career%20page%20to%20JobsScope`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[oklch(0.25_0.07_260)] transition-transform hover:scale-[1.02]"
              >
                Send us your career page <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ========================== WHY JOBSSCOPE ========================== */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
        <SectionHead
          eyebrow="Why JobsScope"
          title="Built for honest job hunting"
          subtitle="No fake listings, no ghost jobs, no paid placement scams."
        />
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-3 lg:grid-cols-4">
          {PROMISES.map((p) => (
            <div
              key={p.title}
              className="group border-gradient relative overflow-hidden rounded-2xl p-3.5 shadow-[0_1px_2px_oklch(0.2_0.02_260/0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover sm:p-5"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[oklch(0.55_0.2_268)] via-[oklch(0.6_0.16_230)] to-[oklch(0.72_0.14_190)] transition-transform duration-300 group-hover:scale-x-100"
              />
              <span
                className={cn("grid h-9 w-9 place-items-center rounded-lg sm:h-10 sm:w-10", p.tint)}
              >
                <p.icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-[13.5px] font-bold leading-snug text-foreground sm:text-[15px]">
                {p.title}
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground sm:text-[13px]">
                {p.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-start gap-3 rounded-2xl border border-[oklch(0.88_0.08_70)] bg-[oklch(0.98_0.025_80)] px-4 py-3 sm:items-center">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[oklch(0.62_0.16_55)] sm:mt-0"
            aria-hidden="true"
          />
          <p className="text-[12.5px] leading-relaxed text-[oklch(0.38_0.06_55)]">
            <span className="font-bold">Stay safe:</span> JobsScope never asks for money to apply or
            get a job. If anyone asks you to pay in our name, report it to{" "}
            <a href={`mailto:${CONTACT.email}`} className="font-semibold underline">
              {CONTACT.email}
            </a>
            .
          </p>
        </div>
      </section>

      {/* ===================== FOR COLLEGES ===================== */}
      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
        <CollegeWidgetPromo />
      </div>

      {/* ===================== WHATSAPP + EMPLOYERS (compact) ===================== */}
      <section
        id="employers"
        className="mx-auto grid max-w-7xl scroll-mt-28 gap-3 px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-4 lg:px-8"
      >
        <WhatsAppChannelBanner stacked className="h-full" />

        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[oklch(0.25_0.09_285)] p-6 text-white sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(28rem_16rem_at_100%_0%,oklch(0.55_0.17_300/0.5),transparent)]"
          />
          <div className="relative">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[oklch(0.85_0.09_310)]">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> For employers
            </p>
            <h2 className="mt-2 text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">
              Hire people who actually want the role.
            </h2>
            <ul className="mt-4 grid gap-x-4 gap-y-2 sm:grid-cols-2">
              {[
                "Synced from your careers page daily",
                "Applications go to your own system",
                "Closed roles removed automatically",
                "Free during launch",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2 text-[13px] text-white/80">
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[oklch(0.85_0.1_320)]"
                    aria-hidden="true"
                  />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <a
            href={`mailto:${CONTACT.email}?subject=Hiring%20on%20JobsScope`}
            className="relative mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[oklch(0.3_0.1_285)] transition-transform hover:scale-[1.02] sm:w-auto sm:self-start"
          >
            Talk to us about hiring <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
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

function SectionHead({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 text-[1.45rem] font-extrabold leading-tight tracking-tight text-foreground sm:text-[2rem]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-[13px] text-muted-foreground sm:text-sm">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function ViewAll({
  to,
  search,
  children,
}: {
  to: "/jobs" | "/companies";
  search?: Record<string, never>;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      search={search as never}
      className="group inline-flex items-center gap-1 rounded-full border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:text-[13px]"
    >
      {children}
      <ArrowRight
        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

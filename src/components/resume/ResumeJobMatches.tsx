import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Lightbulb,
  Loader2,
  MapPin,
  SearchX,
  Target,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { jobPath } from "@/lib/job-seo";
import { relativeTime } from "@/lib/job-utils";
import { CITY_PAGES } from "@/lib/landing-pages";
import {
  LEVELS,
  matchJobs,
  profileFromResume,
  type JobMatch,
  type LevelKey,
} from "@/lib/resume-match";
import { listVisibleJobs, prefetchJobDetails } from "@/services/jobService";
import type { Job } from "@/types";

const PAGE = 12;

/** Live jobs that fit the resume. Matching runs on the device in a few milliseconds. */
export function ResumeJobMatches({ resume }: { resume: string }) {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    listVisibleJobs()
      .then((j) => alive && setJobs(j))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const profile = useMemo(() => (jobs ? profileFromResume(resume, jobs) : null), [resume, jobs]);
  const [level, setLevel] = useState<LevelKey | null>(null);
  const [city, setCity] = useState<string | null | undefined>(undefined);
  const [shown, setShown] = useState(PAGE);
  const [sort, setSort] = useState<"best" | "new">("best");

  // Start from what the resume says; the visitor can change it with one tap.
  const lvl = level ?? profile?.level ?? "fresher";
  const cty = city === undefined ? null : city;
  const opts = useDeferredValue({ lvl, cty });

  const matches = useMemo<JobMatch[]>(
    () =>
      jobs && profile ? matchJobs(resume, profile, jobs, { level: opts.lvl, city: opts.cty }) : [],
    [jobs, profile, resume, opts],
  );
  const stale = opts.lvl !== lvl || opts.cty !== cty;

  const sorted = useMemo(
    () =>
      sort === "best"
        ? matches
        : [...matches].sort((a, b) => +new Date(b.job.postedDate) - +new Date(a.job.postedDate)),
    [matches, sort],
  );

  /** Skills the best-fitting jobs ask for most that the resume does not show. */
  const gaps = useMemo(() => {
    if (!profile) return [];
    const have = new Set(profile.skills.map((x) => x.toLowerCase()));
    const count = new Map<string, number>();
    for (const m of matches.slice(0, 40))
      for (const sk of m.job.skills) {
        const k = sk.toLowerCase();
        if (!have.has(k) && k.length > 1) count.set(sk, (count.get(sk) ?? 0) + 1);
      }
    return [...count.entries()]
      .filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k]) => k);
  }, [matches, profile]);

  useEffect(() => setShown(PAGE), [lvl, cty, sort]);

  const cities = useMemo(() => {
    const list = CITY_PAGES.filter((c) => c.slug !== "remote");
    const mine = profile?.city;
    return mine
      ? [...list.filter((c) => c.slug === mine), ...list.filter((c) => c.slug !== mine)]
      : list;
  }, [profile?.city]);

  return (
    <section id="matches" aria-labelledby="matches-title" className="mt-10 scroll-mt-24">
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[oklch(0.28_0.12_268)] via-[oklch(0.34_0.14_255)] to-[oklch(0.42_0.12_210)] px-4 py-5 text-white sm:px-6 sm:py-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[oklch(0.75_0.15_190)] opacity-25 blur-3xl"
          />
          <p className="relative inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/90">
            <Target className="h-3.5 w-3.5" aria-hidden="true" /> Jobs for your resume
          </p>
          <h2 id="matches-title" className="relative mt-2 text-xl font-extrabold sm:text-2xl">
            {jobs === null && !failed
              ? "Finding jobs that fit you…"
              : `${matches.length} live ${matches.length === 1 ? "job matches" : "jobs match"} your resume`}
          </h2>
          {profile && (
            <p className="relative mt-1.5 text-sm text-white/80">
              {[
                profile.roles[0]?.label,
                profile.skills.length ? `${profile.skills.length} skills found` : null,
                profile.years ? `${profile.years} yrs experience` : null,
              ]
                .filter(Boolean)
                .join(" · ") || "Sorted by how closely each job fits your resume"}
            </p>
          )}
        </div>

        {/* Filters */}
        <div className="space-y-3 border-b border-border px-4 py-4 sm:px-6">
          <Chips
            label="Experience"
            items={LEVELS.map((l) => ({ key: l.key, label: l.label }))}
            value={lvl}
            onChange={(k) => setLevel(k as LevelKey)}
          />
          <Chips
            label="City"
            items={[
              { key: "", label: "Anywhere" },
              ...cities.map((c) => ({ key: c.slug, label: c.label })),
            ]}
            value={cty ?? ""}
            onChange={(k) => setCity(k || null)}
          />
        </div>

        {gaps.length > 0 && (
          <div className="border-b border-border bg-amber-500/[0.05] px-4 py-3 sm:px-6">
            <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Skills these jobs ask for that your resume doesn't show
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {gaps.map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-amber-500/30 bg-background px-2.5 py-1 text-[11px] font-semibold capitalize text-amber-800 dark:text-amber-300"
                >
                  + {g}
                </span>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Add them only if you really know them, or learn one to unlock more matches.
            </p>
          </div>
        )}

        {matches.length > 1 && (
          <div className="flex items-center justify-between gap-2 px-4 pt-3 sm:px-6">
            <span className="text-xs text-muted-foreground">
              {matches.length} {matches.length === 1 ? "job" : "jobs"}
            </span>
            <div
              role="radiogroup"
              aria-label="Sort matches"
              className="inline-flex rounded-full border border-border bg-muted/50 p-0.5"
            >
              {(
                [
                  ["best", "Best match"],
                  ["new", "Newest"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={sort === k}
                  onClick={() => setSort(k)}
                  className={cn(
                    "h-7 rounded-full px-3 text-xs font-semibold transition-colors",
                    sort === k
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        <div className={cn("p-3 transition-opacity sm:p-4", stale && "opacity-60")}>
          {failed ? (
            <Empty text="We couldn't load jobs right now. Please try again in a minute." />
          ) : jobs === null ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-[104px] animate-pulse rounded-2xl bg-muted" />
              ))}
              <p className="sr-only">
                <Loader2 aria-hidden="true" /> Loading jobs
              </p>
            </div>
          ) : matches.length === 0 ? (
            <Empty
              text={
                cty
                  ? "No close matches in this city yet. Try “Anywhere”, or another experience level."
                  : "No close matches yet. Add your main skills (like SQL, Java, Excel) to your resume text, or try another experience level."
              }
            />
          ) : (
            <>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {sorted.slice(0, shown).map((m) => (
                  <li key={m.job.id}>
                    <MatchCard m={m} />
                  </li>
                ))}
              </ul>
              {shown < matches.length && (
                <button
                  type="button"
                  onClick={() => setShown((n) => n + PAGE)}
                  className="mx-auto mt-4 flex h-11 items-center gap-1.5 rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                >
                  Show more matches ({matches.length - shown} left)
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>Matched on your device. Your resume is never uploaded to JobsScope.</span>
          <Link
            to="/jobs"
            search={lvl === "fresher" ? { exp: "fresher" } : {}}
            className="inline-flex items-center gap-1 font-semibold text-primary"
          >
            Browse all jobs <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Chips({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[74px] shrink-0 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-label={label}
        className="-my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((i) => (
          <button
            key={i.key}
            type="button"
            role="radio"
            aria-checked={value === i.key}
            onClick={() => onChange(i.key)}
            className={cn(
              "h-8 shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors",
              value === i.key
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-background text-foreground hover:border-primary/50",
            )}
          >
            {i.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const TIER = {
  strong: {
    label: "Strong match",
    ring: "oklch(0.62 0.16 155)",
    text: "text-emerald-700 dark:text-emerald-400",
  },
  good: { label: "Good match", ring: "oklch(0.58 0.18 265)", text: "text-primary" },
  possible: {
    label: "Worth a look",
    ring: "oklch(0.7 0.14 75)",
    text: "text-amber-700 dark:text-amber-400",
  },
} as const;

function MatchCard({ m }: { m: JobMatch }) {
  const { job } = m;
  const t = TIER[m.tier];
  const got = new Set(m.matchedSkills.map((x) => x.toLowerCase()));
  const missing = job.skills.filter((x) => !got.has(x.toLowerCase())).slice(0, 2);
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <a
      href={jobPath(job)}
      onPointerEnter={() => prefetchJobDetails(job)}
      onTouchStart={() => prefetchJobDetails(job)}
      className="group relative flex h-full gap-3 rounded-2xl border border-border bg-background p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover active:scale-[0.99] motion-reduce:transform-none"
    >
      <span className="relative h-11 w-11 shrink-0" title={`${m.score}% match`}>
        <svg viewBox="0 0 40 40" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="20" cy="20" r={r} fill="none" strokeWidth="4" className="stroke-muted" />
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="none"
            stroke={t.ring}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - m.score / 100)}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-[11px] font-extrabold text-foreground">
          {m.score}%
        </span>
      </span>
      <span className="min-w-0 flex-1 pr-4">
        <span className={cn("block text-[10px] font-bold uppercase tracking-wider", t.text)}>
          {t.label}
        </span>
        <span className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-foreground group-hover:text-primary">
          {job.title}
        </span>
        <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span className="truncate font-medium text-foreground/80">{job.companyName}</span>
          <span aria-hidden="true">·</span>
          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{job.location}</span>
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1">
          {m.matchedSkills.slice(0, 4).map((s) => (
            <span
              key={s}
              className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10.5px] font-semibold capitalize text-emerald-700 dark:text-emerald-400"
            >
              {s}
            </span>
          ))}
          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">
            <Briefcase className="h-2.5 w-2.5" aria-hidden="true" /> {job.experience}
          </span>
          <span className="text-[10.5px] text-muted-foreground">
            {relativeTime(job.postedDate)}
          </span>
        </span>
        {missing.length > 0 && (
          <span className="mt-1.5 block truncate text-[10.5px] text-muted-foreground">
            Also asks:{" "}
            <span className="font-semibold capitalize text-amber-700 dark:text-amber-400">
              {missing.join(", ")}
            </span>
          </span>
        )}
      </span>
      <ArrowUpRight
        className="absolute right-3 top-3 h-4 w-4 text-muted-foreground/60 transition-colors group-hover:text-primary"
        aria-hidden="true"
      />
    </a>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

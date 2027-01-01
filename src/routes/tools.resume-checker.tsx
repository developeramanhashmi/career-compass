import { Suspense, useEffect, useMemo, useState } from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  FileSearch,
  Lightbulb,
  Lock,
  RotateCcw,
  Sparkles,
  Target,
  X,
  XCircle,
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SITE_URL } from "@/lib/job-seo";
import { cn } from "@/lib/utils";
import {
  ROLE_PRESETS,
  checkResume,
  keywordsFromJobDescription,
  type CheckResult,
} from "@/lib/resume-check";
import { ShareRow } from "@/components/common/ToolShare";
import { AmbassadorPromo } from "@/components/ambassador/AmbassadorPromo";
import { ResumeUpload } from "@/components/resume/ResumeUpload";
import { listVisibleJobs } from "@/services/jobService";

const STORE_KEY = "js_resume_v1";
type SavedResume = { text: string; fileName: string | null; role: string };

function loadSavedResume(): SavedResume | null {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SavedResume>;
    return typeof v.text === "string" && v.text.trim().split(/\s+/).length >= 30
      ? { text: v.text, fileName: v.fileName ?? null, role: v.role ?? "" }
      : null;
  } catch {
    return null;
  }
}
function saveResume(v: SavedResume) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ ...v, text: v.text.slice(0, 30000) }));
  } catch {
    /* storage full or blocked: ignore */
  }
}
function clearSavedResume() {
  try {
    window.localStorage.removeItem(STORE_KEY);
  } catch {
    /* ignore */
  }
}

// Loaded only after the first check, so the page opens as fast as before.
const ResumeJobMatches = lazyWithRetry(() =>
  import("@/components/resume/ResumeJobMatches").then((m) => ({ default: m.ResumeJobMatches })),
);

const PATH = "/tools/resume-checker";
const TITLE = "Free ATS Resume Checker + Matching Jobs for Freshers | JobsScope";
const DESCRIPTION =
  "Upload your resume (PDF or Word) and get a free ATS score, missing keywords, simple fixes and live jobs that match your skills and experience. Made for freshers in India. No sign-up, your resume stays on your device.";

const FAQ = [
  {
    q: "Is this ATS resume checker really free?",
    a: "Yes. It is completely free, needs no sign-up and has no limit on checks.",
  },
  {
    q: "Is my resume uploaded or saved anywhere?",
    a: "No. The check runs inside your own browser. Your resume text is never sent to JobsScope or anyone else. If you tick “Remember on this device”, it is kept only in your own browser so you can see new matches next time, and you can forget it with one tap.",
  },
  {
    q: "What is an ATS score?",
    a: "Many companies use an Applicant Tracking System (ATS) to sort resumes. It looks for keywords from the job description and clear sections like Education, Skills and Experience. This score estimates how well your resume covers those things. It is a guide, not a guarantee of selection.",
  },
  {
    q: "What is a good score?",
    a: "Aim for 70 or more. Above 80 means your resume covers most keywords and basics. Only add keywords for skills you really have.",
  },
  {
    q: "How do I check my PDF resume?",
    a: "Tap “Upload resume” and choose your PDF or Word (.docx) file. The text is read inside your browser. You can also copy and paste the text into the box.",
  },
  {
    q: "How are matching jobs picked?",
    a: "We compare the skills, role and experience in your resume with every live job on JobsScope, then sort them by how closely they fit. You can change the experience level or city with one tap. Every job links to the company's own application page.",
  },
];

export const Route = createFileRoute("/tools/resume-checker")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Free ATS Resume Checker — JobsScope" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}${PATH}` },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "JobsScope Free ATS Resume Checker",
          url: `${SITE_URL}${PATH}`,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Any",
          description: DESCRIPTION,
          offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          publisher: { "@type": "Organization", name: "JobsScope", url: SITE_URL },
        },
      },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            {
              "@type": "ListItem",
              position: 2,
              name: "Resume checker",
              item: `${SITE_URL}${PATH}`,
            },
          ],
        },
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}${PATH}` }],
  }),
  component: ResumeCheckerPage,
});

type Mode = "jd" | "role";

function ResumeCheckerPage() {
  const [resume, setResume] = useState("");
  const [mode, setMode] = useState<Mode>("role");
  const [jd, setJd] = useState("");
  const [role, setRole] = useState(ROLE_PRESETS[0]!.value);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [checked, setChecked] = useState("");
  const [remember, setRemember] = useState(true);
  const [restored, setRestored] = useState(false);

  // Returning visitor: bring back the resume saved on this device and show matches right away.
  useEffect(() => {
    const saved = loadSavedResume();
    if (!saved) return;
    const p = ROLE_PRESETS.find((r) => r.value === saved.role) ?? ROLE_PRESETS[0]!;
    setResume(saved.text);
    setFileName(saved.fileName);
    setRole(p.value);
    setResult(checkResume(saved.text, p.keywords));
    setChecked(saved.text);
    setRestored(true);
  }, []);

  const forget = () => {
    clearSavedResume();
    setRestored(false);
    setRemember(false);
  };

  const preset = ROLE_PRESETS.find((r) => r.value === role)!;
  const keywords = useMemo(
    () => (mode === "jd" ? keywordsFromJobDescription(jd) : preset.keywords),
    [mode, jd, preset],
  );

  const resumeWords = resume.trim() ? resume.trim().split(/\s+/).length : 0;
  const jdTooShort = mode === "jd" && keywords.length < 5;
  const canCheck = resumeWords >= 30 && !jdTooShort;

  // Once a resume is in, warm up the job list in the background so matches show instantly.
  const hasResume = resumeWords >= 30;
  useEffect(() => {
    if (!hasResume) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
    idle(() => void listVisibleJobs().catch(() => undefined));
  }, [hasResume]);

  const run = () => {
    setResult(checkResume(resume, keywords));
    setChecked(resume);
    if (remember) saveResume({ text: resume, fileName, role });
    else clearSavedResume();
    requestAnimationFrame(() =>
      document.getElementById("result")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <>
      <PageHero
        eyebrow={
          <>
            <FileSearch className="h-3.5 w-3.5" aria-hidden="true" /> Free tool
          </>
        }
        title="Free ATS resume checker + matching jobs"
        description="Upload your resume to see your ATS score, missing keywords, simple fixes and live jobs that fit your skills, all in seconds."
      >
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Your resume never leaves your device
        </p>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {restored && (
          <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <p className="flex items-start gap-2 text-sm text-foreground">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                <b>Welcome back.</b> We loaded the resume saved on this device and refreshed your
                matches with today's jobs.
              </span>
            </p>
            <div className="flex shrink-0 gap-2">
              <a
                href="#matches"
                className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground"
              >
                See matches
              </a>
              <button
                type="button"
                onClick={forget}
                className="inline-flex h-9 items-center rounded-full border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-secondary"
              >
                Forget resume
              </button>
            </div>
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          {/* Resume */}
          <div className="border-gradient min-w-0 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="rc-resume" className="text-sm font-bold text-foreground">
                1. Your resume
              </label>
              <span className="text-xs text-muted-foreground">{resumeWords} words</span>
            </div>
            <ResumeUpload
              fileName={fileName}
              onText={(text, name) => {
                setResume(text);
                setFileName(name);
                setResult(null);
              }}
              onClear={() => {
                setResume("");
                setFileName(null);
                setResult(null);
              }}
            />
            <div className="my-3 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or paste text{" "}
              <span className="h-px flex-1 bg-border" />
            </div>
            <Textarea
              id="rc-resume"
              value={resume}
              onChange={(e) => setResume(e.target.value)}
              placeholder="Paste your full resume text here…"
              rows={fileName ? 8 : 12}
              className="min-h-[180px] text-[13px] leading-relaxed"
            />
            <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => {
                  setRemember(e.target.checked);
                  if (!e.target.checked) {
                    clearSavedResume();
                    setRestored(false);
                  }
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[oklch(0.42_0.14_258)]"
              />
              <span>
                <b className="text-foreground">Remember on this device</b> so next time you see new
                matching jobs in one tap. Saved only in this browser, never uploaded.
              </span>
            </label>
          </div>

          {/* Target */}
          <div className="border-gradient min-w-0 rounded-2xl p-4 sm:p-5">
            <p className="text-sm font-bold text-foreground">2. What are you applying for?</p>
            <div
              role="tablist"
              aria-label="Compare against"
              className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
            >
              {(
                [
                  ["role", "Choose a role"],
                  ["jd", "Paste a job description"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={mode === v}
                  onClick={() => setMode(v)}
                  className={cn(
                    "rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:text-sm",
                    mode === v
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === "role" ? (
              <div className="mt-4">
                <div className="flex flex-wrap gap-2">
                  {ROLE_PRESETS.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRole(r.value)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        role === r.value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:border-primary/50",
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs font-semibold text-muted-foreground">
                  Keywords we'll look for
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {preset.keywords.map((k) => (
                    <span
                      key={k}
                      className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <label htmlFor="rc-jd" className="sr-only">
                  Job description
                </label>
                <Textarea
                  id="rc-jd"
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  placeholder="Paste the full job description from the company's careers page…"
                  rows={10}
                  className="min-h-[200px] text-[13px] leading-relaxed"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  {jd.trim()
                    ? jdTooShort
                      ? "Paste a longer job description so we can find its main keywords."
                      : `Found ${keywords.length} keywords: ${keywords.slice(0, 8).join(", ")}${keywords.length > 8 ? "…" : ""}`
                    : "Tip: open any job on JobsScope, then copy its description from the company page."}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          <Button
            size="lg"
            onClick={run}
            disabled={!canCheck}
            className="h-12 rounded-xl text-base font-semibold sm:px-8"
          >
            <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
            Check resume &amp; find jobs
          </Button>
          {(resume || jd) && (
            <Button
              variant="ghost"
              onClick={() => {
                clearSavedResume();
                setRestored(false);
                setResume("");
                setJd("");
                setResult(null);
                setFileName(null);
                setChecked("");
              }}
            >
              <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Start again
            </Button>
          )}
          {!canCheck && resumeWords > 0 && resumeWords < 30 && (
            <p className="text-xs text-muted-foreground">
              Paste your full resume (at least 30 words).
            </p>
          )}
        </div>

        {result && (
          <Result
            result={result}
            jobsPath={mode === "role" ? preset.jobsPath : "/jobs?exp=fresher"}
          />
        )}

        {checked && (
          <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-3xl bg-muted" />}>
            <ResumeJobMatches key={checked} resume={checked} />
          </Suspense>
        )}

        {(checked || result) && <AmbassadorPromo variant="inline" className="mt-8" />}

        <Faq />
      </section>
    </>
  );
}

function scoreTone(score: number) {
  if (score >= 80)
    return { label: "Strong", color: "oklch(0.62 0.16 155)", text: "text-emerald-600" };
  if (score >= 60)
    return { label: "Good, can improve", color: "oklch(0.7 0.15 75)", text: "text-amber-600" };
  return { label: "Needs work", color: "oklch(0.62 0.2 25)", text: "text-rose-600" };
}

function Result({ result, jobsPath }: { result: CheckResult; jobsPath: string }) {
  const tone = scoreTone(result.score);
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div id="result" className="mt-8 scroll-mt-24">
      <div className="grid gap-4 lg:grid-cols-[320px_1fr] lg:gap-6">
        {/* Score */}
        <div className="border-gradient rounded-2xl p-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Your ATS score
          </p>
          <div className="relative mx-auto mt-3 h-36 w-36">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-muted"
              />
              <circle
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={tone.color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - result.score / 100)}
                style={{ transition: "stroke-dashoffset 700ms ease" }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <span>
                <span className="block text-4xl font-extrabold text-foreground">
                  {result.score}
                </span>
                <span className="text-xs text-muted-foreground">out of 100</span>
              </span>
            </div>
          </div>
          <p className={cn("mt-2 text-sm font-bold", tone.text)}>{tone.label}</p>
          <a
            href="#matches"
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary/10 px-4 text-xs font-bold text-primary transition-colors hover:bg-primary/15"
          >
            <Target className="h-3.5 w-3.5" aria-hidden="true" /> See jobs that match you
          </a>
          <ul className="mt-4 space-y-2 text-left">
            {result.parts.map((p) => (
              <li key={p.label}>
                <div className="flex justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">{p.label}</span>
                  <span className="font-semibold text-foreground">
                    {p.got}/{p.max}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[oklch(0.55_0.2_268)] to-[oklch(0.72_0.14_190)]"
                    style={{ width: `${(p.got / p.max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 space-y-4">
          {/* Keywords */}
          <div className="border-gradient rounded-2xl p-4 sm:p-5">
            <h2 className="text-sm font-bold text-foreground">
              Keywords: {result.matched.length} found, {result.missing.length} missing
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {result.matched.map((k) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                >
                  <Check className="h-3 w-3" aria-hidden="true" /> {k}
                </span>
              ))}
              {result.missing.map((k) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-500/10 px-2 py-1 text-xs font-medium text-rose-700 dark:text-rose-400"
                >
                  <X className="h-3 w-3" aria-hidden="true" /> {k}
                </span>
              ))}
            </div>
          </div>

          {/* Checklist */}
          <div className="border-gradient rounded-2xl p-4 sm:p-5">
            <h2 className="text-sm font-bold text-foreground">Resume basics</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                ...result.sections.map((s) => ({ label: s.label, ok: s.ok })),
                { label: "Phone number", ok: result.hasPhone },
                { label: "LinkedIn link", ok: result.hasLinkedIn },
                { label: "GitHub / portfolio link", ok: result.hasGithubOrPortfolio },
                { label: `Numbers & results (${result.numbers})`, ok: result.numbers >= 3 },
                { label: `Action words (${result.verbs})`, ok: result.verbs >= 4 },
                {
                  label: `Length (${result.words} words)`,
                  ok: result.words >= 250 && result.words <= 1000,
                },
              ].map((i) => (
                <li key={i.label} className="flex items-center gap-2 text-sm">
                  {i.ok ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
                  )}
                  <span className={i.ok ? "text-foreground" : "text-muted-foreground"}>
                    {i.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Tips */}
          {result.tips.length > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 sm:p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Lightbulb className="h-4 w-4 text-amber-600" aria-hidden="true" /> How to improve
              </h2>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/90">
                {result.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      {/* Next steps */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link
          to={jobsPath}
          className="group flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[oklch(0.45_0.2_268)] to-[oklch(0.5_0.14_210)] p-4 text-white shadow-card transition-transform active:scale-[0.99] sm:p-5"
        >
          <span>
            <span className="block text-sm font-bold">Browse all jobs in this role</span>
            <span className="block text-xs text-white/80">Apply on the company's own website</span>
          </span>
          <ArrowRight
            className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
        <Link
          to="/guides/$slug"
          params={{ slug: "ats-friendly-resume" }}
          className="border-gradient group flex items-center justify-between gap-3 rounded-2xl p-4 sm:p-5"
        >
          <span>
            <span className="block text-sm font-bold text-foreground">
              Read: ATS-friendly resume guide
            </span>
            <span className="block text-xs text-muted-foreground">
              Simple format rules that work
            </span>
          </span>
          <ArrowRight
            className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </div>

      <ShareRow
        className="mt-6"
        text="I just checked my resume's ATS score for free on JobsScope. Try it:"
        url={`${SITE_URL}${PATH}?ref=share`}
      />
    </div>
  );
}

function Faq() {
  return (
    <div className="mt-12">
      <h2 className="text-lg font-bold text-foreground sm:text-xl">
        Questions about the resume checker
      </h2>
      <div className="mt-4 divide-y divide-border rounded-2xl border border-border">
        {FAQ.map((f) => (
          <details key={f.q} className="group p-4 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-foreground">
              {f.q}
              <span className="text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

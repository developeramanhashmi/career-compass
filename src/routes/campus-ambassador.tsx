import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  Check,
  Copy,
  GraduationCap,
  Link2,
  Loader2,
  Megaphone,
  Search,
  Share2,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import {
  AMBASSADOR_LEVELS,
  AMBASSADOR_PERKS,
  SITE,
  TOP_PERFORMER_REWARD,
  ambassadorLink,
} from "@/config/ambassador";
import {
  applyAsAmbassador,
  fetchAmbassadorStats,
  fetchLeaderboard,
  type AmbassadorStats,
} from "@/services/ambassadors";
import { cn } from "@/lib/utils";
import { AmbassadorKit } from "@/components/ambassador/AmbassadorKit";
import { AMBASSADOR_CODE_KEY, getAmbassadorRef } from "@/lib/ambassador-ref";

const PAGE_URL = "https://jobsscope.in/campus-ambassador";
const TITLE = "Campus Ambassador Program India (Free & Remote) | JobsScope";
const DESCRIPTION =
  "Join the free JobsScope Campus Ambassador program. A remote, work-from-phone role for college students in India: share real jobs, get a certificate and LinkedIn recommendation.";
const CODE_KEY = AMBASSADOR_CODE_KEY;

const FAQ = [
  {
    q: "What is the JobsScope Campus Ambassador program?",
    a: "It is a free, remote program for college students in India. You share real fresher jobs and internships from JobsScope with your classmates using your own link, and we count how many students you help. Good work earns a certificate, a LinkedIn recommendation and monthly rewards.",
  },
  {
    q: "Who can apply?",
    a: "Any college student in India. First-year to final-year, any course. You only need a phone and a few campus groups to share in.",
  },
  {
    q: "Is it a remote or work from home role?",
    a: "Yes. Everything is done from your phone: sharing in WhatsApp and Telegram groups, LinkedIn and your college notice boards. There is no office and no fixed timing.",
  },
  {
    q: "How much time does it take?",
    a: "Most ambassadors spend 15 to 30 minutes a few times a week. You decide how much you do; your numbers simply grow with how often you share.",
  },
  {
    q: "Is it paid? Is there a stipend?",
    a: `There is no fixed stipend. The top performer each month gets a reward (${TOP_PERFORMER_REWARD}), and you earn 20% when a company you bring features a job on JobsScope.`,
  },
  {
    q: "Do I have to pay anything?",
    a: "No. Joining is completely free. We will never ask an ambassador for money.",
  },
  {
    q: "Will I get a certificate?",
    a: "Yes. You get a JobsScope Campus Ambassador certificate at the Bronze level (50 visitors), and a LinkedIn recommendation from Silver (200 visitors).",
  },
  {
    q: "How are visitors counted?",
    a: "You get a personal link. Every person who opens JobsScope from your link is counted once, even if they click it many times. Fake or bot traffic is not counted.",
  },
  {
    q: "Can I share links to other pages?",
    a: "Yes. In your ambassador kit you can pick fresher jobs, internships, the resume checker or career guides. Every link still counts visitors for you.",
  },
  {
    q: "How long is the program?",
    a: "It runs month by month. Levels are counted on all your visitors, and the top performer reward is decided every month.",
  },
];

export const Route = createFileRoute("/campus-ambassador")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: PAGE_URL },
      { property: "og:type", content: "website" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      {
        name: "keywords",
        content:
          "campus ambassador program, campus ambassador internship, campus ambassador program India, student ambassador program, remote internship for college students, work from home internship for students",
      },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://jobsscope.in/" },
            { "@type": "ListItem", position: 2, name: "Campus Ambassador Program", item: PAGE_URL },
          ],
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
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
  component: CampusAmbassadorPage,
});

const nf = new Intl.NumberFormat("en-IN");

function shareText(code: string) {
  return [
    "Job dhoondh rahe ho? 🔎",
    "JobsScope par 1,300+ real jobs hain, seedha company career pages se. Free hai, koi fee nahi.",
    "",
    `👉 ${ambassadorLink(code)}`,
  ].join("\n");
}

async function copy(text: string, label = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label);
  } catch {
    toast.error("Could not copy. Please long-press to copy.");
  }
}

/* ------------------------------- dashboard ------------------------------- */

function nextLevel(visitors: number) {
  return AMBASSADOR_LEVELS.find((l) => visitors < l.visitors) ?? null;
}
function currentLevel(visitors: number) {
  return [...AMBASSADOR_LEVELS].reverse().find((l) => visitors >= l.visitors) ?? null;
}

function MyLink({ code, stats }: { code: string; stats?: AmbassadorStats | null }) {
  const link = ambassadorLink(code);
  const visitors = stats?.visitors_total ?? 0;
  const next = nextLevel(visitors);
  const level = currentLevel(visitors);
  const prevTarget = level?.visitors ?? 0;
  const pct = next
    ? Math.min(100, Math.round(((visitors - prevTarget) / (next.visitors - prevTarget)) * 100))
    : 100;

  return (
    <div className="rounded-3xl border-gradient p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">
          Your ambassador link
        </p>
        {stats && (
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold",
              stats.status === "approved"
                ? "bg-emerald-100 text-emerald-800"
                : stats.status === "rejected"
                  ? "bg-rose-100 text-rose-800"
                  : "bg-amber-100 text-amber-800",
            )}
          >
            {stats.status === "approved"
              ? "Approved"
              : stats.status === "rejected"
                ? "Not approved"
                : "Under review"}
          </span>
        )}
      </div>
      <div className="mt-3 flex min-w-0 items-center gap-2 rounded-2xl border border-border bg-surface p-2 pl-3">
        <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">{link}</span>
        <Button
          size="sm"
          variant="secondary"
          className="shrink-0 rounded-xl"
          onClick={() => void copy(link, "Link copied")}
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy
        </Button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Button asChild className="rounded-full bg-[#25D366] text-white hover:bg-[#1fb857]">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText(code))}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon className="h-4 w-4" /> Share on WhatsApp
          </a>
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => void copy(shareText(code), "Message copied")}
        >
          <Share2 className="h-4 w-4" aria-hidden="true" /> Copy ready message
        </Button>
      </div>

      {stats && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Visitors (all)", v: stats.visitors_total },
              { label: "This month", v: stats.visitors_month },
              { label: "Apply clicks", v: stats.applies_total },
              { label: "Applies this month", v: stats.applies_month },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-surface p-3">
                <p className="text-xl font-extrabold tabular-nums text-foreground">
                  {nf.format(s.v)}
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                {level ? `${level.name} level reached` : "Starting out"}
              </span>
              <span className="text-muted-foreground">
                {next
                  ? `${nf.format(next.visitors - visitors)} more for ${next.name}`
                  : "Top level 🎉"}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all"
                style={{ width: `${Math.max(pct, 3)}%` }}
              />
            </div>
          </div>
        </>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        Bookmark your stats page:{" "}
        <a
          href={`/campus-ambassador?code=${code}`}
          className="font-semibold text-primary hover:underline"
        >
          jobsscope.in/campus-ambassador?code={code}
        </a>
      </p>
    </div>
  );
}

/* --------------------------------- form ---------------------------------- */

const EMPTY = {
  full_name: "",
  email: "",
  phone: "",
  college: "",
  city: "",
  course: "",
  grad_year: "",
  linkedin: "",
  motivation: "",
};

function ApplyForm({ onDone }: { onDone: (code: string) => void }) {
  const [f, setF] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [invitedBy, setInvitedBy] = useState<string | null>(null);
  useEffect(() => setInvitedBy(getAmbassadorRef()), []);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agree) {
      toast.error("Please accept the ambassador rules");
      return;
    }
    setBusy(true);
    try {
      const r = await applyAsAmbassador({ ...f, referred_by: invitedBy });
      toast.success(r.existing ? "Welcome back! Here is your link." : "Application received!");
      onDone(r.code);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const label = "mb-1.5 block text-xs font-semibold text-foreground";
  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6"
    >
      <h2 className="text-lg font-extrabold tracking-tight text-foreground">Apply in 1 minute</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        You get your personal link right after you apply.
      </p>
      {invitedBy && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-primary">
          <Users className="h-3.5 w-3.5" aria-hidden="true" /> Invited by a JobsScope ambassador
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className={label}>Full name *</span>
          <Input
            required
            minLength={2}
            maxLength={80}
            value={f.full_name}
            onChange={set("full_name")}
            autoComplete="name"
          />
        </label>
        <label>
          <span className={label}>Email *</span>
          <Input
            required
            type="email"
            maxLength={120}
            value={f.email}
            onChange={set("email")}
            autoComplete="email"
          />
        </label>
        <label>
          <span className={label}>WhatsApp number *</span>
          <Input
            required
            type="tel"
            inputMode="tel"
            minLength={10}
            maxLength={16}
            placeholder="98765 43210"
            value={f.phone}
            onChange={set("phone")}
            autoComplete="tel"
          />
        </label>
        <label className="sm:col-span-2">
          <span className={label}>College / University *</span>
          <Input
            required
            minLength={2}
            maxLength={140}
            value={f.college}
            onChange={set("college")}
          />
        </label>
        <label>
          <span className={label}>City *</span>
          <Input required minLength={2} maxLength={60} value={f.city} onChange={set("city")} />
        </label>
        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          <label>
            <span className={label}>Course</span>
            <Input
              maxLength={80}
              placeholder="B.Tech CSE"
              value={f.course}
              onChange={set("course")}
            />
          </label>
          <label>
            <span className={label}>Pass-out year</span>
            <Input
              maxLength={4}
              inputMode="numeric"
              placeholder="2027"
              value={f.grad_year}
              onChange={set("grad_year")}
            />
          </label>
        </div>
        <label className="sm:col-span-2">
          <span className={label}>LinkedIn profile (optional)</span>
          <Input
            type="url"
            maxLength={200}
            placeholder="https://linkedin.com/in/…"
            value={f.linkedin}
            onChange={set("linkedin")}
          />
        </label>
        <label className="sm:col-span-2">
          <span className={label}>How will you share JobsScope on campus? (optional)</span>
          <Textarea
            rows={3}
            maxLength={600}
            value={f.motivation}
            onChange={set("motivation")}
            placeholder="E.g. 4 class WhatsApp groups, placement cell, coding club…"
          />
        </label>
      </div>
      <label className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
        />
        <span>
          I will share only honestly, no spam or fake clicks. JobsScope can contact me on
          WhatsApp/email about the program.
        </span>
      </label>
      <Button type="submit" size="lg" disabled={busy} className="mt-4 w-full rounded-full">
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        )}
        Get my ambassador link
      </Button>
    </form>
  );
}

/* ------------------------- invite more ambassadors ------------------------ */

function inviteAmbassadorText(code: string, college: string) {
  return [
    "Hey! 👋 Main JobsScope ka Campus Ambassador hun.",
    "",
    `Tum bhi ban sakte ho${college && college !== "your campus" ? ` (${college} ya kisi bhi college se)` : ""}: apne college groups me real jobs share karo, aur pao certificate + LinkedIn recommendation. Bilkul free.`,
    "",
    `Apply (1 minute): ${SITE}/campus-ambassador?ref=ca-${code}`,
  ].join("\n");
}

function InviteAmbassadors({
  code,
  college,
  recruits,
}: {
  code: string;
  college: string;
  recruits?: number | undefined;
}) {
  const link = `${SITE}/campus-ambassador?ref=ca-${code}`;
  const text = inviteAmbassadorText(code, college);
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white">
          <Users className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-foreground">Build your ambassador team</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Invite friends from your college or other colleges to become ambassadors. Everyone who
            applies from this link shows up as your team, and their first visit counts as your
            visitor too.
          </p>
        </div>
        {typeof recruits === "number" && (
          <div className="shrink-0 rounded-2xl bg-surface px-3 py-2 text-center">
            <p className="text-lg font-extrabold tabular-nums text-foreground">
              {nf.format(recruits)}
            </p>
            <p className="text-[10px] font-medium text-muted-foreground">in your team</p>
          </div>
        )}
      </div>
      <div className="mt-3 flex min-w-0 items-center gap-2 rounded-2xl border border-border bg-surface p-2 pl-3">
        <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground sm:text-sm">
          {link}
        </span>
        <Button
          size="sm"
          variant="secondary"
          className="shrink-0 rounded-xl"
          onClick={() => void copy(link, "Invite link copied")}
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy
        </Button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Button asChild className="rounded-full bg-[#25D366] text-white hover:bg-[#1fb857]">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon className="h-4 w-4" /> Invite on WhatsApp
          </a>
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => void copy(text, "Invite message copied")}
        >
          <Share2 className="h-4 w-4" aria-hidden="true" /> Copy invite message
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------ leaderboard ------------------------------ */

function Leaderboard() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const q = useQuery({
    queryKey: ["ambassador-leaderboard"],
    queryFn: () => fetchLeaderboard(0),
    enabled: ready,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const rows = q.data ?? [];
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-700">
          <Trophy className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-bold text-foreground">This month's leaderboard</h2>
          <p className="text-xs text-muted-foreground">
            Top approved ambassadors by unique visitors
          </p>
        </div>
      </div>
      {q.isPending ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-2xl bg-secondary" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-surface p-4 text-center text-sm text-muted-foreground">
          The race just started. Be the first name here!
        </p>
      ) : (
        <ol className="mt-4 space-y-2">
          {rows.map((r, i) => (
            <li
              key={`${r.first_name}-${i}`}
              className="flex min-w-0 items-center gap-3 rounded-2xl bg-surface px-3 py-2.5"
            >
              <span
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold",
                  i === 0
                    ? "bg-amber-400 text-amber-950"
                    : i === 1
                      ? "bg-slate-300 text-slate-900"
                      : i === 2
                        ? "bg-orange-300 text-orange-950"
                        : "bg-secondary text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{r.first_name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{r.college}</p>
              </div>
              <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">
                {nf.format(r.visitors)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ---------------------------------- page ---------------------------------- */

function CampusAmbassadorPage() {
  const [code, setCode] = useState<string | null>(null);
  const [lookup, setLookup] = useState("");

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("code");
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(CODE_KEY);
    } catch {
      /* ignore */
    }
    const c = (fromUrl || saved || "")
      .toLowerCase()
      .replace(/^ca-/, "")
      .replace(/[^a-z0-9]/g, "");
    if (c) setCode(c);
  }, []);

  const remember = (c: string) => {
    setCode(c);
    try {
      localStorage.setItem(CODE_KEY, c);
    } catch {
      /* ignore */
    }
    requestAnimationFrame(() =>
      document.getElementById("my-link")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const statsQ = useQuery({
    queryKey: ["ambassador-stats", code],
    queryFn: () => fetchAmbassadorStats(code as string),
    enabled: Boolean(code),
    staleTime: 60_000,
    retry: false,
  });

  useEffect(() => {
    if (code && statsQ.isSuccess && statsQ.data === null) {
      toast.error("We couldn't find that ambassador code");
      setCode(null);
      try {
        localStorage.removeItem(CODE_KEY);
      } catch {
        /* ignore */
      }
    }
  }, [code, statsQ.isSuccess, statsQ.data]);

  const steps = [
    {
      icon: GraduationCap,
      title: "Apply",
      text: "Fill the short form. You get your own JobsScope link instantly.",
    },
    {
      icon: Megaphone,
      title: "Share on campus",
      text: "Post in class groups, placement cell and clubs. Real jobs, so people actually use it.",
    },
    {
      icon: BarChart3,
      title: "Track & earn",
      text: "Watch your visitors grow here, unlock levels and win monthly rewards.",
    },
  ];

  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" /> For college students
          </>
        }
        title="JobsScope Campus Ambassador Program"
        description="A free, remote campus ambassador role for college students in India. Help your friends find real jobs from company career pages and earn a certificate, a LinkedIn recommendation and monthly rewards."
      >
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button asChild size="lg" variant="secondary" className="rounded-full">
            <a href={code ? "#my-link" : "#apply"}>
              {code ? "See my link & stats" : "Apply now"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80 sm:ml-2">
            <span className="inline-flex items-center gap-1">
              <Check className="h-3.5 w-3.5" aria-hidden="true" /> No fee, ever
            </span>
            <span className="inline-flex items-center gap-1">
              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Work from your phone
            </span>
          </div>
        </div>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-3 sm:grid-cols-3">
          {steps.map((s, i) => (
            <article
              key={s.title}
              className="rounded-3xl border border-border bg-card p-5 shadow-card"
            >
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
                  <s.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Step {i + 1}
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-foreground">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0 space-y-6">
            <div id="my-link" className="scroll-mt-24">
              {code ? (
                statsQ.isPending ? (
                  <div className="grid h-48 place-items-center rounded-3xl border border-border bg-card">
                    <Loader2
                      className="h-5 w-5 animate-spin text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                ) : statsQ.isError ? (
                  <MyLink code={code} />
                ) : (
                  <div className="space-y-6">
                    <MyLink code={code} stats={statsQ.data} />
                    <InviteAmbassadors
                      code={code}
                      college={statsQ.data?.college || ""}
                      recruits={statsQ.data?.recruits}
                    />
                    <AmbassadorKit
                      code={code}
                      name={statsQ.data?.first_name || "a friend"}
                      college={statsQ.data?.college || "your campus"}
                    />
                  </div>
                )
              ) : (
                <div id="apply" className="scroll-mt-24 space-y-4">
                  <ApplyForm onDone={remember} />
                  <div className="rounded-3xl border border-border bg-gradient-to-br from-emerald-50 to-cyan-50 p-5 dark:from-emerald-950/30 dark:to-cyan-950/30">
                    <p className="text-xs font-bold uppercase tracking-wider text-primary">
                      Right after you apply
                    </p>
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {[
                        "Your personal link and live visitor count",
                        "A QR poster with your name for status and notice boards",
                        "Ready messages for class groups, friends and the placement cell",
                        "A simple weekly plan so you know what to do",
                      ].map((t) => (
                        <li key={t} className="flex items-start gap-2 text-sm text-foreground">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {code ? (
              <button
                type="button"
                onClick={() => {
                  setCode(null);
                  try {
                    localStorage.removeItem(CODE_KEY);
                  } catch {
                    /* ignore */
                  }
                }}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Not you? Apply with another account
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const c = lookup
                    .trim()
                    .toLowerCase()
                    .replace(/^.*ref=/, "")
                    .replace(/^ca-/, "")
                    .replace(/[^a-z0-9]/g, "");
                  if (c) remember(c);
                }}
                className="flex flex-col gap-2 rounded-3xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
              >
                <p className="text-xs font-semibold text-foreground sm:mr-1 sm:w-40 sm:shrink-0">
                  Already an ambassador?
                </p>
                <Input
                  value={lookup}
                  onChange={(e) => setLookup(e.target.value)}
                  placeholder="Your code or link"
                  className="bg-card"
                />
                <Button type="submit" variant="outline" className="shrink-0 rounded-full">
                  <Search className="h-4 w-4" aria-hidden="true" /> See my stats
                </Button>
              </form>
            )}
          </div>

          <div className="min-w-0 space-y-6">
            <Leaderboard />
            <div className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
                  <Award className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-bold text-foreground">Levels</h2>
              </div>
              <ul className="mt-4 space-y-2">
                {AMBASSADOR_LEVELS.map((l) => (
                  <li key={l.id} className="flex items-start gap-3 rounded-2xl bg-surface p-3">
                    <span
                      className={cn(
                        "shrink-0 rounded-full bg-gradient-to-br px-2.5 py-1 text-[11px] font-extrabold",
                        l.tone,
                      )}
                    >
                      {l.name}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        {nf.format(l.visitors)} visitors
                      </p>
                      <p className="text-xs text-muted-foreground">{l.reward}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border/60 bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="mb-10 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                What is a campus ambassador program?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                A campus ambassador represents a company or product in their college. At JobsScope,
                that means telling classmates about real fresher jobs and internships taken straight
                from company career pages, so they can apply on the employer's own website without
                agents or fees.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                It works like a remote, part-time marketing internship: you plan what to share, post
                it in your groups and see your own numbers grow. It is a real point for your resume
                and a good way to learn digital marketing while you study.
              </p>
              <p className="mt-3 text-sm">
                <Link
                  to="/guides/$slug"
                  params={{ slug: "campus-ambassador-program-india" }}
                  className="font-semibold text-primary hover:underline"
                >
                  Read the guide: how to get selected as a campus ambassador →
                </Link>
              </p>
            </div>
            <div className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-card">
              <h3 className="text-sm font-bold text-foreground">Skills you will build</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {[
                  "Social media marketing",
                  "Communication",
                  "Community building",
                  "Content writing",
                  "Campaign planning",
                  "Reading your own analytics",
                ].map((t) => (
                  <li
                    key={t}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground"
                  >
                    {t}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Open to every year and course: B.Tech, BCA, B.Com, BBA, BA, B.Sc, MBA and more.
              </p>
            </div>
          </div>

          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            What you get
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {AMBASSADOR_PERKS.map((p) => (
              <article
                key={p.title}
                className="rounded-3xl border border-border bg-card p-5 shadow-card"
              >
                <BadgeCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-bold text-foreground">{p.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {p.title === "Top performer reward"
                    ? `${TOP_PERFORMER_REWARD}. ${p.text}`
                    : p.text}
                </p>
              </article>
            ))}
          </div>

          <div className="mx-auto mt-10 max-w-3xl">
            <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              Campus ambassador FAQs
            </h2>
            <div className="mt-5 space-y-3">
              {FAQ.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-2xl border border-border bg-card p-4 open:shadow-card"
                >
                  <summary className="cursor-pointer list-none text-sm font-semibold text-foreground marker:hidden">
                    {f.q}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> Looking for a job instead?{" "}
              <Link to="/jobs" className="font-semibold text-primary hover:underline">
                Browse jobs
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

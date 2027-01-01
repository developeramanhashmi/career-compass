import { Suspense, useEffect, useMemo, useState } from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import {
  Check,
  Copy,
  ImageIcon,
  Linkedin,
  Loader2,
  MessageSquareText,
  Send,
  Share2,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { AMBASSADOR_DESTINATIONS, ambassadorLink } from "@/config/ambassador";
import { cn } from "@/lib/utils";

const PosterMaker = lazyWithRetry(() => import("./PosterMaker"));

type DestId = (typeof AMBASSADOR_DESTINATIONS)[number]["id"];

const TEMPLATES = [
  { id: "group", label: "Class group" },
  { id: "friend", label: "Friend (Hinglish)" },
  { id: "placement", label: "Placement cell" },
  { id: "social", label: "LinkedIn / Insta" },
] as const;
type TemplateId = (typeof TEMPLATES)[number]["id"];

const PITCH: Record<DestId, { en: string; hi: string }> = {
  home: {
    en: "Real jobs from company career pages, updated every day",
    hi: "roz ki real jobs, seedha company career pages se",
  },
  freshers: {
    en: "Fresher and entry-level jobs for our batch",
    hi: "freshers ke liye latest jobs",
  },
  intern: {
    en: "Latest internships from real companies",
    hi: "real companies ki latest internships",
  },
  resume: {
    en: "A free ATS resume checker that shows your score and missing keywords",
    hi: "free ATS resume checker, score aur missing keywords batata hai",
  },
  guides: {
    en: "Free guides on resumes, off-campus placement and spotting fake job offers",
    hi: "resume, off-campus placement aur fake job offers par free guides",
  },
};

function message(t: TemplateId, dest: DestId, link: string, name: string, college: string) {
  const p = PITCH[dest];
  switch (t) {
    case "group":
      return [
        "📢 Useful for everyone looking for jobs/internships",
        "",
        `${p.en}. 100% free, no sign-up, and you apply directly on the company's website.`,
        "",
        `👉 ${link}`,
        "",
        "Save it and share with your friends 🙌",
      ].join("\n");
    case "friend":
      return [
        "Bhai/Behen, ye dekh 👇",
        "",
        `JobsScope par ${p.hi}. Bilkul free hai, koi fee ya agent nahi.`,
        "",
        `👉 ${link}`,
      ].join("\n");
    case "placement":
      return [
        "Respected Sir/Ma'am,",
        "",
        `I am ${name || "a student"}${college ? ` from ${college}` : ""}, Campus Ambassador for JobsScope (jobsscope.in). It lists genuine jobs and internships directly from company career pages, free for students, with no agents or fees.`,
        "",
        `It may help our students with off-campus opportunities: ${link}`,
        "",
        "If useful, could this be shared in the placement group? Colleges can also add a free live jobs box to their website: https://jobsscope.in/for-colleges",
        "",
        "Thank you.",
      ].join("\n");
    case "social":
      return [
        `Students and freshers: ${p.en.charAt(0).toLowerCase()}${p.en.slice(1)} 🎯`,
        "",
        "I'm a Campus Ambassador for JobsScope. Every listing comes from the company's own careers page, so you apply directly. No fees, no agents.",
        "",
        `🔗 ${link}`,
        "",
        "#jobs #freshers #internship #placement #jobsscope",
      ].join("\n");
  }
}

async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label);
  } catch {
    toast.error("Could not copy. Please long-press to copy.");
  }
}

/* -------------------------------- share kit ------------------------------- */

export function ShareKit({ code, name, college }: { code: string; name: string; college: string }) {
  const [dest, setDest] = useState<DestId>("home");
  const [tpl, setTpl] = useState<TemplateId>("group");
  const link = ambassadorLink(code, AMBASSADOR_DESTINATIONS.find((d) => d.id === dest)!.path);
  const auto = useMemo(
    () => message(tpl, dest, link, name, college),
    [tpl, dest, link, name, college],
  );
  const [text, setText] = useState(auto);
  useEffect(() => setText(auto), [auto]);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && "share" in navigator), []);

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-card text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="min-w-0 space-y-4">
      <div>
        <p className="mb-1.5 text-xs font-semibold text-foreground">1. Where should it open?</p>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {AMBASSADOR_DESTINATIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDest(d.id)}
              className={chip(dest === d.id)}
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {AMBASSADOR_DESTINATIONS.find((d) => d.id === dest)!.hint}. Every visit counts for you.
        </p>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-foreground">
          2. Who are you sending it to?
        </p>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTpl(t.id)}
              className={chip(tpl === t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold text-foreground">
          3. Edit if you like, then share
        </p>
        <Textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="text-sm leading-relaxed"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Button asChild className="rounded-full bg-[#25D366] text-white hover:bg-[#1fb857]">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon className="h-4 w-4" /> WhatsApp
          </a>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text.replace(link, "").trim())}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Send className="h-4 w-4" aria-hidden="true" /> Telegram
          </a>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Linkedin className="h-4 w-4" aria-hidden="true" /> LinkedIn
          </a>
        </Button>
        {canShare ? (
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => void navigator.share({ text }).catch(() => undefined)}
          >
            <Share2 className="h-4 w-4" aria-hidden="true" /> More
          </Button>
        ) : (
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => void copy(text, "Message copied")}
          >
            <Copy className="h-4 w-4" aria-hidden="true" /> Copy
          </Button>
        )}
      </div>
      {canShare && (
        <button
          type="button"
          onClick={() => void copy(text, "Message copied")}
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy message
        </button>
      )}
    </div>
  );
}

/* --------------------------------- missions -------------------------------- */

const MISSIONS = [
  {
    id: "groups",
    title: "Share in 3 class or batch WhatsApp groups",
    tip: "Use the Class group message.",
  },
  {
    id: "status",
    title: "Put your poster on WhatsApp status",
    tip: "Download it from the Poster tab.",
  },
  {
    id: "story",
    title: "Post an Instagram story with your link",
    tip: "Add your link as a link sticker.",
  },
  {
    id: "placement",
    title: "Send the message to your placement cell or TPO",
    tip: "Use the Placement cell message.",
  },
  {
    id: "friends",
    title: "Send fresher jobs to 5 final-year friends",
    tip: "Pick Fresher jobs + Friend message.",
  },
  {
    id: "club",
    title: "Ask a club or society to share it once",
    tip: "Coding club, E-cell, NSS, cultural club…",
  },
] as const;

function weekKey() {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return `js_ca_missions_${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function Missions() {
  const [done, setDone] = useState<string[]>([]);
  const [key, setKey] = useState("");
  useEffect(() => {
    const k = weekKey();
    setKey(k);
    try {
      setDone(JSON.parse(localStorage.getItem(k) || "[]") as string[]);
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = (id: string) =>
    setDone((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  const pct = Math.round((done.length / MISSIONS.length) * 100);

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">
          {done.length}/{MISSIONS.length} done this week
        </span>
        <span className="text-muted-foreground">Resets every Monday</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ul className="mt-3 space-y-2">
        {MISSIONS.map((m) => {
          const on = done.includes(m.id);
          return (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => toggle(m.id)}
                aria-pressed={on}
                className={cn(
                  "flex w-full min-w-0 items-start gap-3 rounded-2xl border p-3 text-left transition-colors",
                  on
                    ? "border-primary/30 bg-accent"
                    : "border-border bg-surface hover:border-foreground/20",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40",
                  )}
                >
                  {on && <Check className="h-3 w-3" aria-hidden="true" />}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block text-sm font-semibold text-foreground",
                      on && "line-through opacity-70",
                    )}
                  >
                    {m.title}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">{m.tip}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ----------------------------------- kit ----------------------------------- */

const TABS = [
  { id: "share", label: "Share", icon: MessageSquareText },
  { id: "poster", label: "Poster", icon: ImageIcon },
  { id: "missions", label: "Plan", icon: Target },
] as const;

export function AmbassadorKit({
  code,
  name,
  college,
}: {
  code: string;
  name: string;
  college: string;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("share");
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
      <h2 className="text-base font-bold text-foreground">Your ambassador kit</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Ready messages, a QR poster and a simple weekly plan.
      </p>
      <div role="tablist" className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors",
              tab === t.id
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <t.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">
        {tab === "share" && <ShareKit code={code} name={name} college={college} />}
        {tab === "poster" && (
          <Suspense
            fallback={
              <div className="grid h-40 place-items-center">
                <Loader2
                  className="h-5 w-5 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            }
          >
            <PosterMaker link={ambassadorLink(code)} name={name} college={college} code={code} />
          </Suspense>
        )}
        {tab === "missions" && <Missions />}
      </div>
    </div>
  );
}

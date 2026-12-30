import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Download, Instagram, RefreshCw, Smartphone, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/admin/fields";
import { cn } from "@/lib/utils";
import { CardStylePicker as StylePicker, StatToggle } from "@/components/admin/CardStylePicker";
import { isJobLive, type AdminJob } from "@/services/adminData";
import {
  CARD_SIZES,
  downloadCanvas,
  drawSocialCard,
  statFor,
  ensureCardFonts,
  jobTag,
  type CardSize,
  type CardStyle,
} from "@/lib/social-card";

/* ------------------------------------------------------------------ themes */

interface ThemeDef {
  value: string;
  label: string;
  heading: string;
  headline: [string, string];
  eyebrow: string;
  sub: string;
  tags: string[];
  match: (j: AdminJob) => boolean;
}

const isFresher = (j: AdminJob) =>
  j.job_type === "Internship" ||
  j.experience === "Fresher" ||
  j.experience === "Internship" ||
  j.experience === "0-1 years" ||
  /\b(intern|graduate|fresher|trainee|apprentice)\b/i.test(j.title);

const THEMES: ThemeDef[] = [
  {
    value: "freshers",
    headline: ["Fresher jobs", "hiring this week"] as [string, string],
    eyebrow: "Off-campus · Freshers",
    label: "Freshers & internships",
    heading: "Fresher jobs hiring now",
    sub: "Entry-level roles & internships",
    tags: ["#fresherjobs", "#internship", "#offcampus", "#campushiring", "#jobsforfreshers"],
    match: isFresher,
  },
  {
    value: "tech",
    headline: ["Tech jobs", "open right now"] as [string, string],
    eyebrow: "Software · Cloud · DevOps",
    label: "Software & tech",
    heading: "Tech jobs open today",
    sub: "Software, cloud & DevOps roles",
    tags: ["#softwarejobs", "#itjobs", "#developerjobs", "#techjobs", "#sdejobs"],
    match: (j) =>
      ["Software Development", "Web Development", "DevOps", "Cloud", "Cybersecurity"].includes(
        j.domain,
      ) || /\b(engineer|developer|sde)\b/i.test(j.title),
  },
  {
    value: "data",
    headline: ["Data & AI jobs", "hiring today"] as [string, string],
    eyebrow: "Analytics · Data · ML",
    label: "Data & AI",
    heading: "Data & AI jobs",
    sub: "Analyst, data science & ML roles",
    tags: ["#datasciencejobs", "#dataanalyst", "#aijobs", "#analyticsjobs"],
    match: (j) =>
      ["Data Analytics", "Data Science"].includes(j.domain) ||
      /\b(data|machine learning|ml|ai|analytics)\b/i.test(j.title),
  },
  {
    value: "remote",
    headline: ["Remote & hybrid", "jobs this week"] as [string, string],
    eyebrow: "Work from anywhere",
    label: "Remote & hybrid",
    heading: "Remote & hybrid jobs",
    sub: "Work from home or hybrid",
    tags: ["#remotejobs", "#workfromhome", "#wfhjobs", "#hybridjobs"],
    match: (j) => j.work_mode === "Remote" || j.work_mode === "Hybrid",
  },
  {
    value: "latest",
    headline: ["New jobs", "dropped this week"] as [string, string],
    eyebrow: "Fresh openings",
    label: "Latest from all",
    heading: "New jobs this week",
    sub: "Fresh openings from top companies",
    tags: ["#hiring", "#jobsearch", "#careers", "#jobupdates"],
    match: () => true,
  },
];

const BASE_TAGS = ["#jobsinindia", "#jobalert", "#hiringnow", "#jobsscope"];

type Size = CardSize;
const SIZES = CARD_SIZES;

const shortLocation = (loc: string) => {
  const first = (loc.split(/[;|,]/)[0] ?? loc).trim();
  return first.length > 22 ? `${first.slice(0, 21)}…` : first;
};

/* -------------------------------------------------------------- component */

export function InstagramPostPanel({
  jobs,
  companyName,
}: {
  jobs: AdminJob[];
  companyName: Map<string, string>;
}) {
  const today = useMemo(() => new Date(), []);
  const [themeValue, setThemeValue] = useState(() => THEMES[today.getDay() % THEMES.length]!.value);
  const [size, setSize] = useState<Size>("post");
  const [style, setStyle] = useState<CardStyle>("midnight");
  const [count, setCount] = useState("5");
  const [seed, setSeed] = useState(0);
  const [preview, setPreview] = useState("");
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const theme = THEMES.find((t) => t.value === themeValue)!;
  const n =
    size === "story"
      ? Math.min(Number(count) + 1, 7)
      : size === "square"
        ? Math.min(Number(count), 4)
        : Number(count);

  const live = useMemo(
    () =>
      jobs
        .filter(isJobLive)
        .filter((j) => !j.is_demo && theme.match(j))
        .sort((a, b) => b.posted_at.localeCompare(a.posted_at)),
    [jobs, theme],
  );
  const [showStat, setShowStat] = useState(true);
  const stat = showStat ? statFor(live.length, "live jobs") : undefined;

  const picked = useMemo(() => {
    const seen = new Set<string>();
    const out: AdminJob[] = [];
    for (const j of live.slice(seed * 3)) {
      if (seen.has(j.company_id)) continue;
      seen.add(j.company_id);
      out.push(j);
      if (out.length >= n) break;
    }
    return out;
  }, [live, n, seed]);

  const dateLabel = today.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  useEffect(() => {
    if (!picked.length) {
      setPreview("");
      return;
    }
    let cancelled = false;
    void ensureCardFonts().then(() => {
      if (cancelled) return;
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvasRef.current = canvas;
      drawSocialCard(canvas, {
        size,
        style,
        headline: theme.headline,
        eyebrow: theme.eyebrow,
        sub: theme.sub,
        dateLabel,
        ctaNote: "Link in bio",
        stat,
        jobs: picked.map((j) => ({
          title: j.title,
          company: companyName.get(j.company_id) ?? "",
          location: shortLocation(j.location),
          tag: jobTag(j),
        })),
      });
      setPreview(canvas.toDataURL("image/png"));
    });
    return () => {
      cancelled = true;
    };
  }, [picked, size, style, theme, companyName, dateLabel, stat?.value]);

  const caption = useMemo(() => {
    const lines = picked.map(
      (j, i) =>
        `${i + 1}. ${j.title} – ${companyName.get(j.company_id) ?? ""} (${shortLocation(j.location)})`,
    );
    return [
      `${theme.heading} 🚀`,
      "",
      lines.join("\n"),
      "",
      "✅ Every job is from the company's official careers page",
      "✅ 100% free, apply directly on the company website",
      "🚫 Never pay anyone for a job",
      "",
      "👉 Apply links: jobsscope.in (link in bio)",
      "💾 Save this post and share it with a friend who needs a job",
      "",
      [...theme.tags, ...BASE_TAGS].join(" "),
    ].join("\n");
  }, [picked, theme, companyName]);
  const text = edited ?? caption;

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    downloadCanvas(
      canvas,
      `jobsscope-${theme.value}-${size}-${today.toISOString().slice(0, 10)}.png`,
      () => toast.success("Image downloaded"),
    );
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Caption copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-card">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#833AB4] via-[#C13584] to-[#F77737] p-5 text-white sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#C13584] shadow-lg">
            <Instagram className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight">Instagram post maker</h2>
            <p className="mt-0.5 text-sm text-white/85">
              Pick a theme, download the image, copy the caption, post it. Works for Facebook and
              YouTube Community too.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="min-w-0">
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  setThemeValue(t.value);
                  setSeed(0);
                  setEdited(null);
                }}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                  themeValue === t.value
                    ? "border-[#C13584] bg-[#C13584] text-white"
                    : "border-border bg-background text-foreground hover:border-[#C13584]/50",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Field label="Size" htmlFor="ig-size">
              <div id="ig-size" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
                {(["post", "square", "story"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold",
                      size === s
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground",
                    )}
                  >
                    {s === "story" ? (
                      <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {s === "post" ? "4:5" : s === "square" ? "1:1" : "Story"}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Jobs on image" htmlFor="ig-count">
              <NativeSelect
                id="ig-count"
                value={count}
                onChange={(v) => {
                  setCount(v);
                  setEdited(null);
                }}
                options={["3", "4", "5", "6"].map((v) => ({ value: v, label: `${v} jobs` }))}
              />
            </Field>
          </div>

          <StylePicker value={style} onChange={setStyle} className="mt-4" />
          <StatToggle checked={showStat} onChange={setShowStat} count={live.length} />

          {picked.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No live jobs match this theme right now. Pick another theme.
            </p>
          ) : (
            <>
              <Textarea
                aria-label="Instagram caption"
                value={text}
                onChange={(e) => setEdited(e.target.value)}
                rows={14}
                className="mt-5 text-[13px] leading-relaxed"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {text.length} / 2200 characters{edited !== null && " · edited by you"}. Instagram
                links in captions don't open, so the caption says "link in bio". Put
                jobsscope.in/?ref=instagram in your bio.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={download} className="bg-[#C13584] text-white hover:bg-[#a52b70]">
                  <Download className="mr-1.5 h-4 w-4" aria-hidden="true" /> Download image
                </Button>
                <Button variant="outline" onClick={copy}>
                  {copied ? (
                    <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  )}
                  {copied ? "Copied" : "Copy caption"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSeed((s) => s + 1);
                    setEdited(null);
                  }}
                >
                  <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Other jobs
                </Button>
              </div>
            </>
          )}
        </div>

        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Preview · {SIZES[size].label}
          </p>
          {preview ? (
            <img
              src={preview}
              alt="Instagram image preview"
              className={cn(
                "mx-auto w-full rounded-xl border border-border shadow-sm lg:sticky lg:top-24",
                size === "story"
                  ? "max-w-[280px]"
                  : size === "square"
                    ? "max-w-[400px]"
                    : "max-w-[380px]",
              )}
            />
          ) : (
            <div className="grid aspect-[4/5] place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              Nothing to preview yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

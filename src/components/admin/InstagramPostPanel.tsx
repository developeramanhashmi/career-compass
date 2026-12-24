import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Download, Instagram, RefreshCw, Smartphone, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/admin/fields";
import { cn } from "@/lib/utils";
import { isJobLive, type AdminJob } from "@/services/adminData";

/* ------------------------------------------------------------------ themes */

interface ThemeDef {
  value: string;
  label: string;
  heading: string;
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
    label: "Freshers & internships",
    heading: "Fresher jobs hiring now",
    sub: "Entry-level roles & internships",
    tags: ["#fresherjobs", "#internship", "#offcampus", "#campushiring", "#jobsforfreshers"],
    match: isFresher,
  },
  {
    value: "tech",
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
    label: "Remote & hybrid",
    heading: "Remote & hybrid jobs",
    sub: "Work from home or hybrid",
    tags: ["#remotejobs", "#workfromhome", "#wfhjobs", "#hybridjobs"],
    match: (j) => j.work_mode === "Remote" || j.work_mode === "Hybrid",
  },
  {
    value: "latest",
    label: "Latest from all",
    heading: "New jobs this week",
    sub: "Fresh openings from top companies",
    tags: ["#hiring", "#jobsearch", "#careers", "#jobupdates"],
    match: () => true,
  },
];

const BASE_TAGS = ["#jobsinindia", "#jobalert", "#hiringnow", "#jobsscope"];

type Size = "post" | "story";
const SIZES: Record<Size, { w: number; h: number; label: string }> = {
  post: { w: 1080, h: 1350, label: "Feed post 4:5" },
  story: { w: 1080, h: 1920, label: "Story / Reel 9:16" },
};

const shortLocation = (loc: string) => {
  const first = (loc.split(/[;|,]/)[0] ?? loc).trim();
  return first.length > 22 ? `${first.slice(0, 21)}…` : first;
};

/* ------------------------------------------------------------- drawing */

const FONT = `"Segoe UI", Roboto, "Helvetica Neue", Arial, system-ui, sans-serif`;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function drawCard(
  canvas: HTMLCanvasElement,
  opts: {
    size: Size;
    theme: ThemeDef;
    jobs: AdminJob[];
    companyName: Map<string, string>;
    dateLabel: string;
  },
) {
  const { w, h } = SIZES[opts.size];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const story = opts.size === "story";

  // Background gradient + soft glows
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#1b1554");
  bg.addColorStop(0.45, "#2d1f7a");
  bg.addColorStop(1, "#0f5b6e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const glow = (x: number, y: number, r: number, c: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  glow(120, 80, 520, "rgba(124,92,255,0.55)");
  glow(w - 60, h * 0.35, 480, "rgba(45,212,191,0.35)");
  glow(w * 0.4, h, 520, "rgba(236,72,153,0.25)");

  const pad = 72;
  let y = story ? 170 : 92;

  // Brand
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, pad, y, 64, 64, 18);
  ctx.fill();
  ctx.fillStyle = "#2d1f7a";
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JS", pad + 32, y + 33);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 36px ${FONT}`;
  ctx.fillText("JobsScope", pad + 84, y + 22);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `500 22px ${FONT}`;
  ctx.fillText("jobs from company career pages", pad + 84, y + 50);

  // Date pill
  ctx.font = `700 22px ${FONT}`;
  const dw = ctx.measureText(opts.dateLabel).width + 40;
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, w - pad - dw, y + 12, dw, 42, 21);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(opts.dateLabel, w - pad - dw + 20, y + 34);

  // Heading
  y += story ? 150 : 128;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#5eead4";
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(opts.theme.sub.toUpperCase(), pad, y);
  y += 72;
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 68px ${FONT}`;
  ctx.fillText(fit(ctx, opts.theme.heading, w - pad * 2), pad, y);
  y += 44;

  // Job cards
  const rows = opts.jobs;
  const footerH = story ? 330 : 200;
  const avail = h - y - footerH;
  const gap = 18;
  const cardH = Math.min(
    story ? 150 : 132,
    (avail - gap * (rows.length - 1)) / Math.max(rows.length, 1),
  );
  const used = rows.length * cardH + gap * (rows.length - 1);
  const top = y + Math.max(0, (avail - used) / 2);
  rows.forEach((j, i) => {
    const cy = top + i * (cardH + gap);
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    roundRect(ctx, pad, cy, w - pad * 2, cardH, 26);
    ctx.fill();
    // number bubble
    const bx = pad + 28;
    const grad = ctx.createLinearGradient(bx, cy, bx + 64, cy + 64);
    grad.addColorStop(0, "#6d4aff");
    grad.addColorStop(1, "#14b8a6");
    ctx.fillStyle = grad;
    roundRect(ctx, bx, cy + (cardH - 64) / 2, 64, 64, 18);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 30px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), bx + 32, cy + cardH / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const tx = bx + 92;
    const tw = w - pad - tx - 28;
    ctx.fillStyle = "#111827";
    ctx.font = `800 ${cardH < 110 ? 30 : 34}px ${FONT}`;
    ctx.fillText(fit(ctx, j.title, tw), tx, cy + cardH / 2 - 4);
    const company = opts.companyName.get(j.company_id) ?? "";
    const meta = [
      company,
      shortLocation(j.location),
      j.work_mode && j.work_mode !== "On-site" ? j.work_mode : "",
    ]
      .filter(Boolean)
      .join("  ·  ");
    ctx.fillStyle = "#4b5563";
    ctx.font = `600 ${cardH < 110 ? 22 : 25}px ${FONT}`;
    ctx.fillText(fit(ctx, meta, tw), tx, cy + cardH / 2 + 34);
  });

  // Footer
  const fy = h - footerH + (story ? 60 : 36);
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText("Apply free on the company's own website", pad, fy + 10);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText("No agents · No fees · Never pay for a job offer", pad, fy + 52);

  const cta = "jobsscope.in  →  link in bio";
  ctx.font = `800 30px ${FONT}`;
  const cw = ctx.measureText(cta).width + 64;
  const cg = ctx.createLinearGradient(pad, 0, pad + cw, 0);
  cg.addColorStop(0, "#ffffff");
  cg.addColorStop(1, "#ccfbf1");
  ctx.fillStyle = cg;
  roundRect(ctx, pad, fy + 82, cw, 68, 34);
  ctx.fill();
  ctx.fillStyle = "#2d1f7a";
  ctx.textBaseline = "middle";
  ctx.fillText(cta, pad + 32, fy + 117);
}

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
  const [count, setCount] = useState("5");
  const [seed, setSeed] = useState(0);
  const [preview, setPreview] = useState("");
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const theme = THEMES.find((t) => t.value === themeValue)!;
  const n = size === "story" ? Math.min(Number(count) + 1, 7) : Number(count);

  const picked = useMemo(() => {
    const live = jobs
      .filter(isJobLive)
      .filter((j) => !j.is_demo && theme.match(j))
      .sort((a, b) => b.posted_at.localeCompare(a.posted_at));
    const seen = new Set<string>();
    const out: AdminJob[] = [];
    for (const j of live.slice(seed * 3)) {
      if (seen.has(j.company_id)) continue;
      seen.add(j.company_id);
      out.push(j);
      if (out.length >= n) break;
    }
    return out;
  }, [jobs, theme, n, seed]);

  const dateLabel = today.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  useEffect(() => {
    if (!picked.length) {
      setPreview("");
      return;
    }
    const canvas = canvasRef.current ?? document.createElement("canvas");
    canvasRef.current = canvas;
    drawCard(canvas, { size, theme, jobs: picked, companyName, dateLabel });
    setPreview(canvas.toDataURL("image/png"));
  }, [picked, size, theme, companyName, dateLabel]);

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
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `jobsscope-${theme.value}-${size}-${today.toISOString().slice(0, 10)}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast.success("Image downloaded");
    }, "image/png");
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
              <div id="ig-size" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
                {(["post", "story"] as const).map((s) => (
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
                    {s === "post" ? (
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {s === "post" ? "Post" : "Story"}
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
                size === "story" ? "max-w-[280px]" : "max-w-[380px]",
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

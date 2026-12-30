import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  MessageSquare,
  RefreshCw,
  Repeat2,
  Send,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/admin/fields";
import { SITE_URL } from "@/lib/job-seo";
import { cn } from "@/lib/utils";
import { isJobLive, type AdminJob } from "@/services/adminData";
import { CardStylePicker, StatToggle } from "@/components/admin/CardStylePicker";
import {
  downloadCanvas,
  drawSocialCard,
  statFor,
  ensureCardFonts,
  jobTag,
  type CardStyle,
} from "@/lib/social-card";

/** Image headline for each day's theme. */
const IMAGE_COPY: Record<
  Theme,
  (city: string) => { headline: [string, string]; eyebrow: string; sub: string }
> = {
  freshers: () => ({
    headline: ["Fresher jobs", "hiring this week"],
    eyebrow: "Off-campus · Freshers",
    sub: "Entry-level roles and internships at top companies",
  }),
  tech: () => ({
    headline: ["Tech jobs", "open right now"],
    eyebrow: "Software · Cloud · DevOps",
    sub: "Engineering roles from official career pages",
  }),
  remote: () => ({
    headline: ["Remote & hybrid", "jobs this week"],
    eyebrow: "Work from anywhere",
    sub: "Flexible roles at companies hiring in India",
  }),
  city: (c) => ({
    headline: [`${c} jobs`, "hiring now"],
    eyebrow: `Jobs in ${c}`,
    sub: `Fresh openings from companies hiring in ${c}`,
  }),
  companies: () => ({
    headline: ["Top companies", "hiring now"],
    eyebrow: "Big names · Direct links",
    sub: "Apply straight on the company's careers page",
  }),
  data: () => ({
    headline: ["Data & AI jobs", "open today"],
    eyebrow: "Analytics · Data · ML",
    sub: "Analyst, data science and machine learning roles",
  }),
  business: () => ({
    headline: ["Business roles", "hiring now"],
    eyebrow: "Product · Marketing · Finance",
    sub: "Non-tech roles from official career pages",
  }),
};

/* ------------------------------------------------------------------ themes */

type Theme = "freshers" | "tech" | "remote" | "city" | "companies" | "data" | "business";

interface ThemeDef {
  value: Theme;
  day: string;
  label: string;
  /** Landing page on JobsScope that the post links to. */
  path: (city: CityDef) => string;
  hooks: (n: number, city: string) => string[];
  intro: string;
  tags: string[];
  match: (j: AdminJob, city: CityDef) => boolean;
}

interface CityDef {
  name: string;
  slug: string;
  aliases: string[];
}

const CITIES: CityDef[] = [
  { name: "Bengaluru", slug: "bengaluru", aliases: ["bengaluru", "bangalore"] },
  { name: "Hyderabad", slug: "hyderabad", aliases: ["hyderabad"] },
  { name: "Pune", slug: "pune", aliases: ["pune"] },
  { name: "Mumbai", slug: "mumbai", aliases: ["mumbai", "bombay"] },
  {
    name: "Delhi NCR",
    slug: "delhi-ncr",
    aliases: ["delhi", "gurugram", "gurgaon", "noida", "ncr"],
  },
  { name: "Chennai", slug: "chennai", aliases: ["chennai"] },
];

const isFresher = (j: AdminJob) =>
  j.job_type === "Internship" ||
  j.experience === "Fresher" ||
  j.experience === "Internship" ||
  j.experience === "0-1 years" ||
  /\b(intern|graduate|fresher|trainee|apprentice)\b/i.test(j.title);

const TECH = ["Software Development", "Web Development", "DevOps", "Cloud", "Cybersecurity"];
const DATA = ["Data Analytics", "Data Science"];
const BUSINESS = [
  "Marketing",
  "Finance",
  "HR",
  "Sales",
  "Operations",
  "Product",
  "Customer Support",
];

const THEMES: ThemeDef[] = [
  {
    value: "freshers",
    day: "Mon",
    label: "Freshers & internships",
    path: () => "/jobs/role/fresher",
    hooks: (n) => [
      `Graduating soon? Here are ${n} fresher jobs open right now 🎓`,
      `No experience? No problem. ${n} companies are hiring freshers this week.`,
      `Your first job could be one of these ${n} 👇`,
    ],
    intro:
      "Every role below is an entry-level or internship opening posted on the company's own careers page.",
    tags: ["#FresherJobs", "#Internship", "#Hiring", "#CampusHiring", "#JobsInIndia"],
    match: isFresher,
  },
  {
    value: "tech",
    day: "Tue",
    label: "Software & tech",
    path: () => "/jobs/role/software-engineer",
    hooks: (n) => [
      `${n} software roles that opened this week 💻`,
      `Developers, this one's for you. ${n} tech companies hiring now.`,
      `Looking for your next engineering role? Start with these ${n}.`,
    ],
    intro: "Backend, frontend, cloud and DevOps roles, picked from official company career pages.",
    tags: ["#SoftwareEngineer", "#TechJobs", "#Developers", "#Hiring", "#JobsInIndia"],
    match: (j) => TECH.includes(j.domain) || /\b(engineer|developer|sde)\b/i.test(j.title),
  },
  {
    value: "remote",
    day: "Wed",
    label: "Remote & hybrid",
    path: () => "/jobs/in/remote",
    hooks: (n) => [
      `Work from home or hybrid? ${n} roles you can apply to today 🏠`,
      `Skip the commute. ${n} remote and hybrid jobs in India.`,
      `${n} flexible-work openings worth a look this week.`,
    ],
    intro: "Remote and hybrid roles from companies hiring in India.",
    tags: ["#RemoteJobs", "#WorkFromHome", "#HybridWork", "#Hiring", "#JobsInIndia"],
    match: (j) => j.work_mode === "Remote" || j.work_mode === "Hybrid",
  },
  {
    value: "city",
    day: "Thu",
    label: "One city",
    path: (c) => `/jobs/in/${c.slug}`,
    hooks: (n, city) => [
      `Job hunting in ${city}? ${n} companies are hiring 📍`,
      `${n} fresh openings in ${city} this week.`,
      `${city} is hiring. Here are ${n} roles to apply for now.`,
    ],
    intro: "Fresh openings in one city, straight from company career pages.",
    tags: ["#Hiring", "#JobsInIndia", "#JobSearch", "#Careers"],
    match: (j, c) => c.aliases.some((a) => j.location.toLowerCase().includes(a)),
  },
  {
    value: "companies",
    day: "Fri",
    label: "Big names hiring",
    path: () => "/companies",
    hooks: (n) => [
      `${n} well-known companies hiring in India right now 🏢`,
      `Dream company on your list? ${n} of them have open roles today.`,
      `Friday shortlist: ${n} top employers with fresh openings.`,
    ],
    intro: "One role from each company, so you can see who is actively hiring.",
    tags: ["#Hiring", "#TopCompanies", "#Careers", "#JobSearch", "#JobsInIndia"],
    match: () => true,
  },
  {
    value: "data",
    day: "Sat",
    label: "Data & AI",
    path: () => "/jobs/role/data-science",
    hooks: (n) => [
      `${n} data and AI roles open this week 📊`,
      `Data analysts and data scientists: ${n} companies want you.`,
      `Into data? Here are ${n} openings to apply for this weekend.`,
    ],
    intro: "Data analyst, data science, ML and AI roles from official career pages.",
    tags: ["#DataScience", "#DataAnalyst", "#AIJobs", "#Hiring", "#JobsInIndia"],
    match: (j) =>
      DATA.includes(j.domain) || /\b(data|machine learning|ml|ai|analytics)\b/i.test(j.title),
  },
  {
    value: "business",
    day: "Sun",
    label: "Business roles",
    path: () => "/jobs",
    hooks: (n) => [
      `Not a coder? ${n} jobs in sales, marketing, finance and HR 💼`,
      `${n} business roles hiring now, no coding needed.`,
      `Sales, finance, HR, operations: ${n} openings for this week.`,
    ],
    intro: "Roles in sales, marketing, finance, HR, product and operations.",
    tags: ["#MarketingJobs", "#FinanceJobs", "#HRJobs", "#Hiring", "#JobsInIndia"],
    match: (j) => BUSINESS.includes(j.domain),
  },
];

/* ---------------------------------------------------------------- helpers */

const dayOfYear = (d: Date) =>
  Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86_400_000);

/** Monday = Freshers ... Sunday = Business. */
const todaysTheme = (d: Date): Theme => THEMES[(d.getDay() + 6) % 7]!.value;

const shortLocation = (loc: string) => {
  const first = (loc.split(/[;|,]/)[0] ?? loc).trim();
  return first.length > 28 ? `${first.slice(0, 26)}…` : first;
};

type LinkPlace = "comment" | "post";

function buildLinkedInPost(opts: {
  jobs: AdminJob[];
  companyName: Map<string, string>;
  theme: ThemeDef;
  city: CityDef;
  link: string;
  linkPlace: LinkPlace;
  hookIndex: number;
}) {
  const { jobs, companyName, theme, city, link, linkPlace, hookIndex } = opts;
  // "Here are 1 openings" reads badly; fall back to a word for tiny lists.
  const hooks = theme
    .hooks(jobs.length, city.name)
    .map((h) => (jobs.length < 2 ? h.replace(/\b1 /, "new ") : h));
  const hook = hooks[hookIndex % hooks.length];

  const lines = jobs.map((j) => {
    const company = companyName.get(j.company_id) ?? "";
    const where = theme.value === "city" ? "" : shortLocation(j.location);
    const mode = j.work_mode && j.work_mode !== "On-site" ? j.work_mode : "";
    return `→ ${j.title} · ${company}${[where, mode].filter(Boolean).length ? ` · ${[where, mode].filter(Boolean).join(", ")}` : ""}`;
  });

  const cityTag = theme.value === "city" ? [`#${city.name.replace(/\s+/g, "")}Jobs`] : [];

  return [
    hook,
    "",
    theme.intro,
    "",
    "👇",
    "",
    lines.join("\n"),
    "",
    "✅ Apply directly on the company's website",
    "✅ Free, no sign-up, no agents",
    "🚫 Never pay anyone for a job offer",
    "",
    linkPlace === "post"
      ? `🔗 Full list with apply links: ${link}`
      : "🔗 Apply links in the first comment 👇",
    "",
    "♻️ Repost to help someone in your network get hired.",
    "",
    [...cityTag, ...theme.tags, "#JobsScope"].join(" "),
  ].join("\n");
}

/* -------------------------------------------------------------- component */

export function LinkedInPostPanel({
  jobs,
  companyName,
}: {
  jobs: AdminJob[];
  companyName: Map<string, string>;
}) {
  const today = useMemo(() => new Date(), []);
  const [themeValue, setThemeValue] = useState<Theme>(() => todaysTheme(today));
  const [citySlug, setCitySlug] = useState(
    () => CITIES[Math.floor(dayOfYear(today) / 7) % CITIES.length]!.slug,
  );
  const [count, setCount] = useState("6");
  const [linkPlace, setLinkPlace] = useState<LinkPlace>("comment");
  const [seed, setSeed] = useState(0);
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState<"post" | "comment" | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [style, setStyle] = useState<CardStyle>("midnight");
  const [imgSize, setImgSize] = useState<"post" | "square">("post");
  const [image, setImage] = useState("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const theme = THEMES.find((t) => t.value === themeValue)!;
  const city = CITIES.find((c) => c.slug === citySlug)!;
  const isToday = themeValue === todaysTheme(today);

  const live = useMemo(
    () =>
      jobs
        .filter(isJobLive)
        .filter((j) => !j.is_demo && theme.match(j, city))
        .sort((a, b) => b.posted_at.localeCompare(a.posted_at)),
    [jobs, theme, city],
  );
  const [showStat, setShowStat] = useState(true);
  const stat = showStat ? statFor(live.length, "live jobs") : undefined;

  const picked = useMemo(() => {
    // One job per company, so one employer never fills the post.
    const seen = new Set<string>();
    const out: AdminJob[] = [];
    for (const j of live.slice(seed * 4)) {
      if (seen.has(j.company_id)) continue;
      seen.add(j.company_id);
      out.push(j);
      if (out.length >= Number(count)) break;
    }
    return out;
  }, [live, count, seed]);

  const link = `${SITE_URL}${theme.path(city)}?ref=linkedin`;
  const generated = useMemo(
    () =>
      picked.length
        ? buildLinkedInPost({
            jobs: picked,
            companyName,
            theme,
            city,
            link,
            linkPlace,
            hookIndex: dayOfYear(today) + seed,
          })
        : "",
    [picked, companyName, theme, city, link, linkPlace, today, seed],
  );
  const text = edited ?? generated;
  const comment = `Apply here, all links go to the official company career pages:\n${link}\n\nNew jobs are added every day on JobsScope.`;
  const reset = () => setEdited(null);

  const dateLabel = today.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const imageJobs = useMemo(() => picked.slice(0, imgSize === "square" ? 4 : 5), [picked, imgSize]);
  useEffect(() => {
    if (!imageJobs.length) {
      setImage("");
      return;
    }
    let cancelled = false;
    void ensureCardFonts().then(() => {
      if (cancelled) return;
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvasRef.current = canvas;
      const copyText = IMAGE_COPY[theme.value](city.name);
      drawSocialCard(canvas, {
        size: imgSize,
        style,
        ...copyText,
        dateLabel,
        ctaNote: linkPlace === "comment" ? "Link in comments" : "Link in post",
        stat,
        jobs: imageJobs.map((j) => ({
          title: j.title,
          company: companyName.get(j.company_id) ?? "",
          location: theme.value === "city" ? city.name : shortLocation(j.location),
          tag: jobTag(j),
        })),
      });
      setImage(canvas.toDataURL("image/png"));
    });
    return () => {
      cancelled = true;
    };
  }, [imageJobs, imgSize, style, theme, city, companyName, dateLabel, linkPlace, stat?.value]);

  const downloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    downloadCanvas(
      canvas,
      `jobsscope-linkedin-${theme.value}-${today.toISOString().slice(0, 10)}.png`,
      () => toast.success("Image downloaded. Add it to your LinkedIn post."),
    );
  };

  const copy = async (what: "post" | "comment") => {
    try {
      await navigator.clipboard.writeText(what === "post" ? text : comment);
      setCopied(what);
      toast.success(what === "post" ? "Post copied. Paste it on LinkedIn." : "Comment copied.");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  };

  const openLinkedIn = async () => {
    await copy("post");
    window.open(
      `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const over = text.length > 3000;
  const previewText = expanded ? text : text.split("\n").slice(0, 3).join("\n");

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-card">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0A66C2] via-[#0a5cb0] to-[#004182] p-5 text-white sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#0A66C2] shadow-lg">
              <LinkedInGlyph className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight">LinkedIn daily post</h2>
              <p className="mt-0.5 text-sm text-white/80">
                A fresh post is ready every day. Check it, copy it, post it.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {today.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}
          </span>
        </div>

        {/* Weekly plan */}
        <div className="relative mt-5 grid grid-cols-7 gap-1.5">
          {THEMES.map((t) => {
            const active = t.value === themeValue;
            const isTodayChip = t.value === todaysTheme(today);
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  setThemeValue(t.value);
                  setSeed(0);
                  reset();
                }}
                className={cn(
                  "group rounded-xl px-1.5 py-2 text-center transition-all",
                  active ? "bg-white text-[#0A66C2] shadow-md" : "bg-white/10 hover:bg-white/20",
                )}
              >
                <span className="block text-[11px] font-bold uppercase tracking-wider">
                  {t.day}
                  {isTodayChip && (
                    <span
                      className={cn(
                        "ml-1 inline-block h-1.5 w-1.5 rounded-full align-middle",
                        active ? "bg-[#0A66C2]" : "bg-white",
                      )}
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "mt-0.5 hidden truncate text-[11px] sm:block",
                    active ? "text-[#0A66C2]/80" : "text-white/75",
                  )}
                >
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_minmax(0,420px)]">
        {/* Editor */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2]/10 px-3 py-1 text-xs font-semibold text-[#0A66C2]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isToday ? "Today's theme" : "Theme"}: {theme.label}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {theme.value === "city" && (
              <Field label="City" htmlFor="li-city">
                <NativeSelect
                  id="li-city"
                  value={citySlug}
                  onChange={(v) => {
                    setCitySlug(v);
                    setSeed(0);
                    reset();
                  }}
                  options={CITIES.map((c) => ({ value: c.slug, label: c.name }))}
                />
              </Field>
            )}
            <Field label="Number of jobs" htmlFor="li-count">
              <NativeSelect
                id="li-count"
                value={count}
                onChange={(v) => {
                  setCount(v);
                  reset();
                }}
                options={["4", "5", "6", "8", "10"].map((n) => ({ value: n, label: `${n} jobs` }))}
              />
            </Field>
            <Field
              label="Website link"
              htmlFor="li-link"
              {...(linkPlace === "comment"
                ? { hint: "LinkedIn shows posts without links to more people" }
                : {})}
            >
              <NativeSelect
                id="li-link"
                value={linkPlace}
                onChange={(v) => {
                  setLinkPlace(v as LinkPlace);
                  reset();
                }}
                options={[
                  { value: "comment", label: "In first comment" },
                  { value: "post", label: "Inside the post" },
                ]}
              />
            </Field>
          </div>

          {picked.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No live jobs match this theme right now. Pick another day's theme.
            </p>
          ) : (
            <>
              <div className="mt-5 rounded-2xl border border-border bg-muted/30 p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Post image</p>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
                    {(["post", "square"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setImgSize(sz)}
                        className={cn(
                          "rounded-lg px-3 py-1 text-xs font-semibold",
                          imgSize === sz
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground",
                        )}
                      >
                        {sz === "post" ? "Portrait 4:5" : "Square 1:1"}
                      </button>
                    ))}
                  </div>
                </div>
                <CardStylePicker value={style} onChange={setStyle} className="mt-3" />
                <StatToggle checked={showStat} onChange={setShowStat} count={live.length} />
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Posts with an image get far more attention on LinkedIn. Download it and attach it
                  when you paste the text. Portrait 4:5 fills the most screen on phones.
                </p>
              </div>

              <Textarea
                aria-label="LinkedIn post text"
                value={text}
                onChange={(e) => setEdited(e.target.value)}
                rows={18}
                className="mt-5 text-[13px] leading-relaxed"
              />
              <p
                className={cn(
                  "mt-2 text-xs",
                  over ? "font-semibold text-destructive" : "text-muted-foreground",
                )}
              >
                {picked.length} live jobs · {text.length} / 3000 characters
                {edited !== null && " · edited by you"}
                {over && " · too long for LinkedIn, pick fewer jobs"}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  onClick={() => copy("post")}
                  className="bg-[#0A66C2] text-white hover:bg-[#004182]"
                >
                  {copied === "post" ? (
                    <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  )}
                  {copied === "post" ? "Copied" : "Copy post"}
                </Button>
                <Button variant="outline" onClick={downloadImage} disabled={!image}>
                  <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Download image
                </Button>
                <Button variant="outline" onClick={openLinkedIn}>
                  Copy & open LinkedIn
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSeed((s) => s + 1);
                    reset();
                  }}
                >
                  <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Other jobs
                </Button>
                {edited !== null && (
                  <Button variant="ghost" onClick={reset}>
                    Undo my edits
                  </Button>
                )}
              </div>

              {linkPlace === "comment" && (
                <div className="mt-5 rounded-xl border border-[#0A66C2]/20 bg-[#0A66C2]/[0.04] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">First comment</p>
                    <Button size="sm" variant="outline" onClick={() => copy("comment")}>
                      {copied === "comment" ? (
                        <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {copied === "comment" ? "Copied" : "Copy comment"}
                    </Button>
                  </div>
                  <p className="mt-2 whitespace-pre-line break-words text-xs leading-relaxed text-muted-foreground">
                    {comment}
                  </p>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Post first, then add this as the first comment right away.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* LinkedIn-style preview */}
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Preview
          </p>
          <div className="rounded-xl border border-border bg-white text-[#191919] shadow-sm lg:sticky lg:top-24">
            <div className="flex items-start gap-2.5 p-3 pb-2">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#0A66C2] to-[#004182] text-sm font-extrabold text-white">
                JS
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-sm font-semibold">JobsScope</p>
                <p className="truncate text-xs text-[#666]">Daily jobs from company career pages</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-[#666]">
                  Now · <Globe2 className="h-3 w-3" aria-hidden="true" />
                </p>
              </div>
            </div>
            <div className="px-3 pb-2 text-[13.5px] leading-[1.45]">
              {text ? (
                <>
                  <p className="whitespace-pre-line break-words">{previewText}</p>
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => !e)}
                    className="mt-0.5 text-[13px] font-semibold text-[#666] hover:text-[#0A66C2] hover:underline"
                  >
                    {expanded ? "show less" : "…see more"}
                  </button>
                  {!expanded && (
                    <p className="mt-1 text-[11px] text-[#888]">
                      Only these first lines show before "see more", so the opening line matters
                      most.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[#888]">Nothing to preview yet.</p>
              )}
            </div>
            {image && (
              <img
                src={image}
                alt="LinkedIn post image preview"
                className="mb-2 w-full border-y border-[#e8e8e8]"
              />
            )}
            <div className="mx-3 flex items-center gap-1 border-b border-[#e8e8e8] pb-2 text-xs text-[#666]">
              <span className="grid h-4 w-4 place-items-center rounded-full bg-[#0A66C2] text-white">
                <ThumbsUp className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              Your network
            </div>
            <div className="grid grid-cols-4 px-1 py-1 text-xs font-semibold text-[#666]">
              {[
                { icon: ThumbsUp, label: "Like" },
                { icon: MessageSquare, label: "Comment" },
                { icon: Repeat2, label: "Repost" },
                { icon: Send, label: "Send" },
              ].map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="flex items-center justify-center gap-1.5 rounded-md py-2.5"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{label}</span>
                </span>
              ))}
            </div>
          </div>
          <ul className="mt-4 space-y-1.5 text-xs text-muted-foreground">
            <li>• Post between 8–10 AM or 6–8 PM for the most views.</li>
            <li>• Reply to every comment in the first hour.</li>
            <li>• Visits from these posts show as "linkedin" in the Analytics tab.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function LinkedInGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}

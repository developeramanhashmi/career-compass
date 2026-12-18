import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, ExternalLink, Loader2, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/admin/fields";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { CONTACT } from "@/config/contact";
import { SITE_URL, jobSlug } from "@/lib/job-seo";
import { isJobLive, postToTelegram, type AdminJob } from "@/services/adminData";

type Theme = "latest" | "freshers" | "remote" | "city";

const THEMES: { value: Theme; label: string }[] = [
  { value: "latest", label: "Latest jobs (all)" },
  { value: "freshers", label: "Freshers & internships" },
  { value: "remote", label: "Remote & hybrid" },
  { value: "city", label: "One city" },
];

const CITIES: string[] = [
  "Bengaluru",
  "Hyderabad",
  "Pune",
  "Mumbai",
  "Delhi NCR",
  "Chennai",
  "Gurugram",
  "Noida",
  "Kolkata",
  "Ahmedabad",
];

/** City names as they can appear inside a job's location text. */
const CITY_ALIASES: Record<string, string[]> = {
  Bengaluru: ["bengaluru", "bangalore"],
  Gurugram: ["gurugram", "gurgaon"],
  "Delhi NCR": ["delhi", "gurugram", "gurgaon", "noida", "ncr"],
  Mumbai: ["mumbai", "bombay"],
};

const isFresher = (j: AdminJob) =>
  j.job_type === "Internship" ||
  j.experience === "Fresher" ||
  j.experience === "Internship" ||
  j.experience === "0-1 years" ||
  /\b(intern|graduate|fresher|trainee|apprentice)\b/i.test(j.title);

const inCity = (j: AdminJob, city: string) => {
  const loc = j.location.toLowerCase();
  return (CITY_ALIASES[city] ?? [city.toLowerCase()]).some((c) => loc.includes(c));
};

const shortLocation = (loc: string) => {
  const first = (loc.split(/[;|]/)[0] ?? loc).trim();
  return first.length > 40 ? `${first.slice(0, 38)}…` : first;
};

export function buildPost(
  jobs: AdminJob[],
  companyName: Map<string, string>,
  theme: Theme,
  city: string,
): string {
  const today = new Date();
  const dateLabel = today.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  // Short tag so visits from the channel can be told apart later.
  const utm = "ref=whatsapp";

  const heading =
    theme === "freshers"
      ? `🎓 *Fresher & internship jobs* | ${dateLabel}`
      : theme === "remote"
        ? `🏠 *Remote & hybrid jobs* | ${dateLabel}`
        : theme === "city"
          ? `📍 *New jobs in ${city}* | ${dateLabel}`
          : `🔥 *Today's new jobs* | ${dateLabel}`;

  const lines = jobs.map((j, i) => {
    const company = companyName.get(j.company_id) ?? "";
    const url = `${SITE_URL}/jobs/${jobSlug({ id: j.id, title: j.title, companyName: company })}?${utm}`;
    const meta = [
      shortLocation(j.location),
      j.work_mode && j.work_mode !== "On-site" ? j.work_mode : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return `${i + 1}. *${j.title}*\n🏢 ${company}${meta ? `\n📍 ${meta}` : ""}\n👉 ${url}`;
  });

  return [
    heading,
    "",
    "Direct from company career pages. Free to apply.",
    "",
    lines.join("\n\n"),
    "",
    `🔎 More jobs: ${SITE_URL}/jobs?${utm}`,
    "",
    "⚠️ JobsScope never asks for money. Never pay anyone for a job.",
    "📢 Share this channel with a friend who is job hunting!",
  ].join("\n");
}

export function WhatsAppPostPanel({
  jobs,
  companyName,
}: {
  jobs: AdminJob[];
  companyName: Map<string, string>;
}) {
  const [tgBusy, setTgBusy] = useState(false);
  const [theme, setTheme] = useState<Theme>("latest");
  const [city, setCity] = useState<string>("Bengaluru");
  const [count, setCount] = useState("8");
  const [seed, setSeed] = useState(0);
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const picked = useMemo(() => {
    const live = jobs
      .filter(isJobLive)
      .filter((j) =>
        theme === "freshers"
          ? isFresher(j)
          : theme === "remote"
            ? j.work_mode === "Remote" || j.work_mode === "Hybrid"
            : theme === "city"
              ? inCity(j, city)
              : true,
      )
      .sort((a, b) => b.posted_at.localeCompare(a.posted_at));

    // One job per company first, so a single big employer doesn't fill the post.
    const seen = new Set<string>();
    const varied: AdminJob[] = [];
    const rest: AdminJob[] = [];
    for (const j of live.slice(seed * 3)) {
      if (seen.has(j.company_id)) rest.push(j);
      else {
        seen.add(j.company_id);
        varied.push(j);
      }
    }
    return [...varied, ...rest].slice(0, Number(count));
  }, [jobs, theme, city, count, seed]);

  const generated = useMemo(
    () => (picked.length ? buildPost(picked, companyName, theme, city) : ""),
    [picked, companyName, theme, city],
  );
  const text = edited ?? generated;

  const reset = () => setEdited(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Post copied. Paste it in your WhatsApp channel.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-background p-4 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#25D366] text-white">
            <WhatsAppIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">WhatsApp channel post</h2>
            <p className="text-sm text-muted-foreground">
              Pick a theme, check the text, then copy it and post it in your channel.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={tgBusy}
            onClick={async () => {
              setTgBusy(true);
              const r = await postToTelegram();
              setTgBusy(false);
              if (r.error) toast.error(r.error);
              else if (r.skipped) toast(r.reason ?? "Nothing to post");
              else toast.success(`Posted ${r.posted ?? 0} jobs to Telegram`);
            }}
          >
            {tgBusy ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="mr-1.5 h-3.5 w-3.5 text-[#229ED9]" aria-hidden="true" />
            )}
            Post to Telegram now
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={CONTACT.whatsappChannel} target="_blank" rel="noopener noreferrer">
              Open my channel
              <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Field label="Theme" htmlFor="wa-theme">
          <NativeSelect
            id="wa-theme"
            value={theme}
            onChange={(v) => {
              setTheme(v as Theme);
              setSeed(0);
              reset();
            }}
            options={THEMES}
          />
        </Field>
        {theme === "city" && (
          <Field label="City" htmlFor="wa-city">
            <NativeSelect
              id="wa-city"
              value={city}
              onChange={(v) => {
                setCity(v);
                setSeed(0);
                reset();
              }}
              options={CITIES.map((c) => ({ value: c, label: c }))}
            />
          </Field>
        )}
        <Field label="Number of jobs" htmlFor="wa-count">
          <NativeSelect
            id="wa-count"
            value={count}
            onChange={(v) => {
              setCount(v);
              reset();
            }}
            options={["5", "6", "8", "10"].map((n) => ({ value: n, label: `${n} jobs` }))}
          />
        </Field>
      </div>

      {picked.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No live jobs match this theme right now. Try another theme or city.
        </p>
      ) : (
        <>
          <Textarea
            aria-label="WhatsApp post text"
            value={text}
            onChange={(e) => setEdited(e.target.value)}
            rows={16}
            className="mt-5 font-mono text-xs leading-relaxed"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            {picked.length} live jobs · {text.length} characters
            {edited !== null && " · edited by you"}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={copy} className="bg-[#25D366] text-white hover:bg-[#1fb857]">
              {copied ? (
                <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy post"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSeed((s) => s + 1);
                reset();
              }}
            >
              <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Show other jobs
            </Button>
            {edited !== null && (
              <Button variant="ghost" onClick={reset}>
                Undo my edits
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

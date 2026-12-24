import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Code2,
  Copy,
  GraduationCap,
  Moon,
  RefreshCw,
  School,
  Sun,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SITE_URL } from "@/lib/job-seo";
import { cn } from "@/lib/utils";
import {
  WIDGET_COUNTS,
  WIDGET_TYPES,
  cleanRef,
  widgetSnippet,
  type WidgetType,
} from "@/lib/widget";

const PATH = "/for-colleges";
const TITLE = "Free fresher jobs widget for college websites — JobsScope";
const DESCRIPTION =
  "Add a free, auto-updating list of fresher jobs and internships to your college or placement cell website. One line of code, no sign-up, no ads. Every job links to the company's official careers page.";

export const Route = createFileRoute("/for-colleges")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Free jobs widget for college websites — JobsScope" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}${PATH}` },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "For colleges", item: `${SITE_URL}${PATH}` },
          ],
        },
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}${PATH}` }],
  }),
  component: ForCollegesPage,
});

function ForCollegesPage() {
  const [type, setType] = useState<WidgetType>("fresher");
  const [count, setCount] = useState<number>(5);
  const [dark, setDark] = useState(false);
  const [college, setCollege] = useState("");
  const [copied, setCopied] = useState(false);
  const [reload, setReload] = useState(0);

  const snippet = widgetSnippet({ siteUrl: SITE_URL, type, count, dark, college });
  const ref = cleanRef(college) || "college";
  const previewSrc = `/embed/jobs?type=${type}&count=${count}${dark ? "&theme=dark" : ""}&ref=${ref}&r=${reload}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      toast.success("Code copied. Paste it into your website.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the code and copy it manually.");
    }
  };

  return (
    <>
      <PageHero
        eyebrow={
          <>
            <School className="h-3.5 w-3.5" aria-hidden="true" /> For colleges & placement cells
          </>
        }
        title="Free jobs widget for your college website"
        description="Show your students fresh fresher jobs and internships from real company career pages. It updates every day without any work from you."
      />

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <ul className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Zap, t: "Updates itself", d: "New jobs appear daily. Closed jobs disappear." },
            {
              icon: Code2,
              t: "One line of code",
              d: "Works on WordPress, Google Sites, Wix or plain HTML.",
            },
            {
              icon: GraduationCap,
              t: "Free for students",
              d: "No ads, no sign-up. Students apply on company sites.",
            },
          ].map(({ icon: Icon, t, d }) => (
            <li key={t} className="border-gradient flex items-start gap-3 rounded-2xl p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-foreground">{t}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-8">
          {/* Builder */}
          <div className="border-gradient min-w-0 rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-bold text-foreground">Make your widget</h2>

            <p className="mt-4 text-xs font-semibold text-muted-foreground">What to show</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {WIDGET_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    type === t.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary/50",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Number of jobs</p>
                <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
                  {WIDGET_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCount(n)}
                      className={cn(
                        "rounded-lg py-1.5 text-xs font-semibold",
                        count === n
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground",
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">Colour</p>
                <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
                  {[false, true].map((d) => (
                    <button
                      key={String(d)}
                      type="button"
                      onClick={() => setDark(d)}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold",
                        dark === d
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground",
                      )}
                    >
                      {d ? (
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {d ? "Dark" : "Light"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label
              htmlFor="fc-college"
              className="mt-4 block text-xs font-semibold text-muted-foreground"
            >
              College short name (optional)
            </label>
            <Input
              id="fc-college"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="e.g. abc-engineering-college"
              className="mt-2"
              maxLength={40}
            />

            <p className="mt-5 text-xs font-semibold text-muted-foreground">Your code</p>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-[oklch(0.18_0.03_265)] p-3 text-[11.5px] leading-relaxed text-[oklch(0.9_0.03_200)]">
              {snippet}
            </pre>
            <Button onClick={copy} className="mt-3 w-full sm:w-auto">
              {copied ? (
                <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy code"}
            </Button>

            <div className="mt-6 rounded-xl bg-muted/60 p-4">
              <p className="text-sm font-bold text-foreground">How to add it</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground">
                <li>Copy the code above.</li>
                <li>
                  <b>WordPress:</b> edit the Placements page → add a “Custom HTML” block → paste.
                </li>
                <li>
                  <b>Google Sites:</b> Insert → Embed → Embed code → paste.
                </li>
                <li>
                  <b>Any other site:</b> paste it into the page's HTML where the list should appear.
                </li>
              </ol>
            </div>
          </div>

          {/* Preview */}
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Live preview
              </p>
              <button
                type="button"
                onClick={() => setReload((r) => r + 1)}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" /> Refresh
              </button>
            </div>
            <div
              className={cn(
                "rounded-2xl p-3 lg:sticky lg:top-24",
                dark ? "bg-[#0f1222]" : "bg-muted/40",
              )}
            >
              <iframe
                key={previewSrc}
                src={previewSrc}
                title="Widget preview"
                className="block w-full rounded-2xl border-0"
                style={{ height: 100 + count * 58 }}
                loading="lazy"
              />
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link
            to="/campus-ambassador"
            className="group flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[oklch(0.45_0.2_268)] to-[oklch(0.5_0.14_210)] p-4 text-white shadow-card sm:p-5"
          >
            <span>
              <span className="block text-sm font-bold">Are you a student?</span>
              <span className="block text-xs text-white/80">
                Become a JobsScope campus ambassador
              </span>
            </span>
            <ArrowRight
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
          <Link
            to="/tools/resume-checker"
            className="border-gradient group flex items-center justify-between gap-3 rounded-2xl p-4 sm:p-5"
          >
            <span>
              <span className="block text-sm font-bold text-foreground">
                Free ATS resume checker
              </span>
              <span className="block text-xs text-muted-foreground">
                Share it with your final-year students
              </span>
            </span>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>
    </>
  );
}

import { useState } from "react";
import { Check, Copy, Moon, RefreshCw, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SITE_URL } from "@/lib/job-seo";
import { cn } from "@/lib/utils";
import {
  WIDGET_COUNTS,
  WIDGET_TYPES,
  cleanRef,
  widgetSnippet,
  type WidgetType,
} from "@/lib/widget";

/** Admin-only: makes the embed code for one college's website, with a live preview. */
export function WidgetBuilder({ college }: { college: string }) {
  const [type, setType] = useState<WidgetType>("fresher");
  const [count, setCount] = useState<number>(5);
  const [dark, setDark] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reload, setReload] = useState(0);

  const snippet = widgetSnippet({ siteUrl: SITE_URL, type, count, dark, college });
  const ref = cleanRef(college) || "college";
  const previewSrc = `/embed/jobs?type=${type}&count=${count}${dark ? "&theme=dark" : ""}&ref=${ref}&r=${reload}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      toast.success("Widget code copied. Send it to the college.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the code and copy it manually.");
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:gap-6">
      {/* Builder */}
      <div className="min-w-0 rounded-2xl border border-border bg-card p-4">
        <h3 className="text-sm font-bold text-foreground">Widget code</h3>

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
        <div className={cn("rounded-2xl p-3", dark ? "bg-[#0f1222]" : "bg-muted/40")}>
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
  );
}

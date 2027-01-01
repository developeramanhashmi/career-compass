import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ExternalLink, Loader2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SOCIAL_ICONS } from "@/components/common/SocialIcons";
import { adminDb } from "@/services/adminData";
import {
  SOCIAL_KEYS,
  SOCIAL_LABELS,
  checkSocialUrl,
  clearSocialLinksCache,
  type SocialKey,
} from "@/services/siteSettings";

const PLACEHOLDERS: Record<SocialKey, string> = {
  social_instagram: "https://www.instagram.com/jobsscope.in",
  social_facebook: "https://www.facebook.com/jobsscope",
  social_linkedin: "https://www.linkedin.com/company/jobsscope",
  social_x: "https://x.com/jobsscope",
  social_youtube: "https://www.youtube.com/@jobsscope",
};

type Values = Record<SocialKey, string>;
const EMPTY = Object.fromEntries(SOCIAL_KEYS.map((k) => [k, ""])) as Values;

async function loadSettings(): Promise<Values> {
  const { data, error } = await adminDb()
    .from("site_settings")
    .select("key, value")
    .in("key", [...SOCIAL_KEYS]);
  if (error) {
    throw new Error(
      /site_settings/.test(error.message) || error.code === "42P01" || error.code === "PGRST205"
        ? "missing-table"
        : error.message,
    );
  }
  const values = { ...EMPTY };
  for (const row of data ?? []) {
    if ((SOCIAL_KEYS as readonly string[]).includes(row.key)) {
      values[row.key as SocialKey] = String(row.value ?? "");
    }
  }
  return values;
}

export function SiteSettingsPanel() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "site-settings"], queryFn: loadSettings, retry: 1 });
  const [values, setValues] = useState<Values>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (q.data) setValues(q.data);
  }, [q.data]);

  const errors = Object.fromEntries(
    SOCIAL_KEYS.map((k) => [k, checkSocialUrl(k, values[k])]),
  ) as Record<SocialKey, string | null>;
  const hasErrors = SOCIAL_KEYS.some((k) => errors[k]);
  const changed = q.data ? SOCIAL_KEYS.some((k) => values[k].trim() !== q.data[k]) : false;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (hasErrors) return;
    setSaving(true);
    try {
      const rows = SOCIAL_KEYS.map((key) => ({
        key,
        value: values[key].trim(),
        updated_at: new Date().toISOString(),
      }));
      const { error } = await adminDb().from("site_settings").upsert(rows, { onConflict: "key" });
      if (error) throw new Error(error.message);
      clearSocialLinksCache();
      await qc.invalidateQueries({ queryKey: ["admin", "site-settings"] });
      toast.success("Social links saved", {
        description: "They show in the website footer and Contact page within about 20 minutes.",
      });
    } catch (err) {
      toast.error("Could not save", { description: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  if (q.isError && (q.error as Error).message === "missing-table") {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
        <p className="font-semibold">One-time setup needed</p>
        <p className="mt-1">
          Run{" "}
          <code className="rounded bg-amber-100 px-1">
            supabase/manual/phase20_site_settings.sql
          </code>{" "}
          in Supabase → SQL Editor, then reload this tab.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={save}
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
    >
      <div className="flex items-start gap-3 border-b border-border bg-gradient-to-r from-primary/[0.07] to-transparent p-4 sm:p-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Share2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-foreground">Social profile links</h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Shown as icons in the website footer and on the Contact page. Leave a box empty to hide
            that icon. Google also reads them to connect these profiles to JobsScope.
          </p>
        </div>
      </div>

      <div className="grid gap-4 p-4 sm:p-5">
        {SOCIAL_KEYS.map((key) => {
          const Icon = SOCIAL_ICONS[key];
          const err = errors[key];
          const saved = q.data?.[key];
          return (
            <label key={key} className="grid gap-1.5">
              <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Icon className="h-4 w-4 text-primary" />
                {SOCIAL_LABELS[key]}
                {saved ? (
                  <a
                    href={saved}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null}
              </span>
              <Input
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder={PLACEHOLDERS[key]}
                value={values[key]}
                disabled={q.isPending}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                aria-invalid={Boolean(err)}
                className="h-11 min-w-0"
              />
              {err ? <span className="text-xs text-destructive">{err}</span> : null}
            </label>
          );
        })}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <p className="text-xs text-muted-foreground">
          {q.isError
            ? `Could not load: ${(q.error as Error).message}`
            : "Only admins can change these."}
        </p>
        <Button
          type="submit"
          disabled={saving || q.isPending || hasErrors || !changed}
          className="w-full gap-2 sm:w-auto"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4" aria-hidden="true" />
          )}
          Save links
        </Button>
      </div>
    </form>
  );
}

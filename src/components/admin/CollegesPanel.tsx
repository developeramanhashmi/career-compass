import { Suspense, useDeferredValue, useMemo, useState, type FormEvent } from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  MessageSquareText,
  Plus,
  RefreshCw,
  School,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { SITE } from "@/config/ambassador";
import { collegePath } from "@/lib/colleges";
import { cn } from "@/lib/utils";
import {
  deleteCollege,
  fetchAdminColleges,
  requestCollegePage,
  updateCollege,
  type AdminCollege,
} from "@/services/colleges";
import { clearLiveCache } from "@/services/liveData";
import { listVisibleJobs } from "@/services/jobService";
import { collegeStats } from "@/lib/collegeStats";
import { collegeRef } from "@/lib/colleges";

const CollegeShareTemplates = lazyWithRetry(() =>
  import("@/components/colleges/CollegeShareTemplates").then((m) => ({
    default: m.CollegeShareTemplates,
  })),
);
const WidgetBuilder = lazyWithRetry(() =>
  import("@/components/admin/WidgetBuilder").then((m) => ({ default: m.WidgetBuilder })),
);

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 0, label: "All time" },
] as const;
const STATUS = ["all", "pending", "approved", "rejected"] as const;
type StatusFilter = (typeof STATUS)[number];
const nf = new Intl.NumberFormat("en-IN");

const pageUrl = (slug: string) => `${SITE}${collegePath(slug)}`;
const shareUrl = (slug: string) => `${pageUrl(slug)}?ref=widget-${slug}`;

function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
}

function liveMessage(c: AdminCollege) {
  const hi = c.contact_name ? `Hi ${c.contact_name.split(" ")[0]}! 👋` : "Hi! 👋";
  return [
    hi,
    "",
    `${c.name} ka JobsScope page ab live hai 🎉`,
    shareUrl(c.slug),
    "",
    "Is page par aapke students ko roz nayi fresher jobs aur internships milengi, seedha company career pages se. Bilkul free.",
    "",
    "Ise student groups me share karein. Placement page par free jobs widget lagana ho to bataiye, hum code bhej denge.",
    "",
    "— Team JobsScope",
  ].join("\n");
}

async function copy(text: string, label = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label);
  } catch {
    toast.error("Could not copy");
  }
}

function StatusBadge({ s }: { s: AdminCollege["status"] }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        s === "approved"
          ? "bg-emerald-100 text-emerald-800"
          : s === "rejected"
            ? "bg-rose-100 text-rose-800"
            : "bg-amber-100 text-amber-800",
      )}
    >
      {s === "approved" ? "live" : s}
    </span>
  );
}

function AddCollege({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await requestCollegePage({ name, city, website });
      const list = await fetchAdminColleges(0);
      const row = list.find((c) => c.slug === r.slug);
      if (row && row.status !== "approved") await updateCollege(row.id, { status: "approved" });
      clearLiveCache();
      toast.success(r.existing ? "Already added — now live" : "College page is live");
      setName("");
      setCity("");
      setWebsite("");
      onAdded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={submit}
      className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-primary">
          <School className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-foreground">Add a college page</h3>
          <p className="text-xs text-muted-foreground">Goes live straight away.</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        <Input
          required
          minLength={3}
          placeholder="College name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            required
            minLength={2}
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <Input
            placeholder="Website (optional)"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
      </div>
      <Button type="submit" disabled={busy} className="mt-3 w-full rounded-full sm:w-auto">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
        &amp; publish
      </Button>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Colleges can also ask for their own page at{" "}
        <a href="/for-colleges#college-page" target="_blank" rel="noopener" className="underline">
          /for-colleges
        </a>
        . Their requests appear here as pending.
      </p>
    </form>
  );
}

function Row({ c, onChanged }: { c: AdminCollege; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [tool, setTool] = useState<"templates" | "widget" | null>(null);
  const toggle = (t: "templates" | "widget") => setTool((v) => (v === t ? null : t));
  const act = async (key: string, fn: () => Promise<void>, ok: string) => {
    setBusy(key);
    try {
      await fn();
      clearLiveCache();
      toast.success(ok);
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  };
  const msg = liveMessage(c);
  const wa = c.contact_phone
    ? `https://wa.me/${waNumber(c.contact_phone)}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;

  return (
    <li className="min-w-0 rounded-2xl border border-border bg-card p-3 shadow-card sm:p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <School className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="min-w-0 truncate text-left text-sm font-bold text-foreground hover:text-primary"
            >
              {c.name}
            </button>
            <StatusBadge s={c.status} />
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {c.city} · <span className="font-mono">/colleges/{c.slug}</span>
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-base font-extrabold tabular-nums text-foreground">
            {nf.format(c.visitors)}
          </p>
          <p className="text-[10px] text-muted-foreground">{nf.format(c.applies)} applies</p>
        </div>
      </div>

      {open && (
        <div className="mt-3 space-y-1 break-words rounded-xl bg-surface p-3 text-xs text-foreground/85">
          {c.contact_name && (
            <p>
              <span className="text-muted-foreground">Contact:</span> {c.contact_name}
              {c.contact_role ? ` (${c.contact_role})` : ""}
            </p>
          )}
          {c.contact_email && (
            <p>
              <span className="text-muted-foreground">Email:</span>{" "}
              <a href={`mailto:${c.contact_email}`} className="text-primary hover:underline">
                {c.contact_email}
              </a>
            </p>
          )}
          {c.contact_phone && (
            <p>
              <span className="text-muted-foreground">WhatsApp:</span> {c.contact_phone}
            </p>
          )}
          {c.website && (
            <p className="truncate">
              <span className="text-muted-foreground">Website:</span>{" "}
              <a
                href={c.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {c.website}
              </a>
            </p>
          )}
          <p>
            <span className="text-muted-foreground">Requested:</span>{" "}
            {new Date(c.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {c.status !== "approved" && (
          <Button
            size="sm"
            className="h-8 rounded-full px-3"
            disabled={!!busy}
            onClick={() =>
              void act("ok", () => updateCollege(c.id, { status: "approved" }), "Page is live")
            }
          >
            {busy === "ok" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}{" "}
            Approve
          </Button>
        )}
        {c.status !== "rejected" && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-full px-3"
            disabled={!!busy}
            onClick={() =>
              void act("no", () => updateCollege(c.id, { status: "rejected" }), "Page hidden")
            }
          >
            {busy === "no" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <X className="h-3.5 w-3.5" />
            )}{" "}
            {c.status === "approved" ? "Hide" : "Reject"}
          </Button>
        )}
        {c.status === "approved" && (
          <>
            <Button
              asChild
              size="sm"
              className="h-8 rounded-full bg-[#25D366] px-3 text-white hover:bg-[#1fb857]"
            >
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="h-3.5 w-3.5" /> Send
              </a>
            </Button>
            {c.contact_email && (
              <Button asChild size="sm" variant="secondary" className="h-8 rounded-full px-3">
                <a
                  href={`mailto:${c.contact_email}?subject=${encodeURIComponent(`${c.name} is now on JobsScope`)}&body=${encodeURIComponent(msg)}`}
                >
                  <Mail className="h-3.5 w-3.5" /> Email
                </a>
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              className="h-8 rounded-full px-3"
              onClick={() => void copy(shareUrl(c.slug), "Link copied")}
            >
              <Copy className="h-3.5 w-3.5" /> Link
            </Button>
            <Button asChild size="sm" variant="ghost" className="h-8 rounded-full px-3">
              <a href={collegePath(c.slug)} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> Open
              </a>
            </Button>
            <Button
              size="sm"
              variant={tool === "templates" ? "default" : "outline"}
              className="h-8 rounded-full px-3"
              onClick={() => toggle("templates")}
            >
              <MessageSquareText className="h-3.5 w-3.5" /> Templates
            </Button>
            <Button
              size="sm"
              variant={tool === "widget" ? "default" : "outline"}
              className="h-8 rounded-full px-3"
              onClick={() => toggle("widget")}
            >
              <Code2 className="h-3.5 w-3.5" /> Widget code
            </Button>
          </>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto h-8 rounded-full px-2 text-muted-foreground hover:text-destructive"
          disabled={!!busy}
          aria-label={`Delete ${c.name}`}
          onClick={() => {
            if (window.confirm(`Delete the page for ${c.name}?`))
              void act("del", () => deleteCollege(c.id), "Deleted");
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {tool && c.status === "approved" && (
        <div className="mt-3 min-w-0">
          <Suspense
            fallback={
              <div className="flex justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            }
          >
            {tool === "templates" ? <Templates c={c} /> : <WidgetBuilder college={c.slug} />}
          </Suspense>
        </div>
      )}
    </li>
  );
}

export function CollegesPanel() {
  const [days, setDays] = useState<number>(30);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search.trim().toLowerCase());
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ["admin-colleges", days],
    queryFn: () => fetchAdminColleges(days),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const all = useMemo(() => list.data ?? [], [list.data]);
  const rows = useMemo(
    () =>
      all
        .filter((c) => status === "all" || c.status === status)
        .filter(
          (c) =>
            !q ||
            `${c.name} ${c.city} ${c.slug} ${c.contact_email ?? ""}`.toLowerCase().includes(q),
        )
        .sort(
          (a, b) =>
            Number(b.status === "pending") - Number(a.status === "pending") ||
            b.visitors - a.visitors ||
            +new Date(b.created_at) - +new Date(a.created_at),
        ),
    [all, status, q],
  );
  const counts = useMemo(
    () => ({
      live: all.filter((c) => c.status === "approved").length,
      pending: all.filter((c) => c.status === "pending").length,
      visitors: all.reduce((s, c) => s + c.visitors, 0),
      applies: all.reduce((s, c) => s + c.applies, 0),
    }),
    [all],
  );
  const missingSetup =
    list.isError &&
    /college|function|schema cache|does not exist/i.test(String(list.error?.message));
  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin-colleges"] });

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "Live pages", v: counts.live, icon: School },
          { label: "Waiting for approval", v: counts.pending, icon: Loader2 },
          {
            label: `Visitors (${RANGES.find((r) => r.days === days)?.label})`,
            v: counts.visitors,
            icon: Users,
          },
          { label: "Apply clicks", v: counts.applies, icon: ExternalLink },
        ].map((s) => (
          <div
            key={s.label}
            className="min-w-0 rounded-2xl border border-border bg-card p-3 shadow-card"
          >
            <s.icon className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="mt-1.5 text-xl font-extrabold tabular-nums text-foreground">
              {nf.format(s.v)}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <AddCollege onAdded={refresh} />

        <section className="min-w-0 space-y-3">
          <div className="flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card p-3 shadow-card">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-foreground">College pages</h3>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 rounded-full"
                onClick={refresh}
                disabled={list.isFetching}
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", list.isFetching && "animate-spin")}
                  aria-hidden="true"
                />
                <span className="sr-only sm:not-sr-only">Refresh</span>
              </Button>
            </div>
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {RANGES.map((r) => (
                <button
                  key={r.days}
                  type="button"
                  onClick={() => setDays(r.days)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold",
                    days === r.days
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r.label}
                </button>
              ))}
              <span className="mx-1 w-px shrink-0 bg-border" />
              {STATUS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold capitalize",
                    status === s
                      ? "bg-foreground text-background"
                      : "bg-secondary text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s === "approved" ? "live" : s}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search college, city…"
                className="pl-9"
              />
            </div>
          </div>

          {list.isPending ? (
            <div className="grid place-items-center rounded-2xl border border-border bg-card py-14">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-hidden="true" />
            </div>
          ) : missingSetup ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Run <span className="font-mono">supabase/manual/phase15_college_pages.sql</span> in
              Supabase → SQL Editor first.
            </div>
          ) : list.isError ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {String(list.error?.message)}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {all.length
                ? "No colleges match this filter."
                : "No college pages yet. Add the first one."}
            </div>
          ) : (
            <ul className="space-y-2">
              {rows.map((c) => (
                <Row key={c.id} c={c} onChanged={refresh} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/** Ready messages for one college, with today's live job counts. */
function Templates({ c }: { c: AdminCollege }) {
  const { data: jobs, isLoading } = useQuery({
    queryKey: ["visible-jobs-lite"],
    queryFn: listVisibleJobs,
    staleTime: 5 * 60_000,
  });
  if (isLoading || !jobs)
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  const d = collegeStats(
    { slug: c.slug, name: c.name, city: c.city, website: c.website, approved_at: c.approved_at },
    jobs,
  );
  return (
    <CollegeShareTemplates
      name={c.name}
      city={d.cityLabel}
      link={`${pageUrl(c.slug)}?ref=${collegeRef(c.slug)}`}
      nearTotal={d.nearTotal}
      entryTotal={d.entryTotal}
      internships={d.internships}
    />
  );
}

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Link2Off,
  RefreshCw,
  TimerOff,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  isJobLive,
  listJobFlowHistory,
  type AdminCompany,
  type AdminJob,
} from "@/services/adminData";

const DAY = 24 * 3600_000;
const FRESH_DAYS = 30;
const CHART_DAYS = 14;

/** yyyy-mm-dd in India time, so a day matches what the admin sees on the clock. */
const dayKey = (t: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(t));
const dayLabel = (key: string) =>
  new Date(`${key}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });

/** When a live job without a deadline drops off the site (30 days after posting). */
const ageOutAt = (j: AdminJob) => new Date(j.posted_at).getTime() + FRESH_DAYS * DAY;

type Day = { key: string; added: number; closed: number; aged: number; hidden: number };

export function JobFlowPanel({ jobs, companies }: { jobs: AdminJob[]; companies: AdminCompany[] }) {
  const q = useQuery({
    queryKey: ["admin", "job-flow"],
    queryFn: () => listJobFlowHistory(CHART_DAYS),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const now = Date.now();

  const flow = useMemo(() => {
    const days: Day[] = [];
    for (let i = CHART_DAYS - 1; i >= 0; i--) {
      days.push({ key: dayKey(now - i * DAY), added: 0, closed: 0, aged: 0, hidden: 0 });
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const r of q.data?.crawls ?? []) {
      const d = byKey.get(dayKey(new Date(r.started_at).getTime()));
      if (!d) continue;
      d.added += r.jobs_added ?? 0;
      d.closed += r.jobs_closed ?? 0;
    }
    for (const r of q.data?.links ?? []) {
      const d = byKey.get(dayKey(new Date(r.started_at).getTime()));
      if (d) d.hidden += r.hidden ?? 0;
    }
    // Aged out = still "active" in the database, no deadline, and its 30 days ran out that day.
    let ageNext7 = 0;
    let deadlineNext7 = 0;
    for (const j of jobs) {
      if (j.status !== "active" && j.status !== "closing-soon") continue;
      if (j.application_deadline) {
        const t = new Date(j.application_deadline).getTime();
        if (t > now && t <= now + 7 * DAY) deadlineNext7++;
        continue;
      }
      const t = ageOutAt(j);
      if (t <= now) {
        const d = byKey.get(dayKey(t));
        if (d) d.aged++;
      } else if (t <= now + 7 * DAY) ageNext7++;
    }
    const last7 = days.slice(-7);
    const sum = (k: keyof Omit<Day, "key">) => last7.reduce((n, d) => n + d[k], 0);
    const added7 = sum("added");
    const lost7 = sum("closed") + sum("aged") + sum("hidden");
    return {
      days,
      added7,
      closed7: sum("closed"),
      aged7: sum("aged"),
      hidden7: sum("hidden"),
      net7: added7 - lost7,
      ageNext7,
      deadlineNext7,
      needPerDay: Math.ceil((ageNext7 + deadlineNext7) / 7),
      avgAddedPerDay: Math.round(added7 / 7),
    };
  }, [q.data, jobs, now]);

  const liveCount = useMemo(() => jobs.filter(isJobLive).length, [jobs]);

  const sources = useMemo(() => {
    const live = new Map<string, number>();
    const liveByCompany = new Map<string, number>();
    for (const j of jobs) {
      if (!isJobLive(j)) continue;
      const s = j.source || "manual";
      live.set(s, (live.get(s) ?? 0) + 1);
      liveByCompany.set(j.company_id, (liveByCompany.get(j.company_id) ?? 0) + 1);
    }
    const rows = new Map<
      string,
      { source: string; companies: number; live: number; failing: number }
    >();
    for (const c of companies) {
      if (!c.crawl_enabled || !c.ats_provider) continue;
      const r = rows.get(c.ats_provider) ?? {
        source: c.ats_provider,
        companies: 0,
        live: 0,
        failing: 0,
      };
      r.companies++;
      if (c.last_crawl_status?.startsWith("failed")) r.failing++;
      rows.set(c.ats_provider, r);
    }
    for (const [s, n] of live) {
      const r = rows.get(s) ?? { source: s, companies: 0, live: 0, failing: 0 };
      r.live = n;
      rows.set(s, r);
    }
    const crawled = companies.filter((c) => c.crawl_enabled && c.ats_provider);
    const failing = crawled.filter((c) => c.last_crawl_status?.startsWith("failed"));
    const empty = crawled.filter(
      (c) =>
        !c.last_crawl_status?.startsWith("failed") && !liveByCompany.get(c.id) && c.last_crawled_at,
    );
    const stale = crawled.filter(
      (c) => !c.last_crawled_at || now - new Date(c.last_crawled_at).getTime() > 2 * DAY,
    );
    return {
      rows: [...rows.values()].sort((a, b) => b.live - a.live),
      failing,
      empty,
      stale,
    };
  }, [jobs, companies, now]);

  const max = Math.max(1, ...flow.days.map((d) => Math.max(d.added, d.closed + d.aged + d.hidden)));
  const healthy = flow.avgAddedPerDay >= flow.needPerDay;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight text-foreground">Job flow</h2>
          <p className="text-xs text-muted-foreground">
            How many jobs come in and go out each day (India time).{" "}
            {liveCount.toLocaleString("en-IN")} live right now.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-9 rounded-full"
          onClick={() => void q.refetch()}
          disabled={q.isFetching}
        >
          <RefreshCw
            className={cn("mr-1.5 h-4 w-4", q.isFetching && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {/* last 7 days */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
        <Kpi icon={ArrowUpRight} tone="emerald" label="Added · 7 days" value={flow.added7} />
        <Kpi icon={XCircle} tone="rose" label="Closed by company" value={flow.closed7} />
        <Kpi icon={TimerOff} tone="amber" label="Aged out (30 days)" value={flow.aged7} />
        <Kpi icon={Link2Off} tone="slate" label="Broken link hidden" value={flow.hidden7} />
        <Kpi
          icon={flow.net7 >= 0 ? TrendingUp : ArrowDownRight}
          tone={flow.net7 >= 0 ? "emerald" : "rose"}
          label="Net change · 7 days"
          value={flow.net7}
          signed
          className="col-span-2 lg:col-span-1"
        />
      </div>

      {/* outlook */}
      <div
        className={cn(
          "flex items-start gap-3 rounded-2xl border p-4",
          healthy
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-900",
        )}
      >
        {healthy ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        ) : (
          <CalendarClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <p className="min-w-0 text-[13px] leading-relaxed">
          <span className="font-bold">Next 7 days:</span> {flow.ageNext7} jobs reach 30 days and{" "}
          {flow.deadlineNext7} hit their deadline. To stay level you need about{" "}
          <span className="font-bold">{flow.needPerDay} new jobs a day</span>; the last week
          averaged <span className="font-bold">{flow.avgAddedPerDay}</span>.
          {!healthy && " Adding companies or fixing failing ones below will close the gap."}
        </p>
      </div>

      {/* 14-day chart */}
      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground">Last 14 days</h3>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <Legend className="bg-emerald-500" label="Added" />
            <Legend className="bg-rose-400" label="Closed / aged / hidden" />
          </div>
        </div>
        {q.isPending ? (
          <div className="mt-4 h-40 animate-pulse rounded-xl bg-muted" />
        ) : (
          <div className="mt-4 flex h-40 items-end gap-1 sm:gap-2">
            {flow.days.map((d) => {
              const lost = d.closed + d.aged + d.hidden;
              return (
                <div
                  key={d.key}
                  className="group flex min-w-0 flex-1 flex-col items-center gap-1"
                  title={`${dayLabel(d.key)}: +${d.added} added, −${d.closed} closed, −${d.aged} aged out, −${d.hidden} hidden`}
                >
                  <div className="flex h-32 w-full items-end justify-center gap-[2px]">
                    <span
                      className="w-1/2 max-w-3 rounded-t bg-emerald-500 transition-opacity group-hover:opacity-80"
                      style={{ height: `${Math.max(d.added ? 3 : 0, (d.added / max) * 100)}%` }}
                    />
                    <span
                      className="w-1/2 max-w-3 rounded-t bg-rose-400 transition-opacity group-hover:opacity-80"
                      style={{ height: `${Math.max(lost ? 3 : 0, (lost / max) * 100)}%` }}
                    />
                  </div>
                  <span className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                    {dayLabel(d.key).split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {q.isError && (
          <p className="mt-2 text-xs text-rose-600">Could not load crawl history. Try Refresh.</p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* by source */}
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="text-sm font-bold text-foreground">By job board</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[300px] text-left text-[13px]">
              <thead className="text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="pb-2 font-semibold">Source</th>
                  <th className="pb-2 text-right font-semibold">Companies</th>
                  <th className="pb-2 text-right font-semibold">Live jobs</th>
                  <th className="pb-2 text-right font-semibold">Failing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sources.rows.map((r) => (
                  <tr key={r.source}>
                    <td className="py-2 font-semibold capitalize text-foreground">{r.source}</td>
                    <td className="py-2 text-right tabular-nums">{r.companies || "–"}</td>
                    <td className="py-2 text-right font-bold tabular-nums">{r.live}</td>
                    <td
                      className={cn(
                        "py-2 text-right tabular-nums",
                        r.failing ? "font-bold text-rose-600" : "text-muted-foreground",
                      )}
                    >
                      {r.failing}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* needs attention */}
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" /> Needs attention
          </h3>
          <div className="mt-3 space-y-3">
            <Attention
              title="Last crawl failed"
              items={sources.failing.map((c) => ({
                name: c.name,
                note: (c.last_crawl_status ?? "").replace(/^failed:\s*/, "").slice(0, 60),
              }))}
              tone="rose"
            />
            <Attention
              title="Crawled fine but 0 live jobs"
              items={sources.empty.map((c) => ({ name: c.name }))}
              tone="amber"
              hint="Not hiring in India right now. Turn crawl off if it stays empty for weeks."
            />
            <Attention
              title="Not crawled in 2+ days"
              items={sources.stale.map((c) => ({ name: c.name }))}
              tone="slate"
              hint="Press Crawl now, or check the schedule in Supabase."
            />
          </div>
        </section>
      </div>
    </div>
  );
}

const TONES = {
  emerald: "bg-emerald-50 text-emerald-600",
  rose: "bg-rose-50 text-rose-600",
  amber: "bg-amber-50 text-amber-600",
  slate: "bg-slate-100 text-slate-600",
} as const;

function Kpi({
  icon: Icon,
  tone,
  label,
  value,
  signed,
  className,
}: {
  icon: typeof ArrowUpRight;
  tone: keyof typeof TONES;
  label: string;
  value: number;
  signed?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("border-gradient rounded-2xl p-3 sm:p-4", className)}>
      <span className={cn("grid h-8 w-8 place-items-center rounded-lg", TONES[tone])}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="mt-2 text-xl font-extrabold tabular-nums tracking-tight text-foreground sm:text-2xl">
        {signed && value > 0 ? "+" : ""}
        {value.toLocaleString("en-IN")}
      </p>
      <p className="truncate text-[11.5px] font-medium text-muted-foreground">{label}</p>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("h-2.5 w-2.5 rounded-sm", className)} aria-hidden="true" />
      {label}
    </span>
  );
}

function Attention({
  title,
  items,
  tone,
  hint,
}: {
  title: string;
  items: { name: string; note?: string }[];
  tone: keyof typeof TONES;
  hint?: string;
}) {
  return (
    <div>
      <p className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-foreground">
        {title}
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", TONES[tone])}>
          {items.length}
        </span>
      </p>
      {items.length > 0 ? (
        <>
          <ul className="mt-1.5 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
            {items.map((i) => (
              <li
                key={i.name}
                className="max-w-full truncate rounded-full border border-border bg-background px-2.5 py-1 text-[11.5px] text-foreground"
                title={i.note}
              >
                {i.name}
                {i.note && <span className="text-muted-foreground"> · {i.note}</span>}
              </li>
            ))}
          </ul>
          {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
        </>
      ) : (
        <p className="mt-1 text-[11.5px] text-muted-foreground">All good.</p>
      )}
    </div>
  );
}

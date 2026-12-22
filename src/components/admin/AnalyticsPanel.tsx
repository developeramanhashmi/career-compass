import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  Eye,
  Globe,
  Laptop,
  MousePointerClick,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { adminDb } from "@/services/adminData";
import { isThisDeviceExcluded, setExcludeThisDevice } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/* --------------------------------- types --------------------------------- */

type Totals = {
  visitors: number;
  sessions: number;
  pageviews: number;
  applies: number;
  whatsapp: number;
  saves: number;
  outbound?: number;
};

type Summary = {
  days: number;
  since: string;
  totals: Totals;
  previous: Totals;
  live_now: number;
  single_page_sessions: number;
  daily: { day: string; visitors: number; pageviews: number; applies: number }[];
  hourly: { hour: number; pageviews: number }[];
  top_pages: { path: string; views: number; visitors: number }[];
  entry_pages: { path: string; sessions: number }[];
  sources: { source: string; sessions: number; visitors: number }[];
  devices: { device: string; visitors: number }[];
  browsers: { browser: string; visitors: number }[];
  searches: { query: string; searches: number }[];
  top_jobs: { job_id: string; title: string | null; company: string | null; applies: number }[];
};

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
] as const;

async function fetchSummary(days: number): Promise<Summary> {
  const { data, error } = await adminDb().rpc("analytics_summary", { p_days: days });
  if (error) throw new Error(error.message);
  return data as Summary;
}

/* -------------------------------- helpers -------------------------------- */

const nf = new Intl.NumberFormat("en-IN");
const fmt = (n: number | undefined | null) => nf.format(n ?? 0);

const SOURCE_NAMES: [RegExp, string][] = [
  [/^direct$/, "Direct / typed"],
  [/whatsapp|^wa\.me/, "WhatsApp"],
  [/google\./, "Google"],
  [/bing\.com/, "Bing"],
  [/duckduckgo/, "DuckDuckGo"],
  [/yahoo\./, "Yahoo"],
  [/chatgpt|openai/, "ChatGPT"],
  [/perplexity/, "Perplexity"],
  [/gemini/, "Gemini"],
  [/copilot/, "Copilot"],
  [/claude\.ai/, "Claude"],
  [/linkedin|lnkd\.in/, "LinkedIn"],
  [/facebook|fb\.com|^m\.facebook/, "Facebook"],
  [/instagram/, "Instagram"],
  [/t\.co$|twitter|^x\.com/, "X (Twitter)"],
  [/telegram|t\.me/, "Telegram"],
  [/youtube/, "YouTube"],
  [/reddit/, "Reddit"],
];
function sourceName(raw: string) {
  const s = raw.toLowerCase();
  for (const [re, name] of SOURCE_NAMES) if (re.test(s)) return name;
  return raw;
}

function pageName(path: string) {
  if (path === "/") return "Homepage";
  if (path === "/jobs") return "All jobs";
  if (path.startsWith("/jobs/in/")) return `Jobs in ${decodeURIComponent(path.slice(9))}`;
  if (path.startsWith("/jobs/role/")) return `${decodeURIComponent(path.slice(11))} jobs`;
  if (path.startsWith("/jobs/"))
    return "Job: " + decodeURIComponent(path.slice(6)).replace(/-/g, " ");
  if (path === "/companies") return "Companies";
  if (path.startsWith("/companies/")) return "Company: " + decodeURIComponent(path.slice(11));
  return path;
}

function delta(cur: number, prev: number) {
  if (!prev) return cur ? null : 0;
  return Math.round(((cur - prev) / prev) * 100);
}

const dayLabel = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00`);
  return days > 31
    ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : d.toLocaleDateString("en-IN", {
        weekday: days <= 7 ? "short" : undefined,
        day: "numeric",
        month: "short",
      });
};

/* ------------------------------ components ------------------------------- */

function Kpi({
  icon: Icon,
  label,
  value,
  prev,
  accent,
  hint,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  prev: number;
  accent: string;
  hint?: string;
}) {
  const d = delta(value, prev);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className={cn("grid h-8 w-8 place-items-center rounded-lg", accent)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        {d !== 0 && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
              d === null || d > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700",
            )}
            title="Compared with the period before"
          >
            {d === null ? (
              "new"
            ) : (
              <>
                {d > 0 ? (
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                )}
                {Math.abs(d)}%
              </>
            )}
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{fmt(value)}</p>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground/80">{hint}</p>}
    </div>
  );
}

function Card({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5",
        className,
      )}
    >
      <div className="mb-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function BarList({
  rows,
  empty,
}: {
  rows: { key: string; label: string; value: number; sub?: string; href?: string }[];
  empty: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0)
    return <p className="py-6 text-center text-xs text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.key} className="relative">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 rounded-lg bg-primary/[0.08]"
            style={{ width: `${Math.max(4, (r.value / max) * 100)}%` }}
          />
          <div className="relative flex min-w-0 items-center justify-between gap-3 px-2.5 py-1.5">
            <span className="min-w-0 flex-1">
              {r.href ? (
                <a
                  href={r.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-[13px] font-medium hover:text-primary hover:underline"
                >
                  {r.label}
                </a>
              ) : (
                <span className="block truncate text-[13px] font-medium">{r.label}</span>
              )}
              {r.sub && (
                <span className="block truncate text-[11px] text-muted-foreground">{r.sub}</span>
              )}
            </span>
            <span className="shrink-0 text-[13px] font-semibold tabular-nums">{fmt(r.value)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------- panel --------------------------------- */

export function AnalyticsPanel() {
  const [days, setDays] = useState<number>(7);
  const [excluded, setExcluded] = useState<boolean>(() => isThisDeviceExcluded());

  const q = useQuery({
    queryKey: ["admin-analytics", days],
    queryFn: () => fetchSummary(days),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: false,
  });

  const s = q.data;
  const chart = useMemo(
    () => (s?.daily ?? []).map((d) => ({ ...d, label: dayLabel(d.day, days) })),
    [s, days],
  );
  const hourly = useMemo(
    () => (s?.hourly ?? []).map((h) => ({ ...h, label: `${String(h.hour).padStart(2, "0")}:00` })),
    [s],
  );

  const missingSetup =
    q.isError &&
    /analytics_summary|site_events|function|schema cache/i.test(String(q.error?.message));

  const deviceIcon = (d: string) =>
    d === "mobile" ? Smartphone : d === "tablet" ? Tablet : Laptop;
  const deviceTotal = (s?.devices ?? []).reduce((a, d) => a + d.visitors, 0) || 1;
  const bounce =
    s && s.totals.sessions ? Math.round((s.single_page_sessions / s.totals.sessions) * 100) : 0;
  const ppv = s && s.totals.sessions ? (s.totals.pageviews / s.totals.sessions).toFixed(1) : "0";

  return (
    <div className="min-w-0 space-y-4">
      {/* toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 px-1">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <p className="text-sm">
            <span className="font-semibold tabular-nums">{fmt(s?.live_now)}</span>{" "}
            <span className="text-muted-foreground">on the site now</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-secondary p-1">
            {RANGES.map((r) => (
              <button
                key={r.days}
                type="button"
                onClick={() => setDays(r.days)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                  days === r.days
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => q.refetch()}
            disabled={q.isFetching}
          >
            <RefreshCw
              className={cn("mr-1.5 h-3.5 w-3.5", q.isFetching && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
        </div>
      </div>

      {missingSetup && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Analytics is not switched on yet.</p>
          <p className="mt-1">
            Run{" "}
            <code className="rounded bg-amber-100 px-1">supabase/manual/phase8_analytics.sql</code>{" "}
            once in Supabase → SQL Editor. Visits start counting right after that.
          </p>
        </div>
      )}
      {q.isError && !missingSetup && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Could not load analytics: {q.error?.message}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6 [&>*]:min-w-0">
        {q.isPending
          ? Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-[124px] animate-pulse rounded-2xl bg-secondary" />
            ))
          : s && (
              <>
                <Kpi
                  icon={Users}
                  label="Visitors"
                  value={s.totals.visitors}
                  prev={s.previous.visitors}
                  accent="bg-blue-50 text-blue-700"
                  hint="Unique people"
                />
                <Kpi
                  icon={Globe}
                  label="Visits"
                  value={s.totals.sessions}
                  prev={s.previous.sessions}
                  accent="bg-indigo-50 text-indigo-700"
                  hint={`${ppv} pages per visit`}
                />
                <Kpi
                  icon={Eye}
                  label="Page views"
                  value={s.totals.pageviews}
                  prev={s.previous.pageviews}
                  accent="bg-cyan-50 text-cyan-700"
                  hint={`${bounce}% left after 1 page`}
                />
                <Kpi
                  icon={MousePointerClick}
                  label="Apply clicks"
                  value={s.totals.applies}
                  prev={s.previous.applies}
                  accent="bg-emerald-50 text-emerald-700"
                  hint="Sent to employers"
                />
                <Kpi
                  icon={WhatsAppIcon as unknown as typeof Users}
                  label="WhatsApp clicks"
                  value={s.totals.whatsapp}
                  prev={s.previous.whatsapp}
                  accent="bg-green-50 text-green-700"
                  hint="Channel joins opened"
                />
                <Kpi
                  icon={Bookmark}
                  label="Jobs saved"
                  value={s.totals.saves}
                  prev={s.previous.saves}
                  accent="bg-violet-50 text-violet-700"
                />
              </>
            )}
      </div>

      {s && (
        <>
          {/* trend */}
          <Card
            title={days === 1 ? "Today by hour" : "Visitors and page views"}
            subtitle="India time (IST)"
          >
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {days === 1 ? (
                  <BarChart data={hourly} margin={{ left: -20, right: 4, top: 8 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--color-border)"
                    />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      interval={2}
                    />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
                    <Tooltip
                      cursor={{ fill: "var(--color-secondary)" }}
                      contentStyle={{ borderRadius: 12, fontSize: 12 }}
                    />
                    <Bar
                      dataKey="pageviews"
                      name="Page views"
                      fill="var(--color-primary)"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <AreaChart data={chart} margin={{ left: -20, right: 4, top: 8 }}>
                    <defs>
                      <linearGradient id="jsViews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="jsVisitors" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--color-border)"
                    />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      minTickGap={18}
                    />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="pageviews"
                      name="Page views"
                      stroke="#0ea5e9"
                      strokeWidth={2}
                      fill="url(#jsViews)"
                    />
                    <Area
                      type="monotone"
                      dataKey="visitors"
                      name="Visitors"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fill="url(#jsVisitors)"
                    />
                    <Area
                      type="monotone"
                      dataKey="applies"
                      name="Apply clicks"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="transparent"
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            <Card title="Where visitors come from" subtitle="First page of each visit">
              <BarList
                empty="No visits yet"
                rows={s.sources.map((r) => ({
                  key: r.source,
                  label: sourceName(r.source),
                  value: r.sessions,
                  sub: `${fmt(r.visitors)} people`,
                }))}
              />
            </Card>
            <Card title="Most viewed pages">
              <BarList
                empty="No page views yet"
                rows={s.top_pages.map((r) => ({
                  key: r.path,
                  label: pageName(r.path),
                  value: r.views,
                  sub: `${fmt(r.visitors)} people · ${r.path}`,
                  href: r.path,
                }))}
              />
            </Card>
            <Card title="Jobs with most Apply clicks">
              <BarList
                empty="No Apply clicks yet"
                rows={s.top_jobs.map((r) => ({
                  key: r.job_id,
                  label: r.title ?? r.job_id,
                  value: r.applies,
                  sub: r.company ?? "Job removed",
                }))}
              />
            </Card>
            <Card title="What people search for" subtitle="Words typed into job search">
              <BarList
                empty="No searches yet"
                rows={s.searches.map((r) => ({
                  key: r.query,
                  label: r.query,
                  value: r.searches,
                }))}
              />
            </Card>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3 [&>*]:min-w-0">
            <Card title="Devices">
              <ul className="space-y-3">
                {s.devices.length === 0 && (
                  <li className="py-6 text-center text-xs text-muted-foreground">No data yet</li>
                )}
                {s.devices.map((d) => {
                  const Icon = deviceIcon(d.device);
                  const pct = Math.round((d.visitors / deviceTotal) * 100);
                  return (
                    <li key={d.device}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="inline-flex items-center gap-2 font-medium capitalize">
                          <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                          {d.device}
                        </span>
                        <span className="font-semibold tabular-nums">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
            <Card title="Browsers">
              <BarList
                empty="No data yet"
                rows={s.browsers.map((b) => ({
                  key: b.browser,
                  label: b.browser,
                  value: b.visitors,
                }))}
              />
            </Card>
            <Card title="Landing pages" subtitle="Where visits start">
              <BarList
                empty="No data yet"
                rows={s.entry_pages.map((r) => ({
                  key: r.path,
                  label: pageName(r.path),
                  value: r.sessions,
                  href: r.path,
                }))}
              />
            </Card>
          </div>
        </>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-border p-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="min-w-0 max-w-2xl break-words">
          <Search className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          JobsScope's own analytics. No Google Analytics, no cookies banner needed: we store no
          names, emails or IP addresses, only a random ID per browser. Bots and admin pages are not
          counted. Tip: add <code className="rounded bg-secondary px-1">?ref=instagram</code> to
          links you share to see them here as a source.
        </p>
        <label className="inline-flex items-center gap-2 font-medium text-foreground sm:shrink-0">
          <Switch
            checked={excluded}
            onCheckedChange={(v) => {
              setExcludeThisDevice(v);
              setExcluded(v);
            }}
          />
          Don't count my visits on this device
        </label>
      </div>
    </div>
  );
}

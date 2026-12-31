import { useDeferredValue, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  Linkedin,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { AMBASSADOR_LEVELS, SITE, ambassadorLink } from "@/config/ambassador";
import {
  deleteAmbassador,
  fetchAdminAmbassadors,
  updateAmbassador,
  type AdminAmbassador,
} from "@/services/ambassadors";
import { cn } from "@/lib/utils";
import { AmbassadorShoutout } from "@/components/admin/AmbassadorShoutout";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 0, label: "All time" },
] as const;

const STATUS = ["all", "pending", "approved", "rejected"] as const;
type StatusFilter = (typeof STATUS)[number];

const nf = new Intl.NumberFormat("en-IN");

/** wa.me needs digits only, with country code. Indian 10-digit numbers get 91. */
function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
}

function inviteMessage(name: string) {
  const hi = name.trim() ? `Hi ${name.trim().split(" ")[0]}! 👋` : "Hi! 👋";
  return [
    hi,
    "",
    "Main Aman, JobsScope (jobsscope.in) se. Hum 1,300+ real jobs dikhate hain seedha company career pages se, students ke liye bilkul free.",
    "",
    "Hum har college se kuch Campus Ambassadors chun rahe hain. Aapko milega:",
    "✅ Certificate + LinkedIn recommendation",
    "✅ Har mahine top performer ko reward voucher",
    "✅ Company referral par 20% earning",
    "",
    "Kaam: apne college groups me jobs share karna, apne personal link se. Koi fee nahi.",
    "",
    `Apply (1 minute): ${SITE}/campus-ambassador?ref=wa-invite`,
    "",
    "Interested ho to batana 🙂",
  ].join("\n");
}

function welcomeMessage(a: AdminAmbassador) {
  return [
    `Hi ${a.full_name.split(" ")[0]}! 🎉`,
    "",
    "Aap JobsScope Campus Ambassador ke liye approve ho gaye ho.",
    "",
    "Aapka personal link:",
    ambassadorLink(a.code),
    "",
    "Isi link ko apne class groups, placement group aur clubs me share karo. Har naya visitor aapke naam count hoga.",
    `Apne numbers yahan dekho: ${SITE}/campus-ambassador?code=${a.code}`,
    "",
    `Levels: ${AMBASSADOR_LEVELS.map((l) => `${l.name} ${l.visitors}`).join(" · ")} visitors`,
    "",
    "All the best! — Team JobsScope",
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

function InviteCard() {
  const [name, setName] = useState("");
  const [text, setText] = useState(() => inviteMessage(""));
  const [phone, setPhone] = useState("");
  const onName = (v: string) => {
    setName(v);
    setText(inviteMessage(v));
  };
  const wa =
    phone.replace(/\D/g, "").length >= 10
      ? `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-primary">
          <GraduationCap className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-foreground">Invite a student</h3>
          <p className="text-xs text-muted-foreground">
            Found someone on LinkedIn? Send this on WhatsApp.
          </p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Input placeholder="Student name" value={name} onChange={(e) => onName(e.target.value)} />
        <Input
          placeholder="WhatsApp number (optional)"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <Textarea
        rows={9}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-2 text-sm"
      />
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Button asChild className="rounded-full bg-[#25D366] text-white hover:bg-[#1fb857]">
          <a href={wa} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="h-4 w-4" /> Open in WhatsApp
          </a>
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => void copy(text, "Message copied")}
        >
          <Copy className="h-4 w-4" aria-hidden="true" /> Copy message
        </Button>
        <Button asChild variant="ghost" className="rounded-full">
          <a href="/campus-ambassador" target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open page
          </a>
        </Button>
      </div>
    </section>
  );
}

function StatusBadge({ s }: { s: AdminAmbassador["status"] }) {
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
      {s}
    </span>
  );
}

function Row({ a, rank, onChanged }: { a: AdminAmbassador; rank: number; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const act = async (key: string, fn: () => Promise<void>, ok: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(ok);
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  };
  const wa = `https://wa.me/${waNumber(a.phone)}?text=${encodeURIComponent(welcomeMessage(a))}`;

  return (
    <li className="min-w-0 rounded-2xl border border-border bg-card p-3 shadow-card sm:p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold",
            rank === 1 && a.visitors > 0
              ? "bg-amber-400 text-amber-950"
              : "bg-secondary text-muted-foreground",
          )}
        >
          {rank}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="min-w-0 truncate text-left text-sm font-bold text-foreground hover:text-primary"
            >
              {a.full_name}
            </button>
            <StatusBadge s={a.status} />
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {a.college} · {a.city}
            {a.course ? ` · ${a.course}` : ""}
            {a.grad_year ? ` '${a.grad_year.slice(-2)}` : ""}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-base font-extrabold tabular-nums text-foreground">
            {nf.format(a.visitors)}
          </p>
          <p className="text-[10px] text-muted-foreground">{nf.format(a.applies)} applies</p>
          {!!a.recruits && (
            <p className="text-[10px] font-semibold text-primary">
              {nf.format(a.recruits)} invited
            </p>
          )}
        </div>
      </div>

      {open && (
        <div className="mt-3 space-y-1 break-words rounded-xl bg-surface p-3 text-xs text-foreground/85">
          <p>
            <span className="text-muted-foreground">Email:</span> {a.email}
          </p>
          <p>
            <span className="text-muted-foreground">WhatsApp:</span> {a.phone}
          </p>
          <p>
            <span className="text-muted-foreground">Code:</span>{" "}
            <span className="font-mono">ca-{a.code}</span>
          </p>
          <p>
            <span className="text-muted-foreground">Applied:</span>{" "}
            {new Date(a.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
          {a.referred_by && (
            <p>
              <span className="text-muted-foreground">Invited by:</span>{" "}
              <span className="font-mono">ca-{a.referred_by}</span>
            </p>
          )}
          {a.linkedin && (
            <p className="truncate">
              <a
                href={a.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                <Linkedin className="h-3 w-3" aria-hidden="true" /> LinkedIn profile
              </a>
            </p>
          )}
          {a.motivation && (
            <p className="whitespace-pre-line">
              <span className="text-muted-foreground">Plan:</span> {a.motivation}
            </p>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Button
          size="sm"
          variant="outline"
          className="h-8 rounded-full px-3"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide details" : "Details"}
        </Button>
        {a.status !== "approved" && (
          <Button
            size="sm"
            className="h-8 rounded-full px-3"
            disabled={!!busy}
            onClick={() =>
              void act("ok", () => updateAmbassador(a.id, { status: "approved" }), "Approved")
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
        {a.status !== "rejected" && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 rounded-full px-3"
            disabled={!!busy}
            onClick={() =>
              void act(
                "no",
                () => updateAmbassador(a.id, { status: "rejected" }),
                "Marked not approved",
              )
            }
          >
            {busy === "no" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <X className="h-3.5 w-3.5" />
            )}{" "}
            Reject
          </Button>
        )}
        <Button
          asChild
          size="sm"
          className="h-8 rounded-full bg-[#25D366] px-3 text-white hover:bg-[#1fb857]"
        >
          <a href={wa} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="h-3.5 w-3.5" /> Send link
          </a>
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="h-8 rounded-full px-3"
          onClick={() => void copy(ambassadorLink(a.code), "Link copied")}
        >
          <Copy className="h-3.5 w-3.5" /> Link
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto h-8 rounded-full px-2 text-muted-foreground hover:text-destructive"
          disabled={!!busy}
          aria-label={`Delete ${a.full_name}`}
          onClick={() => {
            if (window.confirm(`Delete ${a.full_name}'s application?`))
              void act("del", () => deleteAmbassador(a.id), "Deleted");
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </li>
  );
}

export function AmbassadorsPanel() {
  const [days, setDays] = useState<number>(30);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search.trim().toLowerCase());
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ["admin-ambassadors", days],
    queryFn: () => fetchAdminAmbassadors(days),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const all = useMemo(() => list.data ?? [], [list.data]);
  const rows = useMemo(
    () =>
      all
        .filter((a) => status === "all" || a.status === status)
        .filter(
          (a) =>
            !q ||
            `${a.full_name} ${a.college} ${a.city} ${a.email} ${a.code}`.toLowerCase().includes(q),
        )
        .sort(
          (x, y) => y.visitors - x.visitors || +new Date(y.created_at) - +new Date(x.created_at),
        ),
    [all, status, q],
  );
  const counts = useMemo(
    () => ({
      total: all.length,
      pending: all.filter((a) => a.status === "pending").length,
      approved: all.filter((a) => a.status === "approved").length,
      visitors: all.reduce((s, a) => s + a.visitors, 0),
      colleges: new Set(all.map((a) => a.college.trim().toLowerCase())).size,
    }),
    [all],
  );

  const missingSetup =
    list.isError &&
    /ambassador|function|schema cache|does not exist/i.test(String(list.error?.message));
  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin-ambassadors"] });
  const exportCsv = () => {
    const cols = [
      "full_name",
      "email",
      "phone",
      "college",
      "city",
      "course",
      "grad_year",
      "status",
      "code",
      "visitors",
      "applies",
      "referred_by",
      "recruits",
      "created_at",
    ] as const;
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      [...cols, "link"].join(","),
      ...rows.map((a) => [...cols.map((c) => esc(a[c])), esc(ambassadorLink(a.code))].join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const el = document.createElement("a");
    el.href = url;
    el.download = `jobsscope-ambassadors-${new Date().toISOString().slice(0, 10)}.csv`;
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          { label: "Applications", v: counts.total, icon: Users },
          { label: "Pending", v: counts.pending, icon: Loader2 },
          { label: "Approved", v: counts.approved, icon: Check },
          { label: "Colleges", v: counts.colleges, icon: GraduationCap },
          {
            label: `Visitors (${RANGES.find((r) => r.days === days)?.label})`,
            v: counts.visitors,
            icon: Trophy,
          },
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

      <div className="grid min-w-0 gap-4 lg:grid-cols-[1fr_1.15fr]">
        <InviteCard />

        <section className="min-w-0 space-y-3">
          <div className="flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card p-3 shadow-card">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" /> Leaderboard
              </h3>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 rounded-full"
                  onClick={exportCsv}
                  disabled={!rows.length}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">CSV</span>
                </Button>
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
                  {s}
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
                placeholder="Search name, college, city…"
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
              Run <span className="font-mono">supabase/manual/phase12_campus_ambassadors.sql</span>{" "}
              in Supabase → SQL Editor first.
            </div>
          ) : list.isError ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {String(list.error?.message)}
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {all.length
                ? "No ambassadors match this filter."
                : "No applications yet. Share the invite message with students to get started."}
            </div>
          ) : (
            <ol className="space-y-2">
              {rows.map((a, i) => (
                <Row key={a.id} a={a} rank={i + 1} onChanged={refresh} />
              ))}
            </ol>
          )}
        </section>
      </div>

      <AmbassadorShoutout />
    </div>
  );
}

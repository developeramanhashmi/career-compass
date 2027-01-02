import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ExternalLink,
  IndianRupee,
  Loader2,
  Mail,
  Phone,
  ReceiptText,
  RefreshCw,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  getOrderStatus,
  listAdminOrders,
  updateAdminOrder,
  type AdminOrder,
  type Fulfillment,
  type OrderStatus,
} from "@/services/payments";

const STATUS_STYLE: Record<OrderStatus, string> = {
  paid: "bg-emerald-100 text-emerald-800",
  active: "bg-amber-100 text-amber-800",
  created: "bg-muted text-muted-foreground",
  failed: "bg-red-100 text-red-700",
  expired: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground",
};
const STATUS_LABEL: Record<OrderStatus, string> = {
  paid: "Paid",
  active: "Pending",
  created: "Started",
  failed: "Failed",
  expired: "Expired",
  cancelled: "Cancelled",
};
const FULFILL: { value: Fulfillment; label: string }[] = [
  { value: "new", label: "New: to do" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done: live" },
  { value: "refunded", label: "Refunded" },
];

type Filter = "paid" | "pending" | "failed" | "all";

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

export function OrdersPanel() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: listAdminOrders,
    retry: 1,
    staleTime: 30_000,
  });
  const [filter, setFilter] = useState<Filter>("paid");
  const [showTest, setShowTest] = useState(true);

  const orders = q.data ?? [];
  const visible = useMemo(
    () =>
      orders.filter((o) => {
        if (!showTest && o.environment === "sandbox") return false;
        if (filter === "paid") return o.status === "paid";
        if (filter === "pending") return o.status === "active" || o.status === "created";
        if (filter === "failed") return ["failed", "expired", "cancelled"].includes(o.status);
        return true;
      }),
    [orders, filter, showTest],
  );

  const live = orders.filter((o) => o.environment === "production" && o.status === "paid");
  const revenue = live
    .filter((o) => o.fulfillment !== "refunded")
    .reduce((s, o) => s + o.amount, 0);
  const todo = orders.filter(
    (o) => o.status === "paid" && (o.fulfillment === "new" || o.fulfillment === "in_progress"),
  ).length;
  const testPaid = orders.filter((o) => o.environment === "sandbox" && o.status === "paid").length;

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "orders"] });

  if (q.isError) {
    const missing = (q.error as Error).message === "missing-table";
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
        {missing
          ? "Orders table not found. Run supabase/manual/phase21_payments.sql in Supabase → SQL Editor, then refresh."
          : `Could not load orders: ${(q.error as Error).message}`}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat
          icon={<IndianRupee className="h-4 w-4" />}
          label="Real revenue"
          value={`₹${revenue.toLocaleString("en-IN")}`}
        />
        <Stat
          icon={<ReceiptText className="h-4 w-4" />}
          label="Real paid orders"
          value={String(live.length)}
        />
        <Stat
          icon={<Loader2 className="h-4 w-4" />}
          label="To deliver"
          value={String(todo)}
          highlight={todo > 0}
        />
        <Stat
          icon={<ReceiptText className="h-4 w-4" />}
          label="Test payments"
          value={String(testPaid)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-border bg-muted/60 p-1">
          {(["paid", "pending", "failed", "all"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold capitalize",
                filter === f ? "bg-background text-primary shadow-sm" : "text-muted-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={showTest}
            onChange={(e) => setShowTest(e.target.checked)}
            className="accent-primary"
          />
          Show test orders
        </label>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto rounded-full"
          onClick={refresh}
          disabled={q.isFetching}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", q.isFetching && "animate-spin")} /> Refresh
        </Button>
      </div>

      {q.isPending ? (
        <div className="grid place-items-center rounded-2xl border border-border bg-card py-14">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No {filter === "all" ? "" : filter} orders yet. Orders appear here when someone pays on
          /advertise.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {visible.map((o) => (
            <OrderRow key={o.id} order={o} onChanged={refresh} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  highlight,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-3 shadow-card",
        highlight ? "border-amber-300" : "border-border",
      )}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1 text-lg font-extrabold tracking-tight text-foreground">{value}</p>
    </div>
  );
}

function OrderRow({ order: o, onChanged }: { order: AdminOrder; onChanged: () => void }) {
  const [fulfillment, setFulfillment] = useState<Fulfillment>(o.fulfillment);
  const [note, setNote] = useState(o.admin_note);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const dirty = fulfillment !== o.fulfillment || note !== o.admin_note;

  async function save() {
    setSaving(true);
    try {
      await updateAdminOrder(o.id, { fulfillment, admin_note: note.trim() });
      toast.success("Order updated");
      onChanged();
    } catch (e) {
      toast.error("Could not save", { description: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function recheck() {
    setChecking(true);
    try {
      const r = await getOrderStatus(o.order_id);
      toast.success(`Cashfree says: ${STATUS_LABEL[r.status]}`);
      onChanged();
    } catch (e) {
      toast.error("Could not check", { description: (e as Error).message });
    } finally {
      setChecking(false);
    }
  }

  const waText = encodeURIComponent(
    `Hi ${o.customer_name}, thanks for your JobsScope order ${o.order_id} (${o.plan_name}).`,
  );

  return (
    <li className="rounded-2xl border border-border bg-card p-3.5 shadow-card sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-bold",
                STATUS_STYLE[o.status],
              )}
            >
              {STATUS_LABEL[o.status]}
            </span>
            {o.environment === "sandbox" && (
              <Badge variant="outline" className="rounded-full text-[10px]">
                Test
              </Badge>
            )}
            <span className="text-sm font-bold text-foreground">₹{o.amount}</span>
            <span className="truncate text-sm text-foreground/80">{o.plan_name}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {o.company_name} · {o.customer_name} · {fmt(o.created_at)}
          </p>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">{o.order_id}</span>
      </div>

      {(o.job_link || o.details) && (
        <div className="mt-2 space-y-1 rounded-xl bg-surface p-2.5 text-xs">
          {o.job_link && (
            <a
              href={o.job_link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 break-all font-medium text-primary hover:underline"
            >
              <ExternalLink className="h-3 w-3 shrink-0" /> {o.job_link}
            </a>
          )}
          {o.details && <p className="whitespace-pre-wrap text-foreground/80">{o.details}</p>}
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        <a
          href={`mailto:${o.customer_email}`}
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
        >
          <Mail className="h-3 w-3" /> {o.customer_email}
        </a>
        <a
          href={`https://wa.me/91${o.customer_phone}?text=${waText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
        >
          <Phone className="h-3 w-3" /> {o.customer_phone}
        </a>
        {o.payment_method && <span className="text-muted-foreground">via {o.payment_method}</span>}
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <select
          value={fulfillment}
          onChange={(e) => setFulfillment(e.target.value as Fulfillment)}
          disabled={o.status !== "paid"}
          aria-label="Delivery status"
          className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium disabled:opacity-50"
        >
          {FULFILL.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (e.g. featured job ID, refund ref)"
          className="h-9 flex-1 rounded-xl text-xs"
          maxLength={300}
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            className="h-9 flex-1 rounded-xl sm:flex-none"
            onClick={save}
            disabled={!dirty || saving}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}{" "}
            Save
          </Button>
          {o.status !== "paid" && (
            <Button
              size="sm"
              variant="outline"
              className="h-9 flex-1 rounded-xl sm:flex-none"
              onClick={recheck}
              disabled={checking}
            >
              {checking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}{" "}
              Recheck
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, Mail, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BUSINESS, CONTACT } from "@/config/contact";
import { getOrderStatus } from "@/services/payments";

export const Route = createFileRoute("/payment-status")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) => ({
    order_id: typeof search["order_id"] === "string" ? search["order_id"].slice(0, 50) : "",
  }),
  head: () => ({
    meta: [
      { title: "Payment status — JobsScope" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PaymentStatusPage,
});

function PaymentStatusPage() {
  const { order_id } = Route.useSearch();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const q = useQuery({
    queryKey: ["payment-status", order_id],
    queryFn: () => getOrderStatus(order_id),
    enabled: mounted && !!order_id,
    retry: 1,
    // Cashfree can take a few seconds to confirm UPI; keep checking while pending.
    refetchInterval: (query) => {
      const s = query.state.data?.status;
      return s === "active" || s === "created" ? 4000 : false;
    },
    refetchIntervalInBackground: false,
  });

  const status = q.data?.status;
  const pending = !order_id ? false : !q.data || status === "active" || status === "created";
  const mail = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Payment ${order_id}`)}`;

  let icon = <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden="true" />;
  let title = "Checking your payment…";
  let text = "This usually takes a few seconds. Please don't close this page.";
  let tone = "bg-accent";

  if (!order_id) {
    icon = <XCircle className="h-10 w-10 text-muted-foreground" aria-hidden="true" />;
    title = "No order found";
    text = "Open this page from the payment screen, or pick a plan again.";
    tone = "bg-muted";
  } else if (q.isError) {
    icon = <Clock className="h-10 w-10 text-amber-600" aria-hidden="true" />;
    title = "We couldn't check the status right now";
    text =
      "If money was taken, your order is safe. Refresh in a minute or email us with your order ID.";
    tone = "bg-amber-50";
  } else if (status === "paid") {
    icon = <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />;
    title = "Payment received. Thank you!";
    text = q.data?.plan_name.startsWith("Sponsored")
      ? "We'll review your post and publish it within two working days. You'll hear from us by email."
      : "We'll check your job and feature it within one working day. You'll hear from us by email.";
    tone = "bg-emerald-50";
  } else if (status === "failed" || status === "expired" || status === "cancelled") {
    icon = <XCircle className="h-10 w-10 text-destructive" aria-hidden="true" />;
    title = status === "expired" ? "This payment link expired" : "Payment didn't go through";
    text =
      "No money was taken for this order. If your bank shows a debit, it is reversed automatically, usually within 5–7 working days.";
    tone = "bg-destructive/5";
  } else if (pending && q.data) {
    icon = <Clock className="h-10 w-10 animate-pulse text-amber-600" aria-hidden="true" />;
    title = "Waiting for confirmation";
    text = "If you have paid, this updates by itself in a few seconds.";
    tone = "bg-amber-50";
  }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-border bg-card p-6 text-center shadow-card sm:p-8">
        <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${tone}`}>
          {icon}
        </div>
        <h1 className="mt-5 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>

        {q.data && (
          <dl className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-surface p-3 text-left text-xs">
            <dt className="text-muted-foreground">Plan</dt>
            <dd className="text-right font-semibold text-foreground">{q.data.plan_name}</dd>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="text-right font-semibold text-foreground">₹{q.data.amount}</dd>
            <dt className="text-muted-foreground">Order ID</dt>
            <dd className="break-all text-right font-mono text-foreground">{order_id}</dd>
          </dl>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {status === "failed" || status === "expired" || status === "cancelled" ? (
            <Button asChild className="rounded-full">
              <Link to="/advertise">Try again</Link>
            </Button>
          ) : (
            <Button asChild className="rounded-full">
              <Link to="/jobs">Browse jobs</Link>
            </Button>
          )}
          <Button asChild variant="outline" className="rounded-full">
            <a href={mail}>
              <Mail className="h-4 w-4" aria-hidden="true" /> Email support
            </a>
          </Button>
        </div>
        <p className="mt-5 text-[11px] text-muted-foreground">
          Payments are received by {BUSINESS.legalName}. Support: {BUSINESS.supportEmail} ·{" "}
          {BUSINESS.phone}
        </p>
      </div>
    </section>
  );
}

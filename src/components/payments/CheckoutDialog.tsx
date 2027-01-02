import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CONTACT, BUSINESS } from "@/config/contact";
import { preloadCheckout, startCheckout, type PlanId } from "@/services/payments";

export interface CheckoutPlan {
  id: PlanId;
  name: string;
  price: string;
  period?: string;
}

const EMPTY = { name: "", email: "", phone: "", company: "", jobLink: "", details: "" };

export function CheckoutDialog({
  plan,
  onOpenChange,
}: {
  plan: CheckoutPlan | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [form, setForm] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSponsored = plan?.id === "sponsored";

  useEffect(() => {
    if (plan) {
      setError(null);
      preloadCheckout();
    }
  }, [plan]);

  const set = (k: keyof typeof EMPTY) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!plan || busy) return;
    if (!agree) {
      setError("Please accept the Terms and Refund Policy to continue.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await startCheckout({ plan: plan.id, ...form });
      // Cashfree now takes over the page; keep the button spinning.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment could not start. Please try again.");
      setBusy(false);
    }
  }

  const mailFallback = `mailto:${CONTACT.email}?subject=${encodeURIComponent(
    `Book ${plan?.name ?? "a plan"} on JobsScope`,
  )}`;

  return (
    <Dialog open={!!plan} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto rounded-3xl p-5 sm:p-6">
        <DialogHeader className="text-left">
          <DialogTitle className="text-lg font-extrabold tracking-tight">
            {plan?.name} · {plan?.price}
            {plan?.period ? (
              <span className="font-medium text-muted-foreground"> / {plan.period}</span>
            ) : null}
          </DialogTitle>
          <DialogDescription>
            {isSponsored
              ? "Tell us what to post. We review it and publish within two working days."
              : "Share your job link. We check it and feature it within one working day."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <FieldRow id="co-name" label="Your name">
              <Input
                id="co-name"
                required
                autoComplete="name"
                value={form.name}
                onChange={(e) => set("name")(e.target.value)}
              />
            </FieldRow>
            <FieldRow id="co-phone" label="Mobile number">
              <Input
                id="co-phone"
                required
                inputMode="tel"
                autoComplete="tel"
                placeholder="10-digit number"
                value={form.phone}
                onChange={(e) => set("phone")(e.target.value)}
              />
            </FieldRow>
          </div>
          <FieldRow id="co-email" label="Email (receipt is sent here)">
            <Input
              id="co-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
            />
          </FieldRow>
          <FieldRow id="co-company" label={isSponsored ? "Organisation name" : "Company name"}>
            <Input
              id="co-company"
              required
              autoComplete="organization"
              value={form.company}
              onChange={(e) => set("company")(e.target.value)}
            />
          </FieldRow>
          {isSponsored ? (
            <FieldRow id="co-details" label="What should the post say?">
              <Textarea
                id="co-details"
                required
                rows={3}
                placeholder="Short message and any link. No fees for jobs, no fake offers."
                value={form.details}
                onChange={(e) => set("details")(e.target.value)}
              />
            </FieldRow>
          ) : (
            <>
              <FieldRow id="co-job" label="Job link (official careers page)">
                <Input
                  id="co-job"
                  type="url"
                  required
                  inputMode="url"
                  placeholder="https://careers.yourcompany.com/..."
                  value={form.jobLink}
                  onChange={(e) => set("jobLink")(e.target.value)}
                />
              </FieldRow>
              <FieldRow id="co-notes" label="Anything else? (optional)">
                <Input
                  id="co-notes"
                  value={form.details}
                  onChange={(e) => set("details")(e.target.value)}
                />
              </FieldRow>
            </>
          )}

          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            />
            <span>
              I agree to the{" "}
              <Link to="/terms" className="font-semibold text-primary hover:underline">
                Terms
              </Link>
              ,{" "}
              <Link to="/refund-policy" className="font-semibold text-primary hover:underline">
                Refund Policy
              </Link>{" "}
              and{" "}
              <Link to="/service-delivery" className="font-semibold text-primary hover:underline">
                Service Delivery Policy
              </Link>
              . If we can't publish it, you get a full refund.
            </span>
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
            >
              {error}{" "}
              <a
                href={mailFallback}
                className="inline-flex items-center gap-1 font-semibold underline"
              >
                <Mail className="h-3 w-3" aria-hidden="true" /> Email us instead
              </a>
            </div>
          )}

          <Button type="submit" size="lg" disabled={busy} className="w-full rounded-full">
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4" aria-hidden="true" />
            )}
            {busy ? "Opening secure payment…" : `Pay ${plan?.price ?? ""} securely`}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            UPI, cards and net banking via Cashfree. Paid to {BUSINESS.legalName}.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FieldRow({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-foreground/80">
        {label}
      </Label>
      {children}
    </div>
  );
}

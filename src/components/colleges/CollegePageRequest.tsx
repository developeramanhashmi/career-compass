import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SITE_URL } from "@/lib/job-seo";
import { cn } from "@/lib/utils";
import { collegePath } from "@/lib/colleges";
import { requestCollegePage, type CollegeRequestResult } from "@/services/colleges";

const ROLES = ["Placement officer (TPO)", "Faculty", "Student", "Other"] as const;

/** "Get a free page for your college" form. The page goes live after an admin approves it. */
export function CollegePageRequest({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<CollegeRequestResult | null>(null);
  const [f, setF] = useState({
    name: "",
    city: "",
    website: "",
    contact_name: "",
    contact_role: ROLES[0] as string,
    contact_email: "",
    contact_phone: "",
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await requestCollegePage(f);
      setDone(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const url = done ? `${SITE_URL}${collegePath(done.slug)}` : "";

  return (
    <section
      id="college-page"
      className={cn(
        "relative scroll-mt-24 overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.24_0.09_268)] via-[oklch(0.28_0.11_250)] to-[oklch(0.33_0.09_200)] p-4 text-white shadow-card sm:p-6",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[oklch(0.72_0.14_190)] opacity-30 blur-[80px]"
      />
      <div className="relative">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[oklch(0.88_0.1_190)]">
          <Sparkles className="h-3 w-3" aria-hidden="true" /> Free
        </span>
        <h2 className="mt-2 text-lg font-extrabold sm:text-xl">
          Get your college its own JobsScope page
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/75">
          A page like{" "}
          <span className="font-mono text-white">jobsscope.in/colleges/your-college</span> with
          fresher jobs and internships near your campus, updated daily, plus a free jobs widget for
          your placement page. Send a request; we set it up and share the code with you.
        </p>

        {done ? (
          <div className="mt-4 rounded-2xl bg-white p-4 text-foreground">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              {done.status === "approved"
                ? "Your college page is live"
                : done.existing
                  ? "We already have a request for this college"
                  : "Request received"}
            </p>
            <p className="mt-1 break-all text-sm">
              <a
                href={url}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                {url.replace("https://", "")}
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </p>
            {done.status !== "approved" && (
              <p className="mt-1 text-xs text-muted-foreground">
                The page goes live after we check the details, usually within a day. We will send
                you the free jobs widget code for your website on email or WhatsApp.
              </p>
            )}
          </div>
        ) : !open ? (
          <Button
            onClick={() => setOpen(true)}
            className="mt-4 w-full rounded-full bg-white text-foreground hover:bg-white/90 sm:w-auto"
          >
            Request page & widget <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <form
            onSubmit={submit}
            className="mt-4 grid gap-3 rounded-2xl bg-white p-4 text-foreground sm:grid-cols-2"
          >
            <Field label="College name" id="cp-name" className="sm:col-span-2">
              <Input
                id="cp-name"
                required
                minLength={3}
                maxLength={140}
                value={f.name}
                onChange={set("name")}
                placeholder="e.g. ABC Institute of Technology"
              />
            </Field>
            <Field label="City" id="cp-city">
              <Input
                id="cp-city"
                required
                minLength={2}
                maxLength={60}
                value={f.city}
                onChange={set("city")}
                placeholder="e.g. Pune"
              />
            </Field>
            <Field label="College website (optional)" id="cp-site">
              <Input
                id="cp-site"
                maxLength={200}
                value={f.website}
                onChange={set("website")}
                placeholder="abc.edu.in"
                inputMode="url"
              />
            </Field>
            <Field label="Your name" id="cp-person">
              <Input
                id="cp-person"
                maxLength={80}
                value={f.contact_name}
                onChange={set("contact_name")}
              />
            </Field>
            <Field label="You are" id="cp-role">
              <select
                id="cp-role"
                value={f.contact_role}
                onChange={set("contact_role")}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Email" id="cp-email">
              <Input
                id="cp-email"
                type="email"
                required
                maxLength={120}
                value={f.contact_email}
                onChange={set("contact_email")}
              />
            </Field>
            <Field label="WhatsApp number (optional)" id="cp-phone">
              <Input
                id="cp-phone"
                type="tel"
                maxLength={20}
                value={f.contact_phone}
                onChange={set("contact_phone")}
              />
            </Field>
            {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center">
              <Button type="submit" disabled={busy} className="rounded-full">
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Send request
              </Button>
              <p className="text-[11px] text-muted-foreground">
                We only use your contact details to confirm the page. They are never shown.
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function Field({
  label,
  id,
  className,
  children,
}: {
  label: string;
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

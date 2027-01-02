import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Briefcase,
  Building2,
  ExternalLink,
  EyeOff,
  Loader2,
  RefreshCw,
  Sparkles,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Zap,
  BarChart3,
  MessageCircle,
  GraduationCap,
  School,
  Instagram,
  Linkedin,
  Globe,
  ChevronDown,
  Star,
  Link2,
  TrendingUp,
  IndianRupee,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Field, NativeSelect } from "@/components/admin/fields";
import { CompanyFormDialog } from "@/components/admin/CompanyFormDialog";
import { JobFormDialog, JOB_STATUS_OPTIONS } from "@/components/admin/JobFormDialog";
import { clearLiveCache } from "@/services/liveData";
import { PanelBoundary } from "@/components/admin/PanelBoundary";
import { lazyWithRetry } from "@/lib/lazy-retry";

// Heavier tabs load only when opened, so the admin panel itself opens faster.
const AnalyticsPanel = lazyWithRetry(() =>
  import("@/components/admin/AnalyticsPanel").then((m) => ({ default: m.AnalyticsPanel })),
);
const WhatsAppPostPanel = lazyWithRetry(() =>
  import("@/components/admin/WhatsAppPostPanel").then((m) => ({ default: m.WhatsAppPostPanel })),
);
const LinkedInPostPanel = lazyWithRetry(() =>
  import("@/components/admin/LinkedInPostPanel").then((m) => ({ default: m.LinkedInPostPanel })),
);
const InstagramPostPanel = lazyWithRetry(() =>
  import("@/components/admin/InstagramPostPanel").then((m) => ({ default: m.InstagramPostPanel })),
);
const AmbassadorsPanel = lazyWithRetry(() =>
  import("@/components/admin/AmbassadorsPanel").then((m) => ({ default: m.AmbassadorsPanel })),
);

const JobFlowPanel = lazyWithRetry(() =>
  import("@/components/admin/JobFlowPanel").then((m) => ({ default: m.JobFlowPanel })),
);

const SiteSettingsPanel = lazyWithRetry(() =>
  import("@/components/admin/SiteSettingsPanel").then((m) => ({ default: m.SiteSettingsPanel })),
);

const OrdersPanel = lazyWithRetry(() =>
  import("@/components/admin/OrdersPanel").then((m) => ({ default: m.OrdersPanel })),
);

const CollegesPanel = lazyWithRetry(() =>
  import("@/components/admin/CollegesPanel").then((m) => ({ default: m.CollegesPanel })),
);

import {
  adminDb,
  checkIsAdmin,
  deleteCompany,
  deleteDemoData,
  deleteJob,
  isAdminConfigured,
  isJobLive,
  listAdminCompanies,
  listAdminJobs,
  getAdminJob,
  listCrawlRuns,
  runCrawl,
  latestLinkCheck,
  runLinkCheck,
  type CrawlGroup,
  setJobStatus,
  listFeaturedJobMap,
  setJobFeatured,
  type AdminCompany,
  type AdminJob,
  type Session,
} from "@/services/adminData";

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Admin — JobsScope" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAdminConfigured()) {
      setReady(true);
      return;
    }
    const db = adminDb();
    db.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = db.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-[70vh]">
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8 lg:px-8">
        {!ready ? (
          <p className="py-20 text-center text-sm text-muted-foreground">Loading…</p>
        ) : !isAdminConfigured() ? (
          <Notice
            title="Database not connected"
            text="Add VITE_JOBSSCOPE_DB_URL and VITE_JOBSSCOPE_DB_KEY in Vercel and redeploy."
          />
        ) : !session ? (
          <LoginCard />
        ) : (
          <AdminGate session={session} />
        )}
      </div>
    </div>
  );
}

function Notice({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border bg-background p-8 text-center shadow-card">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function LoginCard() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await adminDb().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error("Wrong email or password");
  };

  return (
    <div className="mx-auto mt-6 max-w-sm overflow-hidden rounded-3xl border border-border bg-background shadow-card">
      <div className="bg-gradient-to-br from-[oklch(0.42_0.2_275)] via-[oklch(0.45_0.2_300)] to-[oklch(0.55_0.12_190)] px-8 py-8 text-white">
        <ShieldCheck className="h-8 w-8" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-semibold">Admin sign in</h1>
        <p className="mt-1 text-sm text-white/80">Manage JobsScope jobs and companies.</p>
      </div>
      <form onSubmit={submit} className="space-y-4 p-8">
        <Field label="Email" htmlFor="a-email">
          <Input
            id="a-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password" htmlFor="a-pass">
          <Input
            id="a-pass"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}

function AdminGate({ session }: { session: Session }) {
  const adminCheck = useQuery({
    queryKey: ["admin-check", session.user.id],
    queryFn: checkIsAdmin,
  });
  const signOut = () => adminDb().auth.signOut();

  if (adminCheck.isPending)
    return <p className="py-20 text-center text-sm text-muted-foreground">Checking access…</p>;
  if (adminCheck.isError || !adminCheck.data)
    return (
      <Notice
        title="No admin access"
        text={`${session.user.email ?? "This account"} is signed in but is not an admin.`}
        action={
          <Button variant="outline" onClick={signOut}>
            Sign out
          </Button>
        }
      />
    );
  return <Dashboard email={session.user.email ?? ""} onSignOut={signOut} />;
}

type Pending = { kind: "job"; item: AdminJob } | { kind: "company"; item: AdminCompany } | null;

function Dashboard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const qc = useQueryClient();
  const jobsQ = useQuery({ queryKey: ["admin-jobs"], queryFn: listAdminJobs });
  const companiesQ = useQuery({ queryKey: ["admin-companies"], queryFn: listAdminCompanies });

  const [jobDialog, setJobDialog] = useState<{ open: boolean; job: AdminJob | null }>({
    open: false,
    job: null,
  });
  const [companyDialog, setCompanyDialog] = useState<{
    open: boolean;
    company: AdminCompany | null;
  }>({ open: false, company: null });
  const [toDelete, setToDelete] = useState<Pending>(null);

  const openJobEditor = async (job: AdminJob) => {
    const t = toast.loading("Opening job…");
    try {
      const full = await qc.fetchQuery({
        queryKey: ["admin-job", job.id],
        queryFn: () => getAdminJob(job.id),
        staleTime: 30_000,
      });
      toast.dismiss(t);
      setJobDialog({ open: true, job: full });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open job", { id: t });
    }
  };

  const refresh = () => {
    clearLiveCache();
    void qc.invalidateQueries();
  };

  const jobs = useMemo(() => jobsQ.data ?? [], [jobsQ.data]);
  const companies = useMemo(() => companiesQ.data ?? [], [companiesQ.data]);
  const companyName = useMemo(() => new Map(companies.map((c) => [c.id, c.name])), [companies]);
  const liveCount = jobs.filter(isJobLive).length;

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      if (toDelete.kind === "job") await deleteJob(toDelete.item.id);
      else await deleteCompany(toDelete.item.id);
      toast.success("Deleted");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <div>
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.3_0.12_265)] via-[oklch(0.36_0.14_285)] to-[oklch(0.45_0.11_200)] p-4 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[oklch(0.75_0.14_185)]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[oklch(0.6_0.2_300)]/25 blur-3xl"
        />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/60">
                JobsScope
              </p>
              <h1 className="text-lg font-semibold leading-tight tracking-tight sm:text-2xl">
                Admin panel
              </h1>
              <p className="truncate text-xs text-white/70">{email}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="h-9 rounded-full bg-white/10 px-3 text-white hover:bg-white/20 hover:text-white"
            >
              <Link to="/" aria-label="View site">
                <Globe className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
                <span className="hidden sm:inline">View site</span>
              </Link>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onSignOut}
              aria-label="Sign out"
              className="h-9 rounded-full bg-white/10 px-3 text-white hover:bg-white/20 hover:text-white"
            >
              <LogOut className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          <Stat
            icon={<Zap className="h-4 w-4" />}
            label="Live on site"
            value={liveCount}
            dot="bg-emerald-400"
          />
          <Stat
            icon={<Briefcase className="h-4 w-4" />}
            label="All jobs"
            value={jobs.length}
            dot="bg-sky-300"
          />
          <Stat
            icon={<EyeOff className="h-4 w-4" />}
            label="Hidden / expired"
            value={jobs.length - liveCount}
            dot="bg-amber-300"
          />
          <Stat
            icon={<Building2 className="h-4 w-4" />}
            label="Companies"
            value={companies.length}
            dot="bg-fuchsia-300"
          />
        </div>
      </header>

      <CrawlerPanel jobs={jobs} companies={companies} onChanged={refresh} />

      <Tabs defaultValue="jobs" className="mt-6">
        <div className="sticky top-16 z-20 -mx-3 bg-background/85 px-3 py-2 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <TabsList className="no-scrollbar flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-border bg-muted/60 p-1 sm:w-auto sm:inline-flex">
            {[
              { v: "jobs", label: "Jobs", icon: Briefcase },
              { v: "orders", label: "Orders", icon: IndianRupee },
              { v: "flow", label: "Job flow", icon: TrendingUp },
              { v: "analytics", label: "Analytics", icon: BarChart3 },
              { v: "companies", label: "Companies", icon: Building2 },
              { v: "whatsapp", label: "WhatsApp", icon: MessageCircle },
              { v: "linkedin", label: "LinkedIn", icon: Linkedin },
              { v: "instagram", label: "Instagram", icon: Instagram },
              { v: "ambassadors", label: "Ambassadors", icon: GraduationCap },
              { v: "colleges", label: "Colleges", icon: School },
              { v: "settings", label: "Settings", icon: Settings },
            ].map(({ v, label, icon: Icon }) => (
              <TabsTrigger
                key={v}
                value={v}
                className="shrink-0 gap-1.5 rounded-xl px-3.5 py-2 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="jobs" className="mt-4">
          <JobsPanel
            jobs={jobs}
            loading={jobsQ.isPending}
            error={jobsQ.isError}
            companies={companies}
            companyName={companyName}
            onAdd={() => setJobDialog({ open: true, job: null })}
            onEdit={(job) => void openJobEditor(job)}
            onDelete={(job) => setToDelete({ kind: "job", item: job })}
            onChanged={refresh}
          />
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          <PanelBoundary>
            <OrdersPanel />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="flow" className="mt-4">
          <PanelBoundary>
            <JobFlowPanel jobs={jobs} companies={companies} />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="analytics" className="mt-4">
          <PanelBoundary>
            <AnalyticsPanel />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="companies" className="mt-4">
          <CompaniesPanel
            companies={companies}
            jobs={jobs}
            loading={companiesQ.isPending}
            error={companiesQ.isError}
            onAdd={() => setCompanyDialog({ open: true, company: null })}
            onEdit={(company) => setCompanyDialog({ open: true, company })}
            onDelete={(company) => setToDelete({ kind: "company", item: company })}
          />
        </TabsContent>

        <TabsContent value="whatsapp" className="mt-4">
          <PanelBoundary>
            <WhatsAppPostPanel jobs={jobs} companyName={companyName} />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="linkedin" className="mt-4">
          <PanelBoundary>
            <LinkedInPostPanel jobs={jobs} companyName={companyName} />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="instagram" className="mt-4">
          <PanelBoundary>
            <InstagramPostPanel jobs={jobs} companyName={companyName} />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="ambassadors" className="mt-4">
          <PanelBoundary>
            <AmbassadorsPanel />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="colleges" className="mt-4">
          <PanelBoundary>
            <CollegesPanel />
          </PanelBoundary>
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          <PanelBoundary>
            <div className="mx-auto max-w-2xl">
              <SiteSettingsPanel />
            </div>
          </PanelBoundary>
        </TabsContent>
      </Tabs>

      <JobFormDialog
        open={jobDialog.open}
        job={jobDialog.job}
        companies={companies}
        onOpenChange={(open) => setJobDialog((d) => ({ ...d, open }))}
        onSaved={refresh}
      />
      <CompanyFormDialog
        open={companyDialog.open}
        company={companyDialog.company}
        onOpenChange={(open) => setCompanyDialog((d) => ({ ...d, open }))}
        onSaved={refresh}
      />

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {toDelete?.kind === "job" ? `"${toDelete.item.title}"` : toDelete?.item.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.kind === "company"
                ? `This also deletes all ${jobs.filter((j) => j.company_id === toDelete.item.id).length} jobs of this company. This can't be undone.`
                : "This can't be undone. To just hide it, set its status to Removed instead."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CrawlerPanel({
  jobs,
  companies,
  onChanged,
}: {
  jobs: AdminJob[];
  companies: AdminCompany[];
  onChanged: () => void;
}) {
  const runsQ = useQuery({ queryKey: ["admin-crawl-runs"], queryFn: listCrawlRuns });
  const [crawling, setCrawling] = useState<CrawlGroup | null>(null);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const last = runsQ.data?.[0];
  const crawlCompanies = companies.filter((c) => c.crawl_enabled === true).length;
  const workdayCompanies = companies.filter(
    (c) => c.crawl_enabled === true && c.ats_provider === "workday",
  ).length;
  const autoLive = jobs.filter(
    (j) => Boolean(j.source) && j.source !== "manual" && isJobLive(j),
  ).length;
  const demoJobs = jobs.filter((j) => j.is_demo).length;
  const demoCompanies = companies.filter((c) => c.is_demo).length;

  const crawlNow = async (group: CrawlGroup) => {
    setCrawling(group);
    const t = toast.loading(
      group === "workday"
        ? "Reading Workday sites… up to 2 minutes"
        : "Fetching latest jobs… this can take up to 2 minutes",
    );
    try {
      const res = await runCrawl(group);
      if ("error" in res) {
        toast.error(res.error, { id: t });
      } else {
        const failed = res.summary?.filter((s) => s.status === "failed").length ?? 0;
        toast.success(
          `Done: ${res.jobs_found} jobs found, ${res.jobs_added} new, ${res.jobs_closed} closed` +
            (failed ? ` · ${failed} companies failed` : ""),
          { id: t },
        );
        if (res.waiting)
          toast.info(
            `${res.waiting} ${group === "workday" ? "Workday " : ""}companies left – press Crawl again or the next scheduled run picks them up`,
          );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Crawl failed", { id: t });
    } finally {
      setCrawling(null);
      void runsQ.refetch();
      onChanged();
    }
  };

  const removeDemo = async () => {
    setDeleting(true);
    try {
      await deleteDemoData();
      toast.success("Demo data deleted");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete demo data");
    } finally {
      setDeleting(false);
      setConfirmDemo(false);
    }
  };

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div className="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">Automatic jobs</p>
            <p className="text-sm text-muted-foreground">
              {crawlCompanies} companies · {autoLive} live jobs · daily at 6:00 AM
              {workdayCompanies > 0 ? " · Workday every 3 hours" : ""}
            </p>
            <p className="mt-1 break-words text-xs text-muted-foreground">
              {runsQ.isPending
                ? "Loading last run…"
                : last
                  ? `Last run ${fmtDateTime(last.started_at)} (${last.crawl_group === "workday" ? "Workday, " : ""}${last.trigger === "manual" ? "manual" : "automatic"}) · ${statusLabel(last.status)} · ${last.jobs_found} found, ${last.jobs_added} new, ${last.jobs_closed} closed`
                  : "No crawl yet. Press “Crawl now” to fetch the first jobs."}
            </p>
          </div>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap md:w-auto md:shrink-0 md:justify-end [&>button]:h-auto [&>button]:min-h-10 [&>button]:w-full [&>button]:whitespace-normal [&>button]:rounded-xl [&>button]:py-2 [&>button]:text-center [&>button]:leading-tight sm:[&>button]:w-auto">
          {(demoJobs > 0 || demoCompanies > 0) && (
            <Button variant="outline" onClick={() => setConfirmDemo(true)} disabled={deleting}>
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Delete demo data</span>
            </Button>
          )}
          {workdayCompanies > 0 && (
            <Button
              variant="outline"
              onClick={() => crawlNow("workday")}
              disabled={crawling !== null}
            >
              {crawling === "workday" ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{crawling === "workday" ? "Reading Workday…" : "Crawl Workday"}</span>
              {crawling !== "workday" && (
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
                  {workdayCompanies}
                </span>
              )}
            </Button>
          )}
          <Button
            onClick={() => crawlNow("boards")}
            disabled={crawling !== null || crawlCompanies === 0}
          >
            {crawling === "boards" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{crawling === "boards" ? "Crawling…" : "Crawl now"}</span>
          </Button>
        </div>
      </div>

      {last && last.summary.length > 0 && (
        <details className="group border-t border-border px-4 py-3 text-sm sm:px-5">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
            Details of last run
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <ul className="mt-2 grid max-h-72 gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
            {last.summary.map((s) => (
              <li key={s.company} className="flex justify-between gap-3 text-xs">
                <span className="truncate">{s.company}</span>
                {s.status === "ok" ? (
                  <span className="text-muted-foreground">
                    {s.found} jobs · {s.added} new · {s.closed} closed
                  </span>
                ) : (
                  <span className="truncate text-destructive" title={s.error}>
                    failed{s.error ? `: ${s.error}` : ""}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      <LinkCheckRow onChanged={onChanged} />

      <AlertDialog open={confirmDemo} onOpenChange={setConfirmDemo}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes {demoJobs} demo jobs and {demoCompanies} demo companies (Google,
              Microsoft and others added for testing). Real and automatic jobs stay. This can't be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={removeDemo}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete demo data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

/** Apply-link checker: hides jobs whose "Apply" page is gone. */
function LinkCheckRow({ onChanged }: { onChanged: () => void }) {
  const lastQ = useQuery({ queryKey: ["admin-link-check"], queryFn: latestLinkCheck });
  const [checking, setChecking] = useState(false);
  const last = lastQ.data;

  const checkNow = async () => {
    setChecking(true);
    const t = toast.loading("Opening apply links… up to 2 minutes");
    try {
      const res = await runLinkCheck();
      if ("error" in res) toast.error(res.error, { id: t });
      else
        toast.success(
          `Checked ${res.checked} links: ${res.ok} OK, ${res.broken} broken` +
            (res.hidden ? `, ${res.hidden} jobs hidden` : "") +
            (res.unknown ? `, ${res.unknown} couldn't open (tried again later)` : ""),
          { id: t },
        );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Link check failed", { id: t });
    } finally {
      setChecking(false);
      void lastQ.refetch();
      onChanged();
    }
  };

  return (
    <div className="border-t border-border px-4 py-3 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[oklch(0.95_0.05_188)] text-[oklch(0.42_0.1_195)]">
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Apply link check</p>
            <p className="break-words text-xs text-muted-foreground">
              {lastQ.isPending
                ? "Loading…"
                : last
                  ? `Last check ${fmtDateTime(last.started_at)} (${last.trigger === "manual" ? "manual" : "automatic"}) · ${last.checked} checked · ${last.broken} broken · ${last.hidden} hidden`
                  : "Twice a day at 8 AM and 8 PM. A job is hidden after its link is broken on two checks."}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={checkNow}
          disabled={checking}
          className="h-auto min-h-10 w-full whitespace-normal rounded-xl py-2 leading-tight sm:w-auto sm:shrink-0"
        >
          {checking ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{checking ? "Checking links…" : "Check apply links"}</span>
        </Button>
      </div>
      {last && last.summary.length > 0 && (
        <details className="group mt-2 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
            Jobs hidden in last check
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <ul className="mt-2 grid max-h-56 gap-1 overflow-y-auto pr-1">
            {last.summary.map((j, i) => (
              <li key={i} className="flex min-w-0 justify-between gap-3 text-xs">
                <span className="min-w-0 truncate">
                  {j.title}
                  {j.company ? ` · ${j.company}` : ""}
                </span>
                <span className="shrink-0 text-muted-foreground">{String(j.code)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

const statusLabel = (s: string) =>
  s === "success"
    ? "all OK"
    : s === "partial"
      ? "some failed"
      : s === "failed"
        ? "failed"
        : "running";

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

function Stat({
  icon,
  label,
  value,
  dot,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  dot: string;
}) {
  return (
    <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur sm:p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/70 sm:text-xs">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
        <span className="truncate">{label}</span>
        <span className="ml-auto text-white/50">{icon}</span>
      </div>
      <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight sm:text-3xl">
        {value.toLocaleString("en-IN")}
      </p>
    </div>
  );
}

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "—";

function JobsPanel({
  jobs,
  loading,
  error,
  companies,
  companyName,
  onAdd,
  onEdit,
  onDelete,
  onChanged,
}: {
  jobs: AdminJob[];
  loading: boolean;
  error: boolean;
  companies: AdminCompany[];
  companyName: Map<string, string>;
  onAdd: () => void;
  onEdit: (job: AdminJob) => void;
  onDelete: (job: AdminJob) => void;
  onChanged: () => void;
}) {
  const [search, setSearch] = useState("");
  const [company, setCompany] = useState("");
  const [show, setShow] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  const term = useDeferredValue(search.trim().toLowerCase());
  useEffect(() => setLimit(PAGE), [term, company, show]);

  const featuredQuery = useQuery({
    queryKey: ["admin", "featured"],
    queryFn: listFeaturedJobMap,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const featuredUntil = (id: string) => {
    const until = featuredQuery.data?.get(id);
    return until && new Date(until).getTime() > Date.now() ? until : null;
  };

  const counts = useMemo(() => {
    const live = jobs.filter(isJobLive).length;
    const map = featuredQuery.data;
    const now = Date.now();
    const featured = map
      ? [...map.values()].filter((until) => new Date(until).getTime() > now).length
      : 0;
    return { all: jobs.length, live, hidden: jobs.length - live, featured };
  }, [jobs, featuredQuery.data]);

  const filtered = useMemo(
    () =>
      jobs.filter((j) => {
        if (
          term &&
          !`${j.title} ${companyName.get(j.company_id) ?? ""} ${j.location}`
            .toLowerCase()
            .includes(term)
        )
          return false;
        if (company && j.company_id !== company) return false;
        if (show === "live" && !isJobLive(j)) return false;
        if (show === "hidden" && isJobLive(j)) return false;
        if (show === "featured" && !featuredUntil(j.id)) return false;
        return true;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [jobs, term, company, show, companyName, featuredQuery.data],
  );
  const visible = filtered.slice(0, limit);

  const changeFeatured = async (job: AdminJob, days: number | null) => {
    try {
      await setJobFeatured(job.id, days);
      toast.success(days ? `Featured for ${days} days` : "Removed from featured");
      clearLiveCache();
      await featuredQuery.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update");
    }
  };

  const changeStatus = async (job: AdminJob, status: string) => {
    try {
      await setJobStatus(job.id, status);
      toast.success("Status updated");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update");
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-card">
      <div className="space-y-3 border-b border-border bg-muted/30 p-3 sm:p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, company, city"
              className="h-10 rounded-xl bg-background pl-9"
              aria-label="Search jobs"
            />
          </div>
          <Button
            onClick={onAdd}
            className="h-10 shrink-0 rounded-xl px-3 sm:px-4"
            aria-label="Add job"
          >
            <Plus className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
            <span className="hidden sm:inline">Add job</span>
          </Button>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
            {(
              [
                ["all", "All"],
                ["live", "Live"],
                ["hidden", "Hidden"],
                ["featured", "Featured"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setShow(v)}
                aria-pressed={show === v}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  show === v
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[10px] tabular-nums",
                    show === v ? "bg-white/20" : "bg-muted",
                  )}
                >
                  {counts[v].toLocaleString("en-IN")}
                </span>
              </button>
            ))}
          </div>
          <div className="sm:ml-auto sm:w-56">
            <NativeSelect
              id="f-company"
              value={company}
              onChange={setCompany}
              placeholder="All companies"
              options={companies.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>
        </div>
      </div>

      {loading && <p className="p-8 text-center text-sm text-muted-foreground">Loading jobs…</p>}
      {error && <p className="p-8 text-center text-sm text-destructive">Could not load jobs.</p>}
      {!loading && !error && filtered.length === 0 && (
        <p className="p-8 text-center text-sm text-muted-foreground">No jobs match.</p>
      )}
      {!loading && filtered.length > 0 && (
        <p className="px-4 pt-3 text-xs text-muted-foreground">
          Showing {visible.length.toLocaleString("en-IN")} of{" "}
          {filtered.length.toLocaleString("en-IN")}
        </p>
      )}

      <ul className="divide-y divide-border">
        {visible.map((job) => {
          const live = isJobLive(job);
          const until = featuredUntil(job.id);
          return (
            <li
              key={job.id}
              className="flex flex-col gap-3 p-3 transition-colors hover:bg-muted/30 sm:p-4 md:flex-row md:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      live ? "bg-emerald-500" : "bg-muted-foreground/40",
                    )}
                    aria-label={live ? "Live" : "Hidden"}
                  />
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-medium leading-snug md:line-clamp-1">
                      {job.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      <span className="font-medium text-foreground/80">
                        {companyName.get(job.company_id) ?? job.company_id}
                      </span>{" "}
                      · {job.location || "—"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      {live ? (
                        <Badge className="h-5 bg-emerald-100 px-1.5 text-[10px] text-emerald-700 hover:bg-emerald-100">
                          Live
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                          Hidden
                        </Badge>
                      )}
                      {until && (
                        <Badge className="h-5 gap-1 bg-amber-100 px-1.5 text-[10px] text-amber-800 hover:bg-amber-100">
                          <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                          Featured till {fmtDate(until)}
                        </Badge>
                      )}
                      {job.is_demo && (
                        <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                          Demo
                        </Badge>
                      )}
                      {job.source && job.source !== "manual" && (
                        <Badge
                          variant="outline"
                          className="h-5 border-primary/30 px-1.5 text-[10px] text-primary"
                        >
                          Auto
                        </Badge>
                      )}
                      <span>Posted {fmtDate(job.posted_at)}</span>
                      {job.application_deadline && (
                        <span>· Deadline {fmtDate(job.application_deadline)}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 pl-4 md:pl-0">
                <div className="min-w-0 flex-1 md:w-36 md:flex-none">
                  <NativeSelect
                    id={`s-${job.id}`}
                    value={job.status}
                    onChange={(v) => changeStatus(job, v)}
                    options={JOB_STATUS_OPTIONS}
                  />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={until ? "Featured job options" : "Feature this job"}
                      className={cn(until && "text-amber-500 hover:text-amber-600")}
                    >
                      <Star className={cn("h-4 w-4", until && "fill-current")} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuLabel className="text-xs">
                      {until ? `Featured till ${fmtDate(until)}` : "Feature this job"}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {[7, 15, 30].map((d) => (
                      <DropdownMenuItem key={d} onSelect={() => changeFeatured(job, d)}>
                        {until ? `Reset to ${d} days` : `Feature for ${d} days`}
                      </DropdownMenuItem>
                    ))}
                    {until && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => changeFeatured(job, null)}
                          className="text-destructive focus:text-destructive"
                        >
                          Remove featured
                        </DropdownMenuItem>
                      </>
                    )}
                    {featuredQuery.data === null && (
                      <p className="px-2 pb-1.5 pt-1 text-[11px] leading-snug text-muted-foreground">
                        First run phase11_featured_jobs.sql in Supabase.
                      </p>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="ghost" size="icon" asChild aria-label="Open apply link">
                  <a href={job.source_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(job)}
                  aria-label="Edit job"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(job)}
                  aria-label="Delete job"
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {filtered.length > limit && (
        <div className="border-t border-border p-3 text-center">
          <Button
            variant="outline"
            className="w-full rounded-xl sm:w-auto"
            onClick={() => setLimit((l) => l + PAGE)}
          >
            Show {Math.min(PAGE, filtered.length - limit)} more
          </Button>
        </div>
      )}
    </div>
  );
}

const PAGE = 50;

function CompaniesPanel({
  companies,
  jobs,
  loading,
  error,
  onAdd,
  onEdit,
  onDelete,
}: {
  companies: AdminCompany[];
  jobs: AdminJob[];
  loading: boolean;
  error: boolean;
  onAdd: () => void;
  onEdit: (c: AdminCompany) => void;
  onDelete: (c: AdminCompany) => void;
}) {
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const term = useDeferredValue(search.trim().toLowerCase());
  useEffect(() => setLimit(PAGE), [term]);
  const stats = useMemo(() => {
    const m = new Map<string, { total: number; live: number }>();
    for (const j of jobs) {
      const e = m.get(j.company_id) ?? { total: 0, live: 0 };
      e.total++;
      if (isJobLive(j)) e.live++;
      m.set(j.company_id, e);
    }
    return m;
  }, [jobs]);
  const filtered = useMemo(
    () => companies.filter((c) => `${c.name} ${c.industry}`.toLowerCase().includes(term)),
    [companies, term],
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-card">
      <div className="flex gap-2 border-b border-border bg-muted/30 p-3 sm:p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies"
            className="h-10 rounded-xl bg-background pl-9"
            aria-label="Search companies"
          />
        </div>
        <Button
          onClick={onAdd}
          className="h-10 shrink-0 rounded-xl px-3 sm:px-4"
          aria-label="Add company"
        >
          <Plus className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
          <span className="hidden sm:inline">Add company</span>
        </Button>
      </div>

      {loading && (
        <p className="p-8 text-center text-sm text-muted-foreground">Loading companies…</p>
      )}
      {error && (
        <p className="p-8 text-center text-sm text-destructive">Could not load companies.</p>
      )}

      <ul className="divide-y divide-border">
        {filtered.slice(0, limit).map((c) => {
          const st = stats.get(c.id) ?? { total: 0, live: 0 };
          const live = st.live;
          const total = { length: st.total };
          return (
            <li
              key={c.id}
              className="flex items-center gap-2 p-3 transition-colors hover:bg-muted/30 sm:gap-3 sm:p-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                  {c.logo.startsWith("http") ? (
                    <img
                      src={c.logo}
                      alt=""
                      loading="lazy"
                      className="h-10 w-10 rounded-xl bg-white object-contain p-1"
                    />
                  ) : (
                    c.logo || c.name.slice(0, 2)
                  )}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{c.name}</p>
                    {!c.is_active && <Badge variant="secondary">Hidden</Badge>}
                    {c.is_demo && <Badge variant="outline">Demo</Badge>}
                    {c.crawl_enabled && (
                      <Badge variant="outline" className="border-primary/30 text-primary">
                        Auto · {c.ats_provider}
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{c.industry || "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/80">{live} live</span> /{" "}
                    {total.length} jobs
                    {c.crawl_enabled && c.last_crawled_at && (
                      <>
                        {" "}
                        · last fetch {fmtDate(c.last_crawled_at)}{" "}
                        {c.last_crawl_status === "ok" ? (
                          <span className="text-emerald-600">✓</span>
                        ) : c.last_crawl_status?.startsWith("ok") ? (
                          <span className="text-amber-600" title={c.last_crawl_status}>
                            partial
                          </span>
                        ) : (
                          <span className="text-destructive" title={c.last_crawl_status ?? ""}>
                            failed
                          </span>
                        )}
                      </>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center">
                <Button variant="ghost" size="icon" asChild aria-label="View company page">
                  <Link to="/companies/$company" params={{ company: c.id }}>
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(c)}
                  aria-label="Edit company"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(c)}
                  aria-label="Delete company"
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {filtered.length > limit && (
        <div className="border-t border-border p-3 text-center">
          <Button
            variant="outline"
            className="w-full rounded-xl sm:w-auto"
            onClick={() => setLimit((l) => l + PAGE)}
          >
            Show {Math.min(PAGE, filtered.length - limit)} more
          </Button>
        </div>
      )}
    </div>
  );
}

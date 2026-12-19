import { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";
import { WhatsAppPostPanel } from "@/components/admin/WhatsAppPostPanel";
import { LinkedInPostPanel } from "@/components/admin/LinkedInPostPanel";
import { AnalyticsPanel } from "@/components/admin/AnalyticsPanel";
import { clearLiveCache } from "@/services/liveData";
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
  listCrawlRuns,
  runCrawl,
  type CrawlGroup,
  setJobStatus,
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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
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

  const refresh = () => {
    clearLiveCache();
    void qc.invalidateQueries();
  };

  const jobs = jobsQ.data ?? [];
  const companies = companiesQ.data ?? [];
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <JobScopeLogo variant="compact" linked={false} />
          <div>
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Admin panel</h1>
            <p className="text-xs text-muted-foreground">{email}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onSignOut}>
          <LogOut className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          icon={<Zap className="h-4 w-4" />}
          label="Live on site"
          value={liveCount}
          tone="text-emerald-600"
        />
        <Stat icon={<Briefcase className="h-4 w-4" />} label="All jobs" value={jobs.length} />
        <Stat
          icon={<EyeOff className="h-4 w-4" />}
          label="Hidden / expired"
          value={jobs.length - liveCount}
          tone="text-amber-600"
        />
        <Stat icon={<Building2 className="h-4 w-4" />} label="Companies" value={companies.length} />
      </div>

      <CrawlerPanel jobs={jobs} companies={companies} onChanged={refresh} />

      <Tabs defaultValue="jobs" className="mt-8">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="jobs">Jobs</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="companies">Companies</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp post</TabsTrigger>
          <TabsTrigger value="linkedin">LinkedIn post</TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="mt-4">
          <JobsPanel
            jobs={jobs}
            loading={jobsQ.isPending}
            error={jobsQ.isError}
            companies={companies}
            companyName={companyName}
            onAdd={() => setJobDialog({ open: true, job: null })}
            onEdit={(job) => setJobDialog({ open: true, job })}
            onDelete={(job) => setToDelete({ kind: "job", item: job })}
            onChanged={refresh}
          />
        </TabsContent>

        <TabsContent value="analytics" className="mt-4">
          <AnalyticsPanel />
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
          <WhatsAppPostPanel jobs={jobs} companyName={companyName} />
        </TabsContent>

        <TabsContent value="linkedin" className="mt-4">
          <LinkedInPostPanel jobs={jobs} companyName={companyName} />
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
          toast.info(`${res.waiting} Workday companies left – the next run picks them up`);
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
    <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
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
            <p className="mt-1 text-xs text-muted-foreground">
              {runsQ.isPending
                ? "Loading last run…"
                : last
                  ? `Last run ${fmtDateTime(last.started_at)} (${last.crawl_group === "workday" ? "Workday, " : ""}${last.trigger === "manual" ? "manual" : "automatic"}) · ${statusLabel(last.status)} · ${last.jobs_found} found, ${last.jobs_added} new, ${last.jobs_closed} closed`
                  : "No crawl yet. Press “Crawl now” to fetch the first jobs."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(demoJobs > 0 || demoCompanies > 0) && (
            <Button variant="outline" onClick={() => setConfirmDemo(true)} disabled={deleting}>
              <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Delete demo data
            </Button>
          )}
          {workdayCompanies > 0 && (
            <Button
              variant="outline"
              onClick={() => crawlNow("workday")}
              disabled={crawling !== null}
            >
              {crawling === "workday" ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              )}
              {crawling === "workday" ? "Reading Workday…" : `Crawl Workday (${workdayCompanies})`}
            </Button>
          )}
          <Button
            onClick={() => crawlNow("boards")}
            disabled={crawling !== null || crawlCompanies === 0}
          >
            {crawling === "boards" ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            )}
            {crawling === "boards" ? "Crawling…" : "Crawl now"}
          </Button>
        </div>
      </div>

      {last && last.summary.length > 0 && (
        <details className="border-t border-border px-5 py-3 text-sm">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            Details of last run
          </summary>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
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
  tone = "text-foreground",
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-background p-4 shadow-card">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className={`mt-2 text-2xl font-semibold ${tone}`}>{value}</p>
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

  const filtered = jobs.filter((j) => {
    const term = search.trim().toLowerCase();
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
    return true;
  });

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
    <div className="rounded-2xl border border-border bg-background shadow-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, company, city"
            className="pl-9"
            aria-label="Search jobs"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:flex">
          <div className="lg:w-48">
            <NativeSelect
              id="f-company"
              value={company}
              onChange={setCompany}
              placeholder="All companies"
              options={companies.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>
          <div className="lg:w-40">
            <NativeSelect
              id="f-show"
              value={show}
              onChange={setShow}
              options={[
                { value: "all", label: "All jobs" },
                { value: "live", label: "Live only" },
                { value: "hidden", label: "Hidden / expired" },
              ]}
            />
          </div>
        </div>
        <Button onClick={onAdd}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add job
        </Button>
      </div>

      {loading && <p className="p-8 text-center text-sm text-muted-foreground">Loading jobs…</p>}
      {error && <p className="p-8 text-center text-sm text-destructive">Could not load jobs.</p>}
      {!loading && !error && filtered.length === 0 && (
        <p className="p-8 text-center text-sm text-muted-foreground">No jobs match.</p>
      )}

      <ul className="divide-y divide-border">
        {filtered.map((job) => {
          const live = isJobLive(job);
          return (
            <li key={job.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium">{job.title}</p>
                  {live ? (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                      Live
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Hidden</Badge>
                  )}
                  {job.is_demo && <Badge variant="outline">Demo</Badge>}
                  {job.source && job.source !== "manual" && (
                    <Badge variant="outline" className="border-primary/30 text-primary">
                      Auto
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {companyName.get(job.company_id) ?? job.company_id} · {job.location || "—"} ·
                  Posted {fmtDate(job.posted_at)} · Deadline {fmtDate(job.application_deadline)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-36">
                  <NativeSelect
                    id={`s-${job.id}`}
                    value={job.status}
                    onChange={(v) => changeStatus(job, v)}
                    options={JOB_STATUS_OPTIONS}
                  />
                </div>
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
    </div>
  );
}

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
  const filtered = companies.filter((c) =>
    `${c.name} ${c.industry}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="rounded-2xl border border-border bg-background shadow-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies"
            className="pl-9"
            aria-label="Search companies"
          />
        </div>
        <Button onClick={onAdd}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Add company
        </Button>
      </div>

      {loading && (
        <p className="p-8 text-center text-sm text-muted-foreground">Loading companies…</p>
      )}
      {error && (
        <p className="p-8 text-center text-sm text-destructive">Could not load companies.</p>
      )}

      <ul className="divide-y divide-border">
        {filtered.map((c) => {
          const total = jobs.filter((j) => j.company_id === c.id);
          const live = total.filter(isJobLive).length;
          return (
            <li key={c.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
                  {c.logo.startsWith("http") ? (
                    <img src={c.logo} alt="" className="h-10 w-10 rounded-xl object-contain" />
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
                  <p className="text-xs text-muted-foreground">
                    {c.industry || "—"} · {live} live / {total.length} jobs
                    {c.crawl_enabled && c.last_crawled_at && (
                      <>
                        {" "}
                        · last fetch {fmtDate(c.last_crawled_at)}{" "}
                        {c.last_crawl_status === "ok" ? (
                          <span className="text-emerald-600">✓</span>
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
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/companies/$company" params={{ company: c.id }}>
                    View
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
    </div>
  );
}

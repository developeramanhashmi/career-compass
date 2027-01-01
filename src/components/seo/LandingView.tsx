import { Suspense, useState } from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Clock,
  GraduationCap,
  Laptop,
  Sparkles,
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { JobCard } from "@/components/jobs/JobCard";
import { EmptyState } from "@/components/common/states";
import { SITE_URL, jobPath } from "@/lib/job-seo";
import {
  CITY_PAGES,
  COMBO_PAGES,
  MIN_COMBO_JOBS,
  ROLE_PAGES,
  findComboPage,
  findLandingPage,
  landingCounts,
  landingPath,
  titleCase,
  type LandingKind,
  type LandingPage,
} from "@/lib/landing-pages";
import { cn } from "@/lib/utils";
import { listVisibleJobs } from "@/services/jobService";
import type { Job } from "@/types";
import { CollegeWidgetPromo } from "@/components/colleges/CollegeWidgetPromo";

const JobDetailsModal = lazyWithRetry(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

const SHOW = 30;

const KEEP_CAPS = /^(Python|Java|React|DevOps|UI\/UX|HR)\b/;
/** "Jobs for freshers" → "jobs for freshers" for use inside a sentence; keeps "Python jobs". */
export const inSentence = (heading: string) =>
  KEEP_CAPS.test(heading) ? heading : heading.charAt(0).toLowerCase() + heading.slice(1);

export interface LandingData {
  kind: LandingKind;
  slug: string;
  total: number;
  companies: number;
  jobs: Job[];
  counts: Record<string, number>;
  /** Companies with the most open jobs on this page, biggest first. */
  topCompanies: { id: string; name: string; count: number }[];
  /** Day the numbers were counted, e.g. "16 December 2026". */
  updatedOn: string;
  /** Linked city + role pages with enough jobs, e.g. "Python jobs in Pune". */
  related: { path: string; label: string; count: number }[];
  /** Groups of internal links shown at the bottom ("Data analyst jobs in other cities"). */
  linkGroups: { title: string; links: { path: string; label: string; count: number }[] }[];
  /** Facts counted from all open jobs on this page (not just the 30 shown). */
  insights: Insights;
}

export interface Insights {
  /** Freshers, interns and up to 1 year of experience. */
  entry: number;
  mid: number;
  senior: number;
  remote: number;
  hybrid: number;
  last7: number;
  topSkills: { name: string; count: number }[];
}

const isEntry = (j: Job) =>
  j.experience === "Fresher" ||
  j.experience === "0-1 years" ||
  j.experience === "Internship" ||
  j.jobType === "Internship";

function countInsights(jobs: Job[]): Insights {
  const now = Date.now();
  const skills = new Map<string, { name: string; count: number }>();
  let entry = 0,
    mid = 0,
    senior = 0,
    remote = 0,
    hybrid = 0,
    last7 = 0;
  for (const j of jobs) {
    if (isEntry(j)) entry++;
    else if (j.experience === "1-3 years" || j.experience === "3-5 years") mid++;
    else senior++;
    if (j.workMode === "Remote") remote++;
    else if (j.workMode === "Hybrid") hybrid++;
    if (now - new Date(j.postedDate).getTime() < 7 * 86_400_000) last7++;
    for (const raw of j.skills) {
      const key = raw.trim().toLowerCase();
      if (!key || key.length > 30) continue;
      const s = skills.get(key) ?? { name: raw.trim(), count: 0 };
      s.count++;
      skills.set(key, s);
    }
  }
  const topSkills = [...skills.values()]
    .filter((s) => s.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  return { entry, mid, senior, remote, hybrid, last7, topSkills };
}

/** "Bengaluru" → "Bengaluru (Bangalore)" inside headings, for people who search the old name. */
function withAka(heading: string, page: LandingPage) {
  const city = page.kind === "city" ? page : findComboPage(page.slug)?.city;
  if (!city?.aka) return heading;
  return heading.replace(city.label, `${city.label} (${city.aka})`);
}

/** Loader for /jobs/in/$city and /jobs/role/$role. Returns null when the page doesn't exist. */
export async function loadLanding(kind: LandingKind, slug: string): Promise<LandingData | null> {
  const page = findLandingPage(kind, slug);
  if (!page) return null;
  const all = await listVisibleJobs().catch(() => [] as Job[]);
  const matched = all
    .filter(page.match)
    .sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
  // City + role pages to link to from here (only ones with enough jobs).
  const combo = findComboPage(page.slug);
  const relatedPages = COMBO_PAGES.filter((p) => {
    if (p.slug === page.slug) return false;
    if (page.kind === "city") return p.city.slug === page.slug;
    if (page.kind === "role") return p.role.slug === page.slug;
    return p.city.slug === combo?.city.slug || p.role.slug === combo?.role.slug;
  });
  const withCounts = relatedPages
    .map((p) => ({
      page: p,
      path: landingPath(p),
      label: p.heading,
      count: all.filter(p.match).length,
    }))
    .filter((r) => r.count >= MIN_COMBO_JOBS)
    .sort((a, b) => b.count - a.count);
  const strip = ({ path, label, count }: { path: string; label: string; count: number }) => ({
    path,
    label,
    count,
  });
  const related = withCounts.slice(0, 16).map(strip);
  const linkGroups: LandingData["linkGroups"] = [];
  if (combo) {
    const up = [combo.city, combo.role].map((p) => ({
      path: landingPath(p),
      label: p.kind === "role" ? `${p.heading} in India` : p.heading,
      count: all.filter(p.match).length,
    }));
    linkGroups.push({ title: "See more", links: up.filter((l) => l.count > 0) });
    const otherCities = withCounts
      .filter((r) => r.page.role.slug === combo.role.slug)
      .map((r) => ({ ...strip(r), label: r.page.city.label }));
    if (otherCities.length)
      linkGroups.push({ title: `${combo.role.heading} in other cities`, links: otherCities });
    const otherRoles = withCounts
      .filter((r) => r.page.city.slug === combo.city.slug)
      .slice(0, 14)
      .map(strip);
    if (otherRoles.length)
      linkGroups.push({
        title:
          combo.city.slug === "remote" ? "More remote jobs" : `More jobs in ${combo.city.label}`,
        links: otherRoles,
      });
  } else if (related.length) {
    linkGroups.push({
      title: page.kind === "city" ? `Popular searches in ${page.label}` : `${page.heading} by city`,
      links: related,
    });
  }
  const perCompany = new Map<string, { id: string; name: string; count: number }>();
  for (const j of matched) {
    const c = perCompany.get(j.companyId) ?? { id: j.companyId, name: j.companyName, count: 0 };
    c.count += 1;
    perCompany.set(j.companyId, c);
  }
  return {
    kind,
    slug: page.slug,
    total: matched.length,
    companies: perCompany.size,
    jobs: matched.slice(0, SHOW),
    counts: landingCounts(all),
    topCompanies: [...perCompany.values()].sort((a, b) => b.count - a.count).slice(0, 8),
    related,
    linkGroups,
    insights: countInsights(matched),
    updatedOn: new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }),
  };
}

/** Short questions and answers for the page. Shown on the page and given to search engines. */
export function landingFaqs(data: LandingData, page: LandingPage): { q: string; a: string }[] {
  const what = inSentence(page.heading);
  const subject = page.kind === "role" ? `${what} in India` : what;
  const top = data.topCompanies.slice(0, 5).map((c) => c.name);
  const faqs = [
    {
      q: `How many ${subject} are open right now?`,
      a: `As of ${data.updatedOn}, JobsScope lists ${data.total.toLocaleString("en-IN")} open ${subject} from ${data.companies} companies. The list is refreshed every day from the companies' own career pages.`,
    },
  ];
  if (top.length) {
    faqs.push({
      q: `Which companies are hiring for ${subject}?`,
      a: `The companies with the most openings here right now are ${top.join(", ")}. Every company on JobsScope posts these roles on its official careers site.`,
    });
  }
  const ins = data.insights;
  if (
    page.slug !== "fresher" &&
    page.slug !== "internship" &&
    !page.slug.endsWith("/fresher") &&
    !page.slug.endsWith("/internship")
  ) {
    faqs.push({
      q: `Are there ${subject} for freshers?`,
      a:
        ins.entry > 0
          ? `Yes. ${ins.entry.toLocaleString("en-IN")} of the ${data.total.toLocaleString("en-IN")} open roles here are for freshers, interns or people with up to 1 year of experience.`
          : `Not right now. All ${data.total.toLocaleString("en-IN")} open roles here ask for some experience. See the jobs for freshers page for entry-level roles.`,
    });
  }
  if (ins.topSkills.length >= 3) {
    faqs.push({
      q: `Which skills do employers ask for most?`,
      a: `Across these openings, the skills listed most often are ${ins.topSkills
        .slice(0, 6)
        .map((s) => s.name)
        .join(", ")}.`,
    });
  }
  faqs.push(
    {
      q: `How do I apply for these jobs?`,
      a: `Open a job and press Apply. You go straight to the employer's own application page. JobsScope does not collect applications and never charges a fee.`,
    },
    {
      q: `Are these jobs posted by recruiters or agencies?`,
      a: `No. JobsScope only lists roles that companies publish on their own career pages, not posts by individuals or third-party agencies.`,
    },
  );
  return faqs;
}

export function landingHead(data: LandingData | undefined) {
  const page = data && findLandingPage(data.kind, data.slug);
  if (!data || !page) return { meta: [{ title: "Page not found — JobsScope" }] };
  const month = new Date().toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  const base = titleCase(`${page.heading}${page.kind === "role" ? " in India" : ""}`);
  const n = data.total.toLocaleString("en-IN");
  const openings = `${n} ${data.total === 1 ? "Opening" : "Openings"}`;
  const aka = withAka(base, page);
  const heads = aka === base ? [base] : [aka, base];
  // Longest version that fits in a Google result (~65 characters). The other city name
  // ("Bangalore") matters more than the month, and both matter more than the brand.
  const candidates =
    data.total > 0
      ? heads.flatMap((h) => [
          `${h}: ${openings} (${month}) | JobsScope`,
          `${h}: ${openings} (${month})`,
          `${h}: ${openings}`,
        ])
      : heads.flatMap((h) => [`${h} | JobsScope`, h]);
  const title = candidates.find((t) => t.length <= 65) ?? candidates[candidates.length - 1]!;
  const combo = findComboPage(page.slug);
  // Thin pages stay out of search results until they have enough jobs.
  const thin = data.total === 0 || (page.kind === "combo" && data.total < MIN_COMBO_JOBS);
  const entryNote =
    data.insights.entry > 0 && !/(^|\/)(fresher|internship)$/.test(page.slug)
      ? ` ${data.insights.entry.toLocaleString("en-IN")} for freshers and interns.`
      : "";
  const description =
    data.total > 0
      ? `${n} open ${inSentence(page.heading)} from ${data.companies} ${data.companies === 1 ? "company" : "companies"}, updated ${data.updatedOn}.${entryNote} Apply on official company career pages.`
      : page.intro;
  const faqs = landingFaqs(data, page);
  const url = `${SITE_URL}${landingPath(page)}`;
  return {
    meta: [
      { title },
      { name: "description", content: description.slice(0, 160) },
      { property: "og:title", content: title },
      { property: "og:description", content: description.slice(0, 200) },
      { property: "og:url", content: url },
      // An empty page shouldn't be shown in Google until jobs arrive.
      ...(thin ? [{ name: "robots", content: "noindex, follow" }] : []),
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "Jobs", item: `${SITE_URL}/jobs` },
            ...(combo
              ? [
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: combo.city.heading,
                    item: `${SITE_URL}${landingPath(combo.city)}`,
                  },
                  { "@type": "ListItem", position: 4, name: page.heading, item: url },
                ]
              : [{ "@type": "ListItem", position: 3, name: page.heading, item: url }]),
          ],
        },
      },
      ...(data.total > 0
        ? [
            {
              "script:ld+json": {
                "@context": "https://schema.org",
                "@type": "ItemList",
                name: page.heading,
                numberOfItems: data.jobs.length,
                itemListElement: data.jobs.map((job, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  url: `${SITE_URL}${jobPath(job)}`,
                  name: `${job.title} at ${job.companyName}`,
                })),
              },
            },
            {
              "script:ld+json": {
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: faqs.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              },
            },
          ]
        : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function LandingView({ data }: { data: LandingData }) {
  const page = findLandingPage(data.kind, data.slug) as LandingPage;
  const combo = findComboPage(page.slug);
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <BadgeCheck className="h-3.5 w-3.5 text-[oklch(0.82_0.12_188)]" aria-hidden="true" />
            Updated daily · Direct from companies
          </>
        }
        title={withAka(page.heading, page)}
        description={page.intro}
      >
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold text-white">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            {data.total.toLocaleString("en-IN")} open jobs
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold text-white">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            {data.companies} companies
          </span>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <Link to="/jobs" search={{}} className="hover:text-foreground">
            Jobs
          </Link>
          <span className="mx-1.5">/</span>
          {combo && (
            <>
              <a href={landingPath(combo.city)} className="hover:text-foreground">
                {combo.city.heading}
              </a>
              <span className="mx-1.5">/</span>
            </>
          )}
          <span className="text-foreground">{page.heading}</span>
        </nav>

        {data.total > 0 && (
          <p className="mb-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            <strong className="text-foreground">
              {data.total.toLocaleString("en-IN")} open {inSentence(page.heading)}
            </strong>{" "}
            from {data.companies} companies, as of {data.updatedOn}.
            {data.topCompanies.length > 0 && (
              <>
                {" "}
                Top hiring:{" "}
                {data.topCompanies.slice(0, 5).map((c, i, list) => (
                  <span key={c.id}>
                    <Link
                      to="/companies/$company"
                      params={{ company: c.id }}
                      className="font-medium text-foreground underline-offset-2 hover:text-primary hover:underline"
                    >
                      {c.name}
                    </Link>
                    {i < list.length - 1 ? ", " : "."}
                  </span>
                ))}
              </>
            )}
          </p>
        )}

        {data.total > 0 && <InsightsBlock data={data} page={page} />}

        {data.jobs.length === 0 ? (
          <EmptyState
            title="No open jobs here right now"
            description="New jobs arrive every day. Meanwhile, browse all open jobs."
            action={
              <Button asChild variant="outline">
                <Link to="/jobs" search={{}}>
                  Browse all jobs
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {data.jobs.map((job) => (
                <JobCard key={job.id} job={job} onViewDetails={setActiveJob} />
              ))}
            </div>
            {data.total > data.jobs.length && (
              <div className="mt-8 flex justify-center">
                <Button asChild size="lg" className="rounded-full">
                  <Link to="/jobs" search={page.search}>
                    See all {data.total.toLocaleString("en-IN")} jobs with filters
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}
          </>
        )}

        {data.total > 0 && (
          <section
            aria-labelledby="landing-faq"
            className="mt-12 rounded-3xl border border-border bg-card p-5 sm:p-6"
          >
            <h2 id="landing-faq" className="text-lg font-bold text-foreground">
              Common questions
            </h2>
            <dl className="mt-4 space-y-4">
              {landingFaqs(data, page).map((f) => (
                <div key={f.q}>
                  <dt className="text-sm font-semibold text-foreground">{f.q}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {data.linkGroups.map((g) => (
          <section key={g.title} className="mt-8">
            <h2 className="text-sm font-bold text-foreground">{g.title}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {g.links.map((r) => (
                <li key={r.path}>
                  <a
                    href={r.path}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    {r.label}
                    <span className="tabular-nums text-muted-foreground">{r.count}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <CollegeWidgetPromo variant="inline" className="mt-8" />

        <BrowseLinks
          counts={data.counts}
          current={landingPath(combo?.city ?? page)}
          className="mt-8"
        />
      </div>

      {activeJob && (
        <Suspense fallback={null}>
          <JobDetailsModal
            job={activeJob}
            open
            onOpenChange={(open) => !open && setActiveJob(null)}
          />
        </Suspense>
      )}
    </div>
  );
}

/** "At a glance" numbers and the skills asked for most, counted from every open job on the page. */
function InsightsBlock({ data, page }: { data: LandingData; page: LandingPage }) {
  const ins = data.insights;
  const pct = (v: number) => (data.total ? Math.round((v / data.total) * 100) : 0);
  const entryPage =
    page.slug === "fresher" ||
    page.slug === "internship" ||
    /\/(fresher|internship)$/.test(page.slug);
  const tiles = [
    { icon: Clock, v: ins.last7, label: "posted in the last 7 days" },
    entryPage
      ? { icon: Building2, v: data.companies, label: "companies hiring" }
      : { icon: GraduationCap, v: ins.entry, label: `for freshers & interns (${pct(ins.entry)}%)` },
    {
      icon: Laptop,
      v: ins.remote + ins.hybrid,
      label: `remote or hybrid (${pct(ins.remote + ins.hybrid)}%)`,
    },
    { icon: Briefcase, v: ins.mid, label: "need 1–5 years" },
  ];
  return (
    <section aria-labelledby="landing-glance" className="mb-8">
      <h2 id="landing-glance" className="sr-only">
        At a glance
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {tiles.map((t) => (
          <li key={t.label} className="border-gradient min-w-0 rounded-2xl p-3 sm:p-4">
            <t.icon className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="mt-1.5 text-xl font-extrabold tabular-nums text-foreground sm:text-2xl">
              {t.v.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] leading-snug text-muted-foreground sm:text-xs">{t.label}</p>
          </li>
        ))}
      </ul>
      {ins.topSkills.length >= 3 && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Skills asked for most in these {inSentence(page.heading)}
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {ins.topSkills.map((sk) => (
              <li
                key={sk.name}
                className="rounded-full bg-primary/[0.07] px-2.5 py-1 text-xs font-semibold text-foreground"
              >
                {sk.name} <span className="tabular-nums text-muted-foreground">{sk.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** "Jobs by city" and "Jobs by role" link blocks. Used on landing pages and /jobs. */
export function BrowseLinks({
  counts,
  current,
  className,
}: {
  counts?: Record<string, number> | undefined;
  current?: string | undefined;
  className?: string | undefined;
}) {
  const group = (title: string, pages: LandingPage[]) => {
    const visible = pages.filter((p) => !counts || (counts[landingPath(p)] ?? 0) > 0);
    if (!visible.length) return null;
    return (
      <div>
        <h2 className="text-sm font-bold text-foreground">{title}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {visible.map((p) => {
            const path = landingPath(p);
            const active = path === current;
            return (
              <li key={path}>
                <a
                  href={path}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-primary/5",
                  )}
                >
                  {p.label}
                  {counts && (
                    <span
                      className={cn(
                        "tabular-nums",
                        active ? "opacity-80" : "text-muted-foreground",
                      )}
                    >
                      {counts[path]}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };
  return (
    <section
      aria-label="Browse jobs"
      className={cn(
        "grid gap-6 rounded-3xl border border-border bg-muted/30 p-5 sm:p-6 md:grid-cols-2",
        className,
      )}
    >
      {group("Jobs by city", CITY_PAGES)}
      {group("Jobs by role", ROLE_PAGES)}
    </section>
  );
}

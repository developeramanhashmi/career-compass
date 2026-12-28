import { lazy, Suspense, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  School,
  Share2,
  Sparkles,
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { CollegeJobTile } from "@/components/colleges/CollegeJobTile";
import { CollegeShareTemplates } from "@/components/colleges/CollegeShareTemplates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SITE_URL, jobPath } from "@/lib/job-seo";
import { landingPath } from "@/lib/landing-pages";
import {
  collegeCityPage,
  collegePath,
  collegeRef,
  isEntryLevel,
  isInternship,
} from "@/lib/colleges";
import { fetchCollegePages, type CollegePage } from "@/services/liveData";
import { listVisibleJobs } from "@/services/jobService";
import type { Job } from "@/types";

const JobDetailsModal = lazy(() =>
  import("@/components/jobs/JobDetailsModal").then((m) => ({ default: m.JobDetailsModal })),
);

const SHOW = 12;
const SHOW_INDIA = 8;

interface CollegeData {
  college: CollegePage;
  cityLabel: string;
  cityPath: string | null;
  near: Job[];
  nearTotal: number;
  india: Job[];
  entryTotal: number;
  internships: number;
  companies: number;
  updatedOn: string;
}

/** Newest first, at most `per` jobs from one company so the list stays varied. */
function pick(jobs: Job[], n: number, per = 2) {
  const out: Job[] = [];
  const seen = new Map<string, number>();
  for (const j of jobs) {
    const c = seen.get(j.companyId) ?? 0;
    if (c >= per) continue;
    seen.set(j.companyId, c + 1);
    out.push(j);
    if (out.length >= n) break;
  }
  return out;
}

export const Route = createFileRoute("/colleges/$college")({
  staticData: { sitemap: false },
  loader: async ({ params }): Promise<CollegeData> => {
    const slug = params.college.toLowerCase();
    const [colleges, all] = await Promise.all([
      fetchCollegePages(),
      listVisibleJobs().catch(() => [] as Job[]),
    ]);
    const college = colleges.find((c) => c.slug === slug);
    // Not approved yet (or unknown): send students to the fresher jobs page instead.
    if (!college) throw redirect({ to: "/jobs/role/$role", params: { role: "fresher" } });

    const entry = all
      .filter(isEntryLevel)
      .sort((a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
    const cityPage = collegeCityPage(college.city);
    const cityText = college.city.toLowerCase();
    const isNear = (j: Job) =>
      cityPage ? cityPage.match(j) : j.location.toLowerCase().includes(cityText);
    const nearAll = entry.filter(isNear);
    const near = pick(nearAll, SHOW);
    const nearIds = new Set(near.map((j) => j.id));
    const india = pick(
      entry.filter((j) => !nearIds.has(j.id) && !isNear(j)),
      SHOW_INDIA,
    );
    return {
      college,
      cityLabel: cityPage?.label ?? college.city,
      cityPath: cityPage ? landingPath(cityPage) : null,
      near,
      nearTotal: nearAll.length,
      india,
      entryTotal: entry.length,
      internships: entry.filter(isInternship).length,
      companies: new Set(entry.map((j) => j.companyId)).size,
      updatedOn: new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "College page — JobsScope" }] };
    const { college: c } = loaderData;
    const url = `${SITE_URL}${collegePath(c.slug)}`;
    const long = `Jobs for ${c.name} Students: Fresher Jobs & Internships | JobsScope`;
    const title = long.length <= 70 ? long : `${c.name}: Fresher Jobs & Internships`;
    const description = `Fresher jobs and internships for ${c.name}, ${c.city} students: ${loaderData.nearTotal.toLocaleString("en-IN")} in ${loaderData.cityLabel} and ${loaderData.entryTotal.toLocaleString("en-IN")} across India, updated daily from official company career pages.`;
    const jobs = [...loaderData.near, ...loaderData.india];
    return {
      meta: [
        { title },
        { name: "description", content: description.slice(0, 160) },
        { property: "og:title", content: title },
        { property: "og:description", content: description.slice(0, 200) },
        { property: "og:url", content: url },
        {
          "script:ld+json": {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "Colleges", item: `${SITE_URL}/colleges` },
              { "@type": "ListItem", position: 3, name: c.name, item: url },
            ],
          },
        },
        {
          "script:ld+json": {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `Jobs for ${c.name} students`,
            url,
            about: {
              "@type": "CollegeOrUniversity",
              name: c.name,
              address: { "@type": "PostalAddress", addressLocality: c.city, addressCountry: "IN" },
              ...(c.website ? { url: c.website } : {}),
            },
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: jobs.length,
              itemListElement: jobs.map((j, i) => ({
                "@type": "ListItem",
                position: i + 1,
                url: `${SITE_URL}${jobPath(j)}`,
                name: `${j.title} at ${j.companyName}`,
              })),
            },
          },
        },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: CollegePageView,
});

const MOBILE_SHOW = 6;

/** 4 per row on laptops. On phones only the first 6 show until "Show more" (all stay in the HTML for Google). */
function JobGrid({ jobs, onOpen }: { jobs: Job[]; onOpen: (j: Job) => void }) {
  const [all, setAll] = useState(false);
  const hidden = jobs.length - MOBILE_SHOW;
  return (
    <>
      <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
        {jobs.map((job, i) => (
          <div key={job.id} className={cn("min-w-0", !all && i >= MOBILE_SHOW && "max-sm:hidden")}>
            <CollegeJobTile job={job} onOpen={onOpen} />
          </div>
        ))}
      </div>
      {!all && hidden > 0 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-3 w-full rounded-full border border-border bg-card py-2.5 text-sm font-semibold text-foreground sm:hidden"
        >
          Show {hidden} more
        </button>
      )}
    </>
  );
}

function SectionHead({
  id,
  title,
  sub,
  href,
  count,
}: {
  id: string;
  title: string;
  sub: string;
  href?: string | undefined;
  count?: number | undefined;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
          {title}
        </h2>
        <p className="text-xs text-muted-foreground sm:text-sm">{sub}</p>
      </div>
      {href && count !== undefined && (
        <a
          href={href}
          className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/15"
        >
          See all {count.toLocaleString("en-IN")}{" "}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

function initials(name: string) {
  const words = name
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !/^(of|and|the|for|&)$/i.test(w));
  if (words.length > 1)
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  const one = words[0] ?? name;
  return (one.length <= 4 ? one : one.slice(0, 2)).toUpperCase();
}

function CollegePageView() {
  const d = Route.useLoaderData();
  const c = d.college;
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const nf = (n: number) => n.toLocaleString("en-IN");
  const link = `${SITE_URL}${collegePath(c.slug)}?ref=${collegeRef(c.slug)}`;
  const widgetLink = `${SITE_URL}/for-colleges?college=${c.slug}`;

  const stats = [
    d.nearTotal > 0 && { icon: MapPin, value: d.nearTotal, label: `in ${d.cityLabel}` },
    { icon: Briefcase, value: d.entryTotal, label: "fresher jobs" },
    { icon: GraduationCap, value: d.internships, label: "internships" },
    { icon: Building2, value: d.companies, label: "companies" },
  ].filter(Boolean) as { icon: typeof MapPin; value: number; label: string }[];

  return (
    <div>
      <PageHero
        innerClassName="pb-8 sm:pb-10"
        eyebrow={
          <>
            <School className="h-3.5 w-3.5 text-[oklch(0.82_0.12_188)]" aria-hidden="true" />
            College job board · Updated {d.updatedOn}
          </>
        }
        title={
          <span className="flex items-start gap-3 sm:gap-4">
            <span
              aria-hidden="true"
              className="mt-1 grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-white to-white/70 text-base font-black text-[oklch(0.3_0.12_268)] shadow-lg ring-1 ring-white/40 sm:h-14 sm:w-14 sm:text-base"
            >
              {initials(c.name)}
            </span>
            <span className="min-w-0">
              <span className="block bg-gradient-to-r from-white via-[oklch(0.9_0.08_200)] to-[oklch(0.85_0.1_290)] bg-clip-text text-transparent">
                {c.name}
              </span>
              <span className="mt-1 block text-base font-semibold tracking-normal text-white/70 sm:text-lg">
                Fresher jobs & internships · {c.city}
              </span>
            </span>
          </span>
        }
        description="Real openings from official company career pages, picked for students. Free, no sign-up: you apply on the company's own site."
      >
        <div
          className={cn(
            "mt-5 grid gap-2 sm:max-w-3xl sm:grid-cols-4",
            stats.length === 3 ? "grid-cols-3" : "grid-cols-2",
          )}
        >
          {stats.map((s) => (
            <div
              key={s.label}
              className="min-w-0 rounded-2xl border border-white/15 bg-white/[0.07] px-3 py-2.5 backdrop-blur"
            >
              <p className="flex items-center gap-1.5 text-xl font-extrabold tabular-nums text-white sm:text-2xl">
                <s.icon
                  className="h-4 w-4 shrink-0 text-[oklch(0.82_0.12_188)]"
                  aria-hidden="true"
                />
                {nf(s.value)}
              </p>
              <p className="truncate text-[11px] text-white/65 sm:text-xs">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            to="/tools/resume-checker"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-[oklch(0.28_0.1_268)] shadow-lg transition-transform hover:-translate-y-0.5"
          >
            <FileText className="h-4 w-4" aria-hidden="true" /> Match jobs to my resume
          </Link>
          <a
            href="#share"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/15"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" /> Share with batchmates
          </a>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 truncate text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <Link to="/colleges" className="hover:text-foreground">
            Colleges
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-foreground">{c.name}</span>
        </nav>

        <section aria-labelledby="near">
          <SectionHead
            id="near"
            title={`Near campus: ${d.cityLabel}`}
            sub="Newest fresher jobs and internships, at most two per company"
            href={d.cityPath ? `${d.cityPath}/fresher` : undefined}
            count={d.cityPath && d.nearTotal > d.near.length ? d.nearTotal : undefined}
          />
          {d.near.length ? (
            <JobGrid jobs={d.near} onOpen={setActiveJob} />
          ) : (
            <p className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
              No fresher roles in {d.cityLabel} right now. New jobs arrive every day; see the roles
              across India below.
            </p>
          )}
        </section>

        {d.india.length > 0 && (
          <section aria-labelledby="india" className="mt-9">
            <SectionHead
              id="india"
              title="Across India & remote"
              sub="Open to freshers from any city"
              href="/jobs/role/fresher"
              count={d.entryTotal}
            />
            <JobGrid jobs={d.india} onOpen={setActiveJob} />
          </section>
        )}

        <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <CollegeShareTemplates
            name={c.name}
            city={d.cityLabel}
            link={link}
            widgetLink={widgetLink}
            nearTotal={d.nearTotal}
            entryTotal={d.entryTotal}
            internships={d.internships}
          />

          <div className="grid content-start gap-3">
            <Link
              to="/campus-ambassador"
              className="border-gradient group flex items-center gap-3 rounded-2xl p-4"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <BadgeCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground">
                  Be the JobsScope ambassador here
                </span>
                <span className="block text-xs text-muted-foreground">
                  Certificate, LinkedIn recommendation and monthly rewards
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>

            <Link
              to="/tools/resume-checker"
              className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[oklch(0.42_0.16_268)] to-[oklch(0.5_0.13_200)] p-4 text-white shadow-card"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">Free ATS resume check</span>
                <span className="block text-xs text-white/80">
                  Score + jobs that match your skills. Your resume stays on your phone.
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>

            <div className="rounded-2xl border border-border bg-muted/30 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Code2 className="h-4 w-4 text-primary" aria-hidden="true" />
                For the placement cell
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Add this live jobs list to the college website for free. It updates itself every
                day.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button asChild size="sm" className="h-8 rounded-full">
                  <a href={`/for-colleges?college=${c.slug}`}>
                    Get the widget code <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
                {c.website && (
                  <a
                    href={c.website}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    College website <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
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

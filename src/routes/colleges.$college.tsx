import { lazy, Suspense, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  School,
  Sparkles,
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { JobCard } from "@/components/jobs/JobCard";
import { Button } from "@/components/ui/button";
import { SITE_URL, jobPath } from "@/lib/job-seo";
import { landingPath } from "@/lib/landing-pages";
import { collegeCityPage, collegePath, isEntryLevel, isInternship } from "@/lib/colleges";
import { fetchCollegePages, type CollegePage } from "@/services/liveData";
import { listVisibleJobs } from "@/services/jobService";
import type { Job } from "@/types";

const JobDetailsModal = lazy(() =>
  import("@/components/jobs/JobDetailsModal").then((m) => ({ default: m.JobDetailsModal })),
);

const SHOW = 12;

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
      SHOW,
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

function JobGrid({ jobs, onOpen }: { jobs: Job[]; onOpen: (j: Job) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {jobs.map((job) => (
        <JobCard key={job.id} job={job} onViewDetails={onOpen} />
      ))}
    </div>
  );
}

function CollegePageView() {
  const d = Route.useLoaderData();
  const c = d.college;
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const nf = (n: number) => n.toLocaleString("en-IN");

  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <School className="h-3.5 w-3.5 text-[oklch(0.82_0.12_188)]" aria-hidden="true" />
            College job board · Updated daily
          </>
        }
        title={
          <>
            Jobs & internships for{" "}
            <span className="bg-gradient-to-r from-[oklch(0.85_0.12_190)] to-[oklch(0.82_0.12_290)] bg-clip-text text-transparent">
              {c.name}
            </span>{" "}
            students
          </>
        }
        description={`Fresher jobs and internships from real company career pages, picked for students in ${d.cityLabel}. Free, no sign-up: you apply on the company's own site.`}
      >
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          {d.nearTotal > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold text-white">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {nf(d.nearTotal)} in {d.cityLabel}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold text-white">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            {nf(d.entryTotal)} fresher roles in India
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 font-semibold text-white">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            {nf(d.internships)} internships
          </span>
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-muted-foreground">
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

        <div className="mb-8 grid gap-3 sm:grid-cols-2">
          <Link
            to="/tools/resume-checker"
            className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[oklch(0.42_0.16_268)] to-[oklch(0.5_0.13_200)] p-4 text-white shadow-card"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-sm font-bold">
                Find jobs from your resume
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="block text-xs text-white/80">
                Free ATS score + jobs that match your skills
              </span>
            </span>
            <ArrowRight
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
          <Link
            to="/campus-ambassador"
            className="border-gradient group flex items-center gap-3 rounded-2xl p-4"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <BadgeCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-foreground">
                Be the JobsScope ambassador at {c.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                Certificate, LinkedIn recommendation and monthly rewards
              </span>
            </span>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        <section aria-labelledby="near">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h2 id="near" className="text-lg font-bold text-foreground sm:text-xl">
              Fresher jobs & internships in {d.cityLabel}
            </h2>
            {d.cityPath && d.nearTotal > d.near.length && (
              <a
                href={`${d.cityPath}/fresher`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                See all {nf(d.nearTotal)} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
          {d.near.length ? (
            <JobGrid jobs={d.near} onOpen={setActiveJob} />
          ) : (
            <p className="rounded-2xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
              No fresher roles in {d.cityLabel} right now. New jobs arrive every day; see the roles
              across India below.
            </p>
          )}
        </section>

        {d.india.length > 0 && (
          <section aria-labelledby="india" className="mt-10">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2 id="india" className="text-lg font-bold text-foreground sm:text-xl">
                More fresher jobs across India & remote
              </h2>
              <a
                href="/jobs/role/fresher"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                See all {nf(d.entryTotal)} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <JobGrid jobs={d.india} onOpen={setActiveJob} />
          </section>
        )}

        <section className="mt-10 grid gap-4 rounded-3xl border border-border bg-muted/30 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Code2 className="h-4 w-4 text-primary" aria-hidden="true" />
              For the placement cell at {c.name}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Add this live list of fresher jobs to your college website for free. It updates itself
              every day. As of {d.updatedOn}, {nf(d.companies)} companies have fresher roles open.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <Button asChild className="rounded-full">
              <a href={`/for-colleges?college=${c.slug}`}>
                Get the widget code <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
        </section>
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

import { Suspense, useEffect, useMemo, useState } from "react";
import { lazyWithRetry } from "@/lib/lazy-retry";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { BadgeCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SearchBar } from "@/components/search/SearchBar";
import { ResumeMatchPill } from "@/components/resume/ResumeMatchPromo";
import {
  FilterSidebar,
  emptyFilters,
  countActiveFilters,
  type Filters,
} from "@/components/search/FilterSidebar";
import { JobCard } from "@/components/jobs/JobCard";
import { EmptyState, JobsErrorState, JobCardSkeletonList } from "@/components/common/states";
import { Pagination } from "@/components/common/Pagination";
import { PageHero } from "@/components/layout/PageHero";
import { cn } from "@/lib/utils";
import { listJobs, listVisibleJobs } from "@/services/jobService";
import { BrowseLinks } from "@/components/seo/LandingView";
import { landingCounts } from "@/lib/landing-pages";
import { EXPERIENCE_CHOICES, findExperienceChoice, matchExperienceChoice } from "@/lib/experience";
import type { Job, JobQuery } from "@/types";
import { CollegeWidgetPromo } from "@/components/colleges/CollegeWidgetPromo";

const JobDetailsModal = lazyWithRetry(() =>
  import("@/components/jobs/JobDetailsModal").then((module) => ({
    default: module.JobDetailsModal,
  })),
);

interface JobsSearch {
  q?: string;
  loc?: string;
  /** Experience shortcut, e.g. "fresher" or "internship" (see src/lib/experience.ts) */
  exp?: string | undefined;
}

export const Route = createFileRoute("/jobs/")({
  staticData: { sitemap: true },
  // Empty values are left out so plain /jobs stays /jobs (no redirect, one clean URL for Google).
  validateSearch: (search: Record<string, unknown>): JobsSearch => {
    const q = typeof search["q"] === "string" ? (search["q"] as string) : "";
    const loc = typeof search["loc"] === "string" ? (search["loc"] as string) : "";
    const exp = findExperienceChoice(
      typeof search["exp"] === "string" ? (search["exp"] as string) : undefined,
    )?.slug;
    return { ...(q ? { q } : {}), ...(loc ? { loc } : {}), ...(exp ? { exp } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Search Jobs — JobsScope" },
      {
        name: "description",
        content:
          "Search and filter job openings by skills, experience, location, domain and work mode, posted by verified employers on JobsScope.",
      },
      { property: "og:title", content: "Search Jobs — JobsScope" },
      {
        property: "og:description",
        content: "Filter thousands of openings by skill, experience, location and work mode.",
      },
      { property: "og:url", content: "https://jobsscope.in/jobs" },
    ],
    links: [{ rel: "canonical", href: "https://jobsscope.in/jobs" }],
  }),
  component: JobsPage,
});

const PAGE_SIZE = 8;

function JobsPage() {
  const { q = "", loc = "", exp } = Route.useSearch();
  const navigate = useNavigate({ from: "/jobs/" });

  const [keyword, setKeyword] = useState(q);
  const [location, setLocation] = useState(loc);
  const [filters, setFilters] = useState<Filters>(() => ({
    ...emptyFilters,
    experience: findExperienceChoice(exp)?.levels ?? [],
  }));
  const [sort, setSort] = useState<NonNullable<JobQuery["sort"]>>("relevant");
  const [page, setPage] = useState(1);
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setKeyword(q);
    setLocation(loc);
    setPage(1);
  }, [q, loc]);

  // A link like /jobs?exp=fresher opens with that experience already picked.
  useEffect(() => {
    const choice = findExperienceChoice(exp);
    if (choice) setFilters((f) => ({ ...f, experience: choice.levels }));
  }, [exp]);

  const activeExp = matchExperienceChoice(filters.experience);
  const pickExperience = (slug: string | null) => {
    const choice = findExperienceChoice(slug ?? undefined);
    setFilters((f) => ({ ...f, experience: choice?.levels ?? [] }));
    setPage(1);
    navigate({
      search: (prev) => ({ ...prev, exp: choice?.slug }),
      replace: true,
      resetScroll: false,
    });
  };

  const query = useMemo<JobQuery>(
    () => ({ keyword: q, location: loc, ...filters, sort, page, pageSize: PAGE_SIZE }),
    [q, loc, filters, sort, page],
  );

  const jobsQuery = useQuery({
    queryKey: ["jobs", query],
    queryFn: () => listJobs(query),
    placeholderData: keepPreviousData,
  });

  const countsQuery = useQuery({
    queryKey: ["landing-counts"],
    queryFn: async () => landingCounts(await listVisibleJobs()),
    staleTime: 60_000,
  });

  const submitSearch = () => {
    setPage(1);
    navigate({ search: { q: keyword, loc: location, exp } });
  };

  const clearAll = () => {
    setFilters(emptyFilters);
    setKeyword("");
    setLocation("");
    setPage(1);
    navigate({ search: { q: "", loc: "" } });
  };

  const activeCount = countActiveFilters(filters);
  const total = jobsQuery.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const sidebar = (
    <FilterSidebar
      filters={filters}
      onChange={(next) => {
        setFilters(next);
        setPage(1);
      }}
      location={location}
      onLocationChange={setLocation}
      onApply={() => {
        setDrawerOpen(false);
        navigate({ search: { q: keyword, loc: location, exp: activeExp?.slug } });
      }}
      onClear={clearAll}
    />
  );

  const quick = ["Developer", "Data", "Design", "Marketing", "Intern", "Remote"];

  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <BadgeCheck className="h-3.5 w-3.5 text-[oklch(0.82_0.12_188)]" aria-hidden="true" />
            Verified employers only
          </>
        }
        title={
          <>
            Find a job that{" "}
            <span className="bg-gradient-to-r from-[oklch(0.85_0.12_190)] to-[oklch(0.88_0.1_80)] bg-clip-text text-transparent">
              fits you
            </span>
          </>
        }
        description="Search fresh openings by role, skill or city. Apply directly on the employer's page."
      >
        <div className="mt-5 flex max-w-4xl justify-center">
          <ResumeMatchPill />
        </div>
        <SearchBar
          className="mt-3 max-w-4xl border-white/10 shadow-2xl"
          keyword={keyword}
          location={location}
          onKeywordChange={setKeyword}
          onLocationChange={setLocation}
          onSubmit={submitSearch}
        />
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-white/60">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Popular:
          </span>
          {quick.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                const isLoc = term === "Remote";
                setPage(1);
                navigate({ search: isLoc ? { q, loc: term } : { q: term, loc } });
              }}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                q === term || loc === term
                  ? "border-white bg-white text-[oklch(0.25_0.11_270)]"
                  : "border-white/20 bg-white/[0.06] text-white/85 hover:bg-white/15",
              )}
            >
              {term}
            </button>
          ))}
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 flex max-h-[calc(100vh-8rem)] flex-col rounded-3xl border border-border bg-card p-5 shadow-card">
              <h2 className="mb-4 text-sm font-semibold text-foreground">Filters</h2>
              {sidebar}
            </div>
          </aside>

          <section aria-label="Search results" className="min-w-0">
            <div className="grid grid-cols-1 items-center gap-2.5 sm:flex sm:justify-between sm:gap-3">
              <p className="min-w-0 truncate text-sm font-medium text-foreground">
                {jobsQuery.isLoading ? (
                  "Searching…"
                ) : (
                  <>
                    <span className="text-lg font-extrabold">{total.toLocaleString()}</span>{" "}
                    <span className="text-muted-foreground">
                      jobs found{q ? ` for "${q}"` : ""}
                    </span>
                  </>
                )}
              </p>
              <div className="flex shrink-0 items-center gap-2">
                <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm" className="lg:hidden">
                      <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                      Filters
                      {activeCount > 0 && (
                        <span className="ml-1 rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                          {activeCount}
                        </span>
                      )}
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="flex w-[92vw] max-w-sm flex-col p-5">
                    <SheetTitle className="mb-4 text-left">Filters</SheetTitle>
                    {sidebar}
                  </SheetContent>
                </Sheet>

                <Select
                  value={sort}
                  onValueChange={(v) => {
                    setSort(v as NonNullable<JobQuery["sort"]>);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-[150px]" aria-label="Sort results">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevant">Most Relevant</SelectItem>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="oldest">Oldest</SelectItem>
                    <SelectItem value="closing">Closing Soon</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div
              role="group"
              aria-label="Experience"
              className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {[{ slug: null, label: "All levels" }, ...EXPERIENCE_CHOICES].map((c) => {
                const active =
                  c.slug === null ? filters.experience.length === 0 : activeExp?.slug === c.slug;
                return (
                  <button
                    key={c.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => pickExperience(c.slug)}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              {jobsQuery.isLoading && <JobCardSkeletonList count={6} />}
              {jobsQuery.isError && <JobsErrorState onRetry={() => jobsQuery.refetch()} />}
              {jobsQuery.data && jobsQuery.data.items.length === 0 && (
                <EmptyState
                  title="No jobs found"
                  description="Try changing your keywords or removing some filters."
                  action={
                    <Button variant="outline" onClick={clearAll}>
                      Clear Filters
                    </Button>
                  }
                />
              )}
              {jobsQuery.data && jobsQuery.data.items.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  {jobsQuery.data.items.map((job) => (
                    <JobCard key={job.id} job={job} onViewDetails={setActiveJob} />
                  ))}
                </div>
              )}
            </div>

            {jobsQuery.data && total > 0 && (
              <div className="mt-8">
                <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
              </div>
            )}
          </section>
        </div>

        <CollegeWidgetPromo variant="inline" className="mt-10" />

        <BrowseLinks counts={countsQuery.data} className="mt-12" />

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
    </div>
  );
}

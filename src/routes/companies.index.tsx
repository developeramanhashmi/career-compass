import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CompanyCard } from "@/components/companies/CompanyCard";
import { CompanyCardSkeleton, EmptyState, CompanyErrorState } from "@/components/common/states";
import { listCompanies } from "@/services/jobService";
import { PageHero } from "@/components/layout/PageHero";
import { BadgeCheck } from "lucide-react";

export const Route = createFileRoute("/companies/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Companies — JobsScope" },
      {
        name: "description",
        content:
          "Browse the companies tracked by JobsScope, see how many roles are open and jump to their official career pages.",
      },
      { property: "og:title", content: "Companies — JobsScope" },
      {
        property: "og:description",
        content: "Browse tracked companies and their currently open roles.",
      },
      { property: "og:url", content: "https://jobsscope.in/companies" },
    ],
    links: [{ rel: "canonical", href: "https://jobsscope.in/companies" }],
  }),
  component: CompaniesPage,
});

function CompaniesPage() {
  const [search, setSearch] = useState("");
  const companiesQuery = useQuery({
    queryKey: ["companies", search],
    queryFn: () => listCompanies(search),
  });

  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <BadgeCheck className="h-3.5 w-3.5 text-[oklch(0.82_0.12_188)]" aria-hidden="true" />
            Every company is verified
          </>
        }
        title="Companies hiring now"
        description="Explore verified employers, see how many roles they have open and browse their jobs."
      >
        <div className="relative mt-6 max-w-xl">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies by name or industry"
            aria-label="Search companies"
            className="h-12 rounded-2xl border-0 bg-white pl-11 text-base text-foreground shadow-2xl"
          />
        </div>
      </PageHero>

    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        {companiesQuery.isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <CompanyCardSkeleton key={i} />
            ))}
          </div>
        )}
        {companiesQuery.isError && <CompanyErrorState onRetry={() => companiesQuery.refetch()} />}
        {companiesQuery.data?.length === 0 && (
          <EmptyState
            title="No companies found"
            description="Try a different company name or industry keyword."
          />
        )}
        {companiesQuery.data && companiesQuery.data.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {companiesQuery.data.map((company) => (
              <CompanyCard key={company.id} company={company} />
            ))}
          </div>
        )}
      </div>
    </div>
    </div>
  );
}

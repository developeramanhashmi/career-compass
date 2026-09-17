import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CompanyCard } from "@/components/companies/CompanyCard";
import { CompanyCardSkeleton, EmptyState, CompanyErrorState } from "@/components/common/states";
import { listCompanies } from "@/services/jobService";

export const Route = createFileRoute("/companies/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Companies — JobScope" },
      {
        name: "description",
        content:
          "Browse the companies tracked by JobScope, see how many roles are open and jump to their official career pages.",
      },
      { property: "og:title", content: "Companies — JobScope" },
      {
        property: "og:description",
        content: "Browse tracked companies and their currently open roles.",
      },
    ],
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Companies on JobScope
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Every listing is traced back to the company's own career page. Demo dataset.
        </p>
      </header>

      <div className="relative mt-6 max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search companies by name or industry"
          aria-label="Search companies"
          className="pl-9"
        />
      </div>

      <div className="mt-8">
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
  );
}

import { Link } from "@tanstack/react-router";
import { MapPin, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompanyAvatar } from "@/components/jobs/badges";
import type { Company } from "@/types";

export function CompanyCard({ company }: { company: Company }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="flex items-start gap-3">
        <CompanyAvatar label={company.logo} />
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">{company.name}</h3>
          <p className="truncate text-sm text-muted-foreground">{company.industry}</p>
        </div>
      </div>

      <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
        {company.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {company.headquarters}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-success">
          <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {company.activeJobsCount} active jobs
        </span>
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/companies/$company" params={{ company: company.id }}>
            View Company
          </Link>
        </Button>
      </div>
    </article>
  );
}

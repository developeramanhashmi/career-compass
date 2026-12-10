import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BadgeCheck, Briefcase, MapPin } from "lucide-react";
import type { Company } from "@/types";

const COVERS = [
  "from-[oklch(0.5_0.18_265)] to-[oklch(0.68_0.13_195)]",
  "from-[oklch(0.55_0.18_300)] to-[oklch(0.62_0.17_260)]",
  "from-[oklch(0.6_0.13_190)] to-[oklch(0.72_0.14_150)]",
  "from-[oklch(0.62_0.16_40)] to-[oklch(0.6_0.18_350)]",
  "from-[oklch(0.45_0.12_250)] to-[oklch(0.55_0.15_220)]",
];

function coverFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVERS[h % COVERS.length];
}

export function CompanyCard({ company }: { company: Company }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover motion-reduce:transform-none">
      <div className={`relative h-20 bg-gradient-to-br ${coverFor(company.id)}`}>
        <div aria-hidden="true" className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[oklch(0.35_0.1_255)]">
          <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
        </span>
        <span
          aria-hidden="true"
          className="absolute -bottom-7 left-5 grid h-14 w-14 place-items-center rounded-2xl border-4 border-card bg-white text-sm font-extrabold text-[oklch(0.3_0.1_262)] shadow-md"
        >
          {company.logo}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-10">
        <Link
          to="/companies/$company"
          params={{ company: company.id }}
          className="after:absolute after:inset-0 after:content-['']"
        >
          <h3 className="truncate text-base font-bold text-foreground transition-colors group-hover:text-primary">
            {company.name}
          </h3>
        </Link>
        <p className="truncate text-sm text-muted-foreground">{company.industry}</p>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {company.description}
        </p>

        <div className="flex-1" />
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex min-w-0 flex-col gap-1 text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{company.headquarters}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-success">
              <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {company.activeJobsCount} open jobs
            </span>
          </div>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground transition-all group-hover:bg-primary group-hover:text-primary-foreground">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}

import { Link } from "@tanstack/react-router";
import { ArrowRight, Code2, School } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Small "for colleges" call-out shown across the site, so placement cells and
 * college website admins find out they can add free live jobs to their website.
 * Plain markup only (no data, no images) so it costs nothing in page speed.
 */
export function CollegeWidgetPromo({
  variant = "banner",
  className,
}: {
  /** banner = full card (homepage), inline = slim strip (job lists, guides) */
  variant?: "banner" | "inline";
  className?: string;
}) {
  if (variant === "inline") {
    return (
      <Link
        to="/for-colleges"
        className={cn(
          "border-gradient group flex items-center gap-3 rounded-2xl p-3.5 sm:p-4",
          className,
        )}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[oklch(0.45_0.18_268)] to-[oklch(0.55_0.13_200)] text-white">
          <School className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-foreground">
            Run a college or placement cell website?
          </span>
          <span className="block text-xs leading-relaxed text-muted-foreground">
            Add a free live jobs box for your students. Updates daily, no ads.
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 text-sm font-bold text-primary sm:inline-flex">
          Get it free
        </span>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </Link>
    );
  }

  return (
    <section
      aria-labelledby="college-widget-promo"
      className={cn(
        "relative overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.27_0.1_265)] via-[oklch(0.33_0.13_280)] to-[oklch(0.4_0.11_205)] p-5 text-white shadow-card sm:p-7",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(26rem_14rem_at_100%_0%,oklch(0.7_0.14_190/0.35),transparent)]"
      />
      <div className="relative grid items-center gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[oklch(0.85_0.09_200)]">
            <School className="h-3.5 w-3.5" aria-hidden="true" /> For colleges & placement cells
          </p>
          <h2
            id="college-widget-promo"
            className="mt-2 text-xl font-extrabold leading-tight tracking-tight sm:text-2xl"
          >
            Put live fresher jobs on your college website — free
          </h2>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-white/75">
            A small jobs box for your placement or careers page. New jobs and internships appear
            every day, closed ones disappear, and students apply on the company&apos;s own site.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2 text-[12px] font-semibold">
            {["One line of code", "WordPress, Wix, Google Sites", "No ads, no sign-up"].map((t) => (
              <li key={t} className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-stretch">
          <Link
            to="/for-colleges"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[oklch(0.28_0.1_265)] transition-transform hover:scale-[1.02]"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" /> Get the free widget
          </Link>
          <Link
            to="/colleges"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-bold text-white transition-colors hover:bg-white/15"
          >
            See college pages <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

import { ArrowUpRight, GraduationCap } from "lucide-react";
import { activePartnerLinks } from "@/config/monetization";
import { cn } from "@/lib/utils";

/**
 * "Prepare for this job": partner (affiliate) links on job pages.
 * Renders nothing until at least one partner URL is set in config/monetization.ts.
 */
export function PartnerLinks({ domain, className }: { domain?: string; className?: string }) {
  const links = activePartnerLinks(domain).slice(0, 3);
  if (!links.length) return null;
  return (
    <section
      aria-labelledby="prepare-title"
      className={cn("rounded-3xl border border-border bg-card p-4 shadow-card", className)}
    >
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-primary">
          <GraduationCap className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 id="prepare-title" className="text-sm font-bold text-foreground">
          Prepare for this job
        </h2>
      </div>
      <ul className="mt-3 space-y-2">
        {links.map((l) => (
          <li key={l.id}>
            <a
              href={l.url}
              target="_blank"
              rel="sponsored noopener noreferrer"
              className="group flex items-start gap-2 rounded-2xl border border-border/70 p-3 transition-colors hover:border-primary/30 hover:bg-accent/40"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-foreground group-hover:text-primary">
                  {l.title}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                  {l.description}
                </span>
              </span>
              <ArrowUpRight
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary"
                aria-hidden="true"
              />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] leading-snug text-muted-foreground">
        Partner links: JobsScope may earn a small commission. The price stays the same for you.
      </p>
    </section>
  );
}

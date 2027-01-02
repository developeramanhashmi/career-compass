import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";

export interface LegalSection {
  heading: string;
  paragraphs?: ReactNode[];
  bullets?: ReactNode[];
}

const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const LEGAL_LINKS = [
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms of Use" },
  { to: "/disclaimer", label: "Disclaimer" },
  { to: "/refund-policy", label: "Refund Policy" },
  { to: "/service-delivery", label: "Service Delivery" },
] as const;

/** Shared, lightweight layout for About, Contact, Privacy, Terms and Disclaimer. */
export function LegalPage({
  eyebrow,
  title,
  description,
  updated,
  intro,
  sections,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  updated?: string;
  intro?: ReactNode;
  sections: LegalSection[];
  children?: ReactNode;
}) {
  return (
    <>
      <PageHero
        eyebrow={eyebrow}
        title={title}
        description={description}
        innerClassName="max-w-3xl lg:max-w-4xl"
      >
        <nav
          aria-label="Breadcrumb"
          className="mt-3 flex flex-wrap items-center gap-1 text-xs text-white/65"
        >
          <Link to="/" className="hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <span>{title}</span>
          {updated && <span className="ml-2">· Last updated {fmtDate(updated)}</span>}
        </nav>
      </PageHero>

      <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 lg:max-w-4xl lg:px-8">
        {intro && (
          <p className="text-[15px] leading-relaxed text-foreground/85 sm:text-base">{intro}</p>
        )}
        {children}
        {sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{s.heading}</h2>
            {s.paragraphs?.map((p, i) => (
              <p
                key={i}
                className="mt-3 text-[15px] leading-relaxed text-foreground/85 sm:text-base"
              >
                {p}
              </p>
            ))}
            {s.bullets && (
              <ul className="mt-3 grid list-disc gap-2 pl-5 text-[15px] leading-relaxed text-foreground/85 sm:text-base">
                {s.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <nav
          aria-label="Site information"
          className="mt-12 flex flex-wrap gap-2 border-t border-border pt-6"
        >
          {LEGAL_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              activeProps={{ className: "border-primary/40 text-primary" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </article>
    </>
  );
}

export const legalHead = (path: string, title: string, description: string) => ({
  meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: `https://jobsscope.in${path}` },
  ],
  links: [{ rel: "canonical", href: `https://jobsscope.in${path}` }],
});

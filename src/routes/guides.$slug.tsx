import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import type { Guide } from "@/data/guides";
import { SITE_URL } from "@/lib/job-seo";
import { CollegeWidgetPromo } from "@/components/colleges/CollegeWidgetPromo";

export const Route = createFileRoute("/guides/$slug")({
  // Listed in sitemap.xml by src/routes/sitemap[.]xml.ts
  staticData: { sitemap: false },
  // Guide text loads only on guide pages, not with every page of the site.
  loader: async ({ params }) => {
    const { findGuide, GUIDES } = await import("@/data/guides");
    const guide: Guide | undefined = findGuide(params.slug);
    if (!guide) throw notFound();
    const others = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);
    return { guide, others };
  },
  head: ({ loaderData }) => {
    const guide = loaderData?.guide;
    if (!guide) return { meta: [{ title: "Guide not found — JobsScope" }] };
    const url = `${SITE_URL}/guides/${guide.slug}`;
    const title = `${guide.title} — JobsScope`;
    return {
      meta: [
        { title },
        { name: "description", content: guide.description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: guide.description },
        { property: "og:url", content: url },
        {
          "script:ld+json": {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: guide.title,
            description: guide.description,
            url,
            mainEntityOfPage: url,
            datePublished: guide.updated,
            dateModified: guide.updated,
            inLanguage: "en-IN",
            author: { "@type": "Organization", name: "JobsScope", url: SITE_URL },
            publisher: { "@type": "Organization", name: "JobsScope", url: SITE_URL },
          },
        },
        {
          "script:ld+json": {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: guide.faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        },
        {
          "script:ld+json": {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
              {
                "@type": "ListItem",
                position: 2,
                name: "Career guides",
                item: `${SITE_URL}/guides`,
              },
              { "@type": "ListItem", position: 3, name: guide.title, item: url },
            ],
          },
        },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: GuidePage,
});

const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function GuidePage() {
  const { guide, others } = Route.useLoaderData();

  return (
    <>
      <PageHero
        eyebrow={guide.category}
        title={guide.title}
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
          <Link to="/guides" className="hover:text-white">
            Career guides
          </Link>
        </nav>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/70 sm:text-sm">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {guide.readMinutes} min read
          </span>
          <span>Updated {fmtDate(guide.updated)}</span>
        </p>
      </PageHero>

      <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 lg:max-w-4xl lg:px-8">
        <p className="text-[15px] leading-relaxed text-foreground/85 sm:text-base">{guide.intro}</p>

        <aside className="mt-6 rounded-2xl border border-primary/15 bg-primary/[0.04] p-4 sm:p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-primary">Key points</h2>
          <ul className="mt-3 grid gap-2">
            {guide.keyPoints.map((k) => (
              <li key={k} className="flex gap-2 text-sm leading-relaxed sm:text-[15px]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{k}</span>
              </li>
            ))}
          </ul>
        </aside>

        {guide.sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{s.heading}</h2>
            {s.paragraphs?.map((p) => (
              <p
                key={p}
                className="mt-3 text-[15px] leading-relaxed text-foreground/85 sm:text-base"
              >
                {p}
              </p>
            ))}
            {s.steps && (
              <ol className="mt-3 grid gap-2.5">
                {s.steps.map((step, i) => (
                  <li
                    key={step}
                    className="flex gap-3 text-[15px] leading-relaxed text-foreground/85 sm:text-base"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <span className="min-w-0 break-words">{step}</span>
                  </li>
                ))}
              </ol>
            )}
            {s.bullets && (
              <ul className="mt-3 grid gap-2">
                {s.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex gap-3 text-[15px] leading-relaxed text-foreground/85 sm:text-base"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                    />
                    <span className="min-w-0 break-words">{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="mt-10">
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            Frequently asked questions
          </h2>
          <div className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {guide.faqs.map((f) => (
              <details key={f.q} className="group px-4 py-3 sm:px-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h2 className="text-base font-bold">Find jobs on JobsScope</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {guide.related.map((r) => (
              <Link
                key={r.to}
                to={r.to as "/jobs"}
                className="inline-flex items-center gap-1 rounded-full border border-border px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-primary/40 hover:text-primary"
              >
                {r.label}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <CollegeWidgetPromo variant="inline" className="mt-10" />

        <section className="mt-10">
          <h2 className="text-base font-bold">More guides</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {others.map((g) => (
              <li key={g.slug}>
                <Link
                  to="/guides/$slug"
                  params={{ slug: g.slug }}
                  className="block h-full rounded-xl border border-border bg-card p-3 text-sm font-semibold leading-snug transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            to="/guides"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All guides
          </Link>
        </section>
      </article>
    </>
  );
}

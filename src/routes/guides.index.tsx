import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Clock, FileSearch } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { SITE_URL } from "@/lib/job-seo";

const TITLE = "Career guides for freshers and students — JobsScope";
const DESCRIPTION =
  "Free, practical guides for students and freshers in India: resumes, ATS, internships, off-campus placement, applying on company career pages and avoiding job scams.";

export const Route = createFileRoute("/guides/")({
  staticData: { sitemap: true },
  // Guide text loads only on guide pages, not with every page of the site.
  loader: async () => {
    const { GUIDES } = await import("@/data/guides");
    return { guides: GUIDES };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}/guides` },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "JobsScope career guides",
          url: `${SITE_URL}/guides`,
          description: DESCRIPTION,
          hasPart: (loaderData?.guides ?? []).map((g) => ({
            "@type": "Article",
            headline: g.title,
            url: `${SITE_URL}/guides/${g.slug}`,
          })),
        },
      },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "Career guides", item: `${SITE_URL}/guides` },
          ],
        },
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/guides` }],
  }),
  component: GuidesIndex,
});

function GuidesIndex() {
  const { guides: GUIDES } = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow={
          <>
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Career guides
          </>
        }
        title="Guides for your first job"
        description="Short, practical advice for students and freshers in India. Free to read, no sign-up."
      />
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <Link
          to="/tools/resume-checker"
          className="group mb-5 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[oklch(0.45_0.2_268)] to-[oklch(0.5_0.14_210)] p-4 text-white shadow-card transition-transform active:scale-[0.99] sm:p-5"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
            <FileSearch className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold sm:text-base">Free ATS resume checker</span>
            <span className="block text-xs text-white/80 sm:text-sm">
              See your score and missing keywords in seconds. No sign-up.
            </span>
          </span>
          <ArrowRight
            className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {GUIDES.map((g) => (
            <li key={g.slug}>
              <Link
                to="/guides/$slug"
                params={{ slug: g.slug }}
                className="group border-gradient relative flex h-full flex-col overflow-hidden rounded-2xl p-4 shadow-[0_1px_2px_oklch(0.2_0.02_260/0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover active:scale-[0.99] sm:p-5"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[oklch(0.55_0.2_268)] via-[oklch(0.6_0.16_230)] to-[oklch(0.72_0.14_190)] transition-transform duration-300 group-hover:scale-x-100"
                />
                <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-primary">
                  {g.category}
                  <span className="inline-flex items-center gap-1 font-medium normal-case tracking-normal text-muted-foreground">
                    <Clock className="h-3 w-3" aria-hidden="true" /> {g.readMinutes} min read
                  </span>
                </span>
                <h2 className="mt-2 text-base font-bold leading-snug text-foreground sm:text-[17px]">
                  {g.title}
                </h2>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {g.summary}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  Read guide
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

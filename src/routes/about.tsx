import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "About JobsScope — simpler job discovery" },
      {
        name: "description",
        content:
          "JobsScope brings openings from many company career pages into one searchable interface, so job seekers stop checking hundreds of sites.",
      },
      { property: "og:title", content: "About JobsScope" },
      {
        property: "og:description",
        content: "Our mission, what we do, and how job data is collected.",
      },
      { property: "og:url", content: "https://jobsscope.in/about" },
    ],
    links: [{ rel: "canonical", href: "https://jobsscope.in/about" }],
  }),
  component: AboutPage,
});

const SECTIONS = [
  {
    title: "Our Mission",
    body: "Finding a good job should not require checking hundreds of company career pages every day. JobsScope exists to remove that repetitive work so people can spend their energy on preparing and applying instead of searching.",
  },
  {
    title: "What We Do",
    body: "We bring job openings from many companies into one searchable interface. Roles are organised by skill, experience level, domain, location and work mode, so a fresher looking for a Python internship and a senior engineer looking for a remote platform role can both get to the right list quickly.",
  },
  {
    title: "How Data Is Collected",
    body: "Job information is gathered from the official career pages of the companies on the platform, then structured into a consistent format. Listings are re-checked on a regular schedule; roles that are closed or removed stop appearing in search results. Where a company does not publish a salary, deadline or work mode, we show that the information is not specified rather than filling the gap with a guess.",
  },
  {
    title: "Why Official Career Pages Matter",
    body: "The employer's own site holds the most accurate and current version of a role, and applications submitted there reach the hiring team directly. JobsScope always sends you to that page instead of collecting applications itself, which also means no fees, no re-posting and no stale duplicates.",
  },
];

function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          About JobsScope
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          A job discovery platform built around one idea: many companies, one search.
        </p>
      </header>

      <div className="mt-12 space-y-10">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>

      <section className="mt-12 rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold text-foreground">Contact</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Questions, corrections to a listing, or a company that should be tracked? Reach the
          team at hello@jobscope.example — a placeholder address for this demo build.
        </p>
      </section>

      <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
        Disclaimer: JobsScope is not an employer or a recruitment agency. Job information is
        aggregated from company career pages. Please verify details on the employer's official
        website before applying. All jobs and companies shown in this build are sample data.
      </p>

      <div className="mt-10">
        <Button asChild>
          <Link to="/jobs" search={{}}>
            Explore Jobs
          </Link>
        </Button>
      </div>
    </div>
  );
}

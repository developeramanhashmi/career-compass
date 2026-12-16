import { createFileRoute, Link } from "@tanstack/react-router";
import { Radar, Layers, RefreshCw, Search, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/how-it-works")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "How JobsScope Works — from career page to your search" },
      {
        name: "description",
        content:
          "How JobsScope discovers openings on company career pages, structures them, keeps them fresh and sends you to the official application.",
      },
      { property: "og:title", content: "How JobsScope Works" },
      {
        property: "og:description",
        content: "Discover, organise, refresh, search, apply — the five steps behind JobsScope.",
      },
      { property: "og:url", content: "https://jobsscope.in/how-it-works" },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      },
    ],
    links: [{ rel: "canonical", href: "https://jobsscope.in/how-it-works" }],
  }),
  component: HowItWorksPage,
});

const FAQS = [
  {
    q: "Do I need an account to search?",
    a: "No. Searching, filtering and viewing job details are open to everyone. Create a free account if you want to save jobs and see them on any device.",
  },
  {
    q: "Where do the listings come from?",
    a: "From the official career pages of companies tracked by the platform. Each listing links back to its source.",
  },
  {
    q: "Why is some information missing?",
    a: "Companies publish different levels of detail. When salary, deadline or work mode is not stated, we say so instead of guessing.",
  },
  {
    q: "Does JobsScope handle my application?",
    a: "No. You always apply on the employer's own website. JobsScope is a discovery service, not an employer or an agency.",
  },
  {
    q: "Is JobsScope free?",
    a: "Yes. Searching, saving and applying are free for job seekers. You apply on the company's own website, and JobsScope never charges you a fee.",
  },
  {
    q: "How often are jobs updated?",
    a: "Company career pages are checked automatically every day. Jobs that are taken down are removed, and jobs without a closing date are hidden 30 days after they first appear.",
  },
];

const STEPS = [
  {
    icon: Radar,
    title: "We Discover",
    body: "Our system checks the official career pages of the companies on the platform and identifies newly published openings.",
  },
  {
    icon: Layers,
    title: "We Organize",
    body: "Important job information — role, skills, experience, location, work mode, deadline — is structured and categorised into a consistent format.",
  },
  {
    icon: RefreshCw,
    title: "We Keep It Fresh",
    body: "Listings are re-checked regularly. Roles that close or disappear from the career page stop appearing in search results.",
  },
  {
    icon: Search,
    title: "You Discover",
    body: "Search and filter jobs according to your skills, experience level, domain, location and preferred work mode.",
  },
  {
    icon: ExternalLink,
    title: "You Apply",
    body: "Applications happen directly on the company's official website. JobsScope never sits between you and the employer.",
  },
];

function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          How JobsScope Works
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          A discovery layer over official company career pages. Here is what happens between a
          company publishing a role and you applying for it.
        </p>
      </header>

      <ol className="relative mt-12 space-y-8 border-l border-border pl-8">
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative">
            <span className="absolute -left-[3.05rem] grid h-10 w-10 place-items-center rounded-xl border border-border bg-card text-primary shadow-card">
              <step.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step {i + 1}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-foreground">{step.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>

      <section className="mt-14 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-foreground">Common questions</h2>
        <dl className="mt-5 space-y-5">
          {FAQS.map((item) => (
            <div key={item.q}>
              <dt className="text-sm font-semibold text-foreground">{item.q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/jobs" search={{}}>
            Start searching
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/companies">Browse companies</Link>
        </Button>
      </div>
    </div>
  );
}

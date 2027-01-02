import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { CONTACT } from "@/config/contact";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "About JobsScope — simpler job discovery" },
      {
        name: "description",
        content:
          "JobsScope brings jobs from the official career pages of companies hiring in India into one free search. Learn how listings are collected and kept fresh.",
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
    title: "Our mission",
    body: "Finding a good job should not mean checking hundreds of company career pages every day. JobsScope does that repetitive work so students, freshers and experienced professionals in India can spend their time preparing and applying instead of searching.",
  },
  {
    title: "What we do",
    body: "We bring openings from the official career pages of companies hiring in India into one search. Jobs are organised by role, city, experience and work mode, with pages for freshers, internships, remote work and major cities. We also publish free career guides and browser-based resume tools that never upload your resume.",
  },
  {
    title: "How jobs are collected",
    body: "Our system reads the public job boards that companies use for their own careers pages, several times a day. Each listing keeps a link to the original posting. Roles the employer removes are closed, roles without a deadline are removed after about 30 days, and apply links are checked regularly so broken ones are hidden. Where a company does not publish a salary or deadline, we say so instead of guessing.",
  },
  {
    title: "Why we send you to the employer",
    body: "The employer's own page has the most accurate version of a role, and applications there reach the hiring team directly. JobsScope never collects applications, never charges job seekers and never asks for money for a job.",
  },
  {
    title: "Who we are",
    body: "JobsScope is an India-based job search website built for job seekers, and a product of DevgronixTech, Hyderabad. We work with college students through our Campus Ambassador programme and with colleges through a free jobs widget and college pages.",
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
          Jobs from companies&apos; official career pages, in one free search.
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
          Questions, corrections to a listing, or a company we should track? Email{" "}
          <a className="font-semibold text-primary" href={`mailto:${CONTACT.email}`}>
            {CONTACT.email}
          </a>{" "}
          or visit our{" "}
          <Link to="/contact" className="font-semibold text-primary">
            contact page
          </Link>
          .
        </p>
      </section>

      <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
        JobsScope is not an employer or a recruitment agency. Please confirm details on the
        employer&apos;s official website before applying. Read our{" "}
        <Link to="/disclaimer" className="underline">
          disclaimer
        </Link>
        ,{" "}
        <Link to="/privacy" className="underline">
          privacy policy
        </Link>{" "}
        and{" "}
        <Link to="/terms" className="underline">
          terms of use
        </Link>
        .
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

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Code2, GraduationCap, School, Zap } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { CollegePageRequest } from "@/components/colleges/CollegePageRequest";
import { SITE_URL } from "@/lib/job-seo";

const PATH = "/for-colleges";
const TITLE = "Free fresher jobs widget for college websites — JobsScope";
const DESCRIPTION =
  "Add a free, auto-updating list of fresher jobs and internships to your college or placement cell website. One line of code, no sign-up, no ads. Every job links to the company's official careers page.";

export const Route = createFileRoute("/for-colleges")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Free jobs widget for college websites — JobsScope" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}${PATH}` },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "For colleges", item: `${SITE_URL}${PATH}` },
          ],
        },
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}${PATH}` }],
  }),
  component: ForCollegesPage,
});

function ForCollegesPage() {
  return (
    <>
      <PageHero
        eyebrow={
          <>
            <School className="h-3.5 w-3.5" aria-hidden="true" /> For colleges & placement cells
          </>
        }
        title="Free jobs widget for your college website"
        description="Show your students fresh fresher jobs and internships from real company career pages. Request it free; it updates every day without any work from you."
      />

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <ul className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Zap, t: "Updates itself", d: "New jobs appear daily. Closed jobs disappear." },
            {
              icon: Code2,
              t: "One line of code",
              d: "Works on WordPress, Google Sites, Wix or plain HTML.",
            },
            {
              icon: GraduationCap,
              t: "Free for students",
              d: "No ads, no sign-up. Students apply on company sites.",
            },
          ].map(({ icon: Icon, t, d }) => (
            <li key={t} className="border-gradient flex items-start gap-3 rounded-2xl p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-foreground">{t}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ul>

        <CollegePageRequest className="mt-6" />

        <ol className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["1", "Send the request", "Takes a minute: college name, city and your contact."],
            ["2", "We set it up", "Your college page goes live, usually within a day."],
            ["3", "Get the widget code", "We send one line of code on email or WhatsApp."],
          ].map(([n, t, d]) => (
            <li
              key={n}
              className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-black text-primary-foreground">
                {n}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-foreground">{t}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link
            to="/campus-ambassador"
            className="group flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[oklch(0.45_0.2_268)] to-[oklch(0.5_0.14_210)] p-4 text-white shadow-card sm:p-5"
          >
            <span>
              <span className="block text-sm font-bold">Are you a student?</span>
              <span className="block text-xs text-white/80">
                Become a JobsScope campus ambassador
              </span>
            </span>
            <ArrowRight
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
          <Link
            to="/tools/resume-checker"
            className="border-gradient group flex items-center justify-between gap-3 rounded-2xl p-4 sm:p-5"
          >
            <span>
              <span className="block text-sm font-bold text-foreground">
                Free ATS resume checker
              </span>
              <span className="block text-xs text-muted-foreground">
                Share it with your final-year students
              </span>
            </span>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>
    </>
  );
}

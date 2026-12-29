import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Code2,
  Gauge,
  GraduationCap,
  Laptop,
  School,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { CollegePageRequest } from "@/components/colleges/CollegePageRequest";
import { SITE_URL } from "@/lib/job-seo";

const PATH = "/for-colleges";
const TITLE = "Free jobs widget for college & placement cell websites — JobsScope";
const DESCRIPTION =
  "Add free, auto-updating fresher jobs and internships to your college, TPO or placement cell website. One line of code for WordPress, Wix, Google Sites or HTML. No ads, no sign-up.";

const FAQS: { q: string; a: string }[] = [
  {
    q: "Is the JobsScope jobs widget really free?",
    a: "Yes. The widget and your college page are free for colleges and students. There are no ads inside the widget and students never pay to apply.",
  },
  {
    q: "How do we add it to our college website?",
    a: "Send the request form on this page. After we set up your college page, we send you one line of code. Paste it into any page of your website, for example the Placements or Careers page.",
  },
  {
    q: "Which website builders does it work with?",
    a: "Any site that allows an embed or HTML block: WordPress, Google Sites, Wix, Squarespace, Joomla, Drupal, Blogger and plain HTML pages.",
  },
  {
    q: "Which jobs does it show?",
    a: "Fresher jobs and internships in India from company career pages and job boards that companies run themselves. Each job links to the company's own page, and closed or expired jobs are removed automatically.",
  },
  {
    q: "Will it slow down our website?",
    a: "No. The widget is a small HTML page with no JavaScript, loaded lazily, so it only loads when a visitor scrolls to it.",
  },
  {
    q: "Do we have to update anything later?",
    a: "No. New jobs appear every day on their own. You add the code once.",
  },
];

export const Route = createFileRoute("/for-colleges")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      {
        name: "keywords",
        content:
          "jobs widget for college website, placement cell website jobs, TPO jobs board, campus placement portal, fresher jobs embed, internship widget",
      },
      { property: "og:title", content: "Free jobs widget for college websites — JobsScope" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}${PATH}` },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "For colleges",
                  item: `${SITE_URL}${PATH}`,
                },
              ],
            },
            {
              "@type": "Service",
              name: "JobsScope jobs widget for colleges",
              serviceType: "Free jobs widget for college and placement cell websites",
              provider: { "@type": "Organization", name: "JobsScope", url: SITE_URL },
              areaServed: { "@type": "Country", name: "India" },
              audience: { "@type": "EducationalAudience", educationalRole: "placement officer" },
              offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
              url: `${SITE_URL}${PATH}`,
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQS.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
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
        title="Free live jobs for your college website"
        description="Give your students a jobs section that updates itself: fresher jobs and internships from real company career pages, added to your website with one line of code."
      >
        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href="#college-page"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[oklch(0.28_0.1_265)] transition-transform hover:scale-[1.02]"
          >
            Request free widget <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="#preview"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-bold text-white transition-colors hover:bg-white/15"
          >
            See live preview
          </a>
        </div>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Zap, t: "Updates itself", d: "New jobs every day. Closed jobs disappear." },
            {
              icon: Code2,
              t: "One line of code",
              d: "WordPress, Google Sites, Wix or plain HTML.",
            },
            { icon: Gauge, t: "Light & fast", d: "No JavaScript, loads only when seen." },
            {
              icon: ShieldCheck,
              t: "Safe for students",
              d: "No ads, no fees. Apply on the company's own site.",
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

        {/* live preview */}
        <div id="preview" className="mt-10 grid scroll-mt-24 items-center gap-6 lg:grid-cols-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              Live preview
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              This is what your students see
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              The box on the right is the real widget with today&apos;s jobs. On your website it
              sits inside your own Placements or Careers page, with a link to your college&apos;s
              page on JobsScope for more jobs.
            </p>
            <ul className="mt-4 space-y-2">
              {[
                { icon: GraduationCap, t: "Fresher jobs, internships, remote or all jobs" },
                { icon: Laptop, t: "Light or dark style to match your website" },
                { icon: BadgeCheck, t: "Your own college page with jobs in your city" },
              ].map(({ icon: Icon, t }) => (
                <li key={t} className="flex items-center gap-2.5 text-sm text-foreground">
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="mx-auto w-full max-w-[480px] rounded-3xl border border-border bg-muted/40 p-2 shadow-card sm:p-3">
            <div className="mb-2 flex items-center gap-1.5 px-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-300" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" aria-hidden="true" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" aria-hidden="true" />
              <span className="ml-2 truncate text-[11px] text-muted-foreground">
                yourcollege.ac.in/placements
              </span>
            </div>
            <iframe
              src="/embed/jobs?type=fresher&count=5&ref=preview"
              title="Fresher jobs widget preview"
              width="100%"
              height={390}
              loading="lazy"
              className="block w-full rounded-2xl border-0 bg-white"
            />
          </div>
        </div>

        {/* who it's for */}
        <div className="mt-10">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground">Who uses it</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Building2,
                t: "Training & placement cells",
                d: "A jobs section that never goes stale.",
              },
              { icon: Laptop, t: "College website admins", d: "Add once, nothing to maintain." },
              {
                icon: Users,
                t: "Student clubs & alumni groups",
                d: "Share fresh roles with members.",
              },
              {
                icon: School,
                t: "Coaching & skill institutes",
                d: "Show learners where to apply next.",
              },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t} className="rounded-2xl border border-border bg-card p-4">
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                <span className="mt-2 block text-sm font-bold text-foreground">{t}</span>
                <span className="block text-xs leading-relaxed text-muted-foreground">{d}</span>
              </li>
            ))}
          </ul>
        </div>

        <ol className="mt-10 grid gap-3 sm:grid-cols-3">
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

        <CollegePageRequest className="mt-6 scroll-mt-24" />

        {/* FAQ */}
        <section
          aria-labelledby="college-faq"
          className="mt-10 rounded-3xl border border-border bg-card p-5 sm:p-6"
        >
          <h2 id="college-faq" className="text-lg font-bold text-foreground">
            Questions from colleges
          </h2>
          <dl className="mt-4 grid gap-4 md:grid-cols-2">
            {FAQS.map((f) => (
              <div key={f.q}>
                <dt className="text-sm font-semibold text-foreground">{f.q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
          <Link
            to="/guides/$slug"
            params={{ slug: "college-website-jobs-section" }}
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            Step-by-step guide for website admins
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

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

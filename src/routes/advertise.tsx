import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Mail,
  Megaphone,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { BUSINESS, CONTACT } from "@/config/contact";
import { ADVERTISE_WHATSAPP, FEATURED_PLANS, SPONSORED_POST } from "@/config/monetization";
import { cn } from "@/lib/utils";

const PAGE_URL = "https://jobsscope.in/advertise";
const TITLE = "Feature your job on JobsScope — reach job seekers in India";
const DESCRIPTION =
  "Pin your job at the top of JobsScope search, get a Featured label and channel posts. Plans from ₹99. Job seekers always apply free on your own careers page.";

const FAQ = [
  {
    q: "Who can feature a job?",
    a: "Companies and startups hiring for their own team. The apply link must go to your official careers page or ATS. We don't feature agency, recruiter or individual posts.",
  },
  {
    q: "How fast does it go live?",
    a: "Usually the same day. Send us the job link, we check it, you pay, and the job is pinned at the top with a Featured label.",
  },
  {
    q: "Do candidates pay anything?",
    a: "Never. JobsScope is free for job seekers, and we remove any job that asks candidates for money.",
  },
  {
    q: "What happens when the plan ends?",
    a: "The job simply goes back to the normal list. If the job closes earlier, tell us and we move the featured days to another job.",
  },
  {
    q: "Can I get a refund?",
    a: "Yes. If we can't publish your job, or you cancel before it goes live, you get a full refund. Refunds reach your original payment method in 5–7 working days. Full details are on our Refund & Cancellation Policy page.",
  },
];

function contactLinks(plan?: string) {
  const subject = plan ? `Feature a job: ${plan} plan` : "Advertise on JobsScope";
  const body = [
    "Hi JobsScope team,",
    "",
    plan ? `I'd like the ${plan} plan.` : "I'd like to advertise on JobsScope.",
    "Company name:",
    "Job link (official careers page):",
    "Contact number:",
  ].join("\n");
  return {
    mail: `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    whatsapp: ADVERTISE_WHATSAPP
      ? `https://wa.me/${ADVERTISE_WHATSAPP}?text=${encodeURIComponent(body)}`
      : null,
  };
}

export const Route = createFileRoute("/advertise")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: PAGE_URL },
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
  component: AdvertisePage,
});

function ContactButtons({ plan, tone = "light" }: { plan?: string; tone?: "light" | "dark" }) {
  const links = contactLinks(plan);
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      {links.whatsapp && (
        <Button
          asChild
          size="lg"
          className="rounded-full bg-[#25D366] text-white hover:bg-[#1fb857]"
        >
          <a href={links.whatsapp} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="h-4 w-4" />
            Chat on WhatsApp
          </a>
        </Button>
      )}
      <Button
        asChild
        size="lg"
        variant={tone === "dark" ? "secondary" : "default"}
        className="rounded-full"
      >
        <a href={links.mail}>
          <Mail className="h-4 w-4" aria-hidden="true" />
          Email {CONTACT.email}
        </a>
      </Button>
    </div>
  );
}

function AdvertisePage() {
  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" /> For employers
          </>
        }
        title="Put your job in front of the right candidates"
        description="Feature your opening at the top of JobsScope. Candidates still apply directly on your own careers page, free."
      >
        <div className="mt-6">
          <ContactButtons tone="dark" />
        </div>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          Featured job plans
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          One-time payment, no subscription. The price shown is the full price you pay. See our
          refund policy before you pay.
        </p>
        <div className="mx-auto mt-6 grid max-w-3xl gap-4 sm:grid-cols-2">
          {FEATURED_PLANS.map((plan) => (
            <article
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-3xl p-5 shadow-card sm:p-6",
                plan.highlight ? "border-gradient" : "border border-border bg-card",
              )}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground shadow-sm">
                  <Star className="h-3 w-3 fill-current" aria-hidden="true" /> Most picked
                </span>
              )}
              <h3 className="text-base font-bold text-foreground">{plan.name}</h3>
              <p className="mt-2">
                <span className="text-3xl font-extrabold tracking-tight text-foreground">
                  {plan.price}
                </span>
                <span className="ml-1.5 text-sm text-muted-foreground">/ {plan.period}</span>
              </p>
              <ul className="mt-4 flex-1 space-y-2.5">
                {plan.points.map((p) => (
                  <li key={p} className="flex gap-2 text-sm text-foreground/85">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                variant={plan.highlight ? "default" : "outline"}
                className="mt-5 w-full rounded-full"
              >
                <a href={contactLinks(plan.name).whatsapp ?? contactLinks(plan.name).mail}>
                  Choose {plan.name}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
            </article>
          ))}
        </div>

        <p className="mx-auto mt-4 max-w-3xl text-center text-xs text-muted-foreground">
          Payments are received by {BUSINESS.legalName}, the business behind JobsScope. Read our{" "}
          <Link to="/refund-policy" className="font-semibold text-primary hover:underline">
            Refund &amp; Cancellation Policy
          </Link>{" "}
          and{" "}
          <Link to="/service-delivery" className="font-semibold text-primary hover:underline">
            Service Delivery Policy
          </Link>
          .
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <article className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-primary">
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-foreground">Sponsored channel post</h3>
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">{SPONSORED_POST.price}</p>
            <ul className="mt-3 space-y-2">
              {SPONSORED_POST.points.map((p) => (
                <li key={p} className="flex gap-2 text-sm text-foreground/85">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
              <a
                href={CONTACT.whatsappChannel}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                See our WhatsApp channel
              </a>
              <a
                href={CONTACT.telegramChannel}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                See our Telegram channel
              </a>
            </div>
          </article>
          <article className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-foreground">Our rules</h3>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-foreground/85">
              {[
                "Only real jobs from the hiring company",
                "Apply link goes to your official careers page",
                "Featured jobs are always labelled",
                "No job may ask candidates for money",
              ].map((r) => (
                <li key={r} className="flex gap-2">
                  <BadgeCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  {r}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section className="border-t border-border/60 bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            Questions
          </h2>
          <div className="mt-5 space-y-3">
            {FAQ.map((f) => (
              <details
                key={f.q}
                className="group rounded-2xl border border-border bg-card p-4 open:shadow-card"
              >
                <summary className="cursor-pointer list-none text-sm font-semibold text-foreground marker:hidden">
                  {f.q}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-8 rounded-3xl border border-border bg-card p-5 text-center shadow-card sm:p-6">
            <p className="text-sm font-semibold text-foreground">Ready to hire faster?</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Send your job link and we'll reply with the next steps.
            </p>
            <div className="mt-4 flex justify-center">
              <ContactButtons />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Looking for a job instead?{" "}
              <Link to="/jobs" className="font-semibold text-primary hover:underline">
                Browse jobs
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

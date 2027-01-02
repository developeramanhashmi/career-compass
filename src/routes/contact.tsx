import { createFileRoute, Link, useLoaderData } from "@tanstack/react-router";
import { Building2, GraduationCap, Mail, MapPin, Megaphone, Phone, Send } from "lucide-react";
import { LegalPage, legalHead, type LegalSection } from "@/components/legal/LegalPage";
import { BUSINESS, CONTACT } from "@/config/contact";
import { TelegramIcon, WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { SOCIAL_ICONS } from "@/components/common/SocialIcons";
import { SOCIAL_KEYS, SOCIAL_LABELS } from "@/services/siteSettings";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () =>
    legalHead(
      "/contact",
      "Contact JobsScope",
      "Contact JobsScope, a product of DevgronixTech, Hyderabad, for listing corrections, payments, employer and college partnerships or privacy requests.",
    ),
  component: ContactPage,
});

const SECTIONS: LegalSection[] = [
  {
    heading: "What to include",
    bullets: [
      "For a listing correction: the job link on JobsScope and what is wrong.",
      "For a company we should add: the company name and its careers page link.",
      "For privacy requests: the email address you used on JobsScope.",
    ],
  },
  {
    heading: "Please note",
    paragraphs: [
      "We can't help with the status of an application. Applications go to the employer directly, so please contact the company's hiring team for updates.",
    ],
  },
];

const TOPICS = [
  {
    icon: Building2,
    title: "Employers",
    body: "Feature a job or fix a listing.",
    to: "/advertise",
  },
  {
    icon: GraduationCap,
    title: "Colleges",
    body: "Free jobs widget and college page.",
    to: "/for-colleges",
  },
  {
    icon: Megaphone,
    title: "Campus Ambassadors",
    body: "Join or ask about the programme.",
    to: "/campus-ambassador",
  },
] as const;

function ContactPage() {
  const socials = useLoaderData({ from: "__root__" })?.socials ?? {};
  return (
    <LegalPage
      eyebrow="Contact"
      title="Contact us"
      description="We usually reply within two working days."
      sections={SECTIONS}
    >
      <a
        href={`mailto:${CONTACT.email}`}
        className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/[0.05] p-4 transition-colors hover:bg-primary/[0.08] sm:p-5"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-wide text-primary">
            Email
          </span>
          <span className="block break-all text-base font-bold text-foreground sm:text-lg">
            {CONTACT.email}
          </span>
        </span>
        <Send className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      </a>

      <section
        aria-labelledby="business-details"
        className="mt-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <h2 id="business-details" className="text-sm font-bold text-foreground">
          Business details
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{BUSINESS.product}</p>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div className="flex gap-2.5">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Registered name</dt>
              <dd className="font-semibold text-foreground">{BUSINESS.legalName}</dd>
            </div>
          </div>
          <div className="flex gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Address</dt>
              <dd className="text-foreground">{BUSINESS.address}</dd>
            </div>
          </div>
          <div className="flex gap-2.5">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Payments &amp; billing</dt>
              <dd>
                <a
                  href={`mailto:${BUSINESS.supportEmail}`}
                  className="break-all font-semibold text-primary hover:underline"
                >
                  {BUSINESS.supportEmail}
                </a>
              </dd>
            </div>
          </div>
          <div className="flex gap-2.5">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Phone</dt>
              <dd>
                <a href={BUSINESS.phoneHref} className="font-semibold text-primary hover:underline">
                  {BUSINESS.phone}
                </a>
                <span className="block text-xs text-muted-foreground">{BUSINESS.supportHours}</span>
              </dd>
            </div>
          </div>
        </dl>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {TOPICS.map(({ icon: Icon, title, body, to }) => (
          <Link
            key={title}
            to={to}
            className="rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
          >
            <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="mt-2 block text-sm font-bold text-foreground">{title}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{body}</span>
          </Link>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={CONTACT.whatsappChannel}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium hover:border-primary/40"
        >
          <WhatsAppIcon className="h-4 w-4" /> WhatsApp channel
        </a>
        <a
          href={CONTACT.telegramChannel}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium hover:border-primary/40"
        >
          <TelegramIcon className="h-4 w-4" /> Telegram channel
        </a>
        {SOCIAL_KEYS.map((key) => {
          const href = socials[key];
          if (!href) return null;
          const Icon = SOCIAL_ICONS[key];
          return (
            <a
              key={key}
              href={href}
              target="_blank"
              rel="noopener noreferrer me"
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium hover:border-primary/40"
            >
              <Icon className="h-4 w-4" /> {SOCIAL_LABELS[key]}
            </a>
          );
        })}
      </div>
    </LegalPage>
  );
}

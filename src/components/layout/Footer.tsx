import { Link, useLoaderData } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Mail, ShieldCheck } from "lucide-react";
import { GradientGlow, HERO_GRADIENT } from "@/components/layout/PageHero";
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";
import { BUSINESS, CONTACT } from "@/config/contact";
import { TelegramIcon, WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { SOCIAL_ICONS } from "@/components/common/SocialIcons";
import { SOCIAL_KEYS, SOCIAL_LABELS } from "@/services/siteSettings";

type Column = { title: string; items: { label: string; to: string }[] };

const columns: Column[] = [
  {
    title: "Platform",
    items: [
      { label: "Jobs", to: "/jobs" },
      { label: "Companies", to: "/companies" },
      { label: "Saved Jobs", to: "/saved-jobs" },
      { label: "How It Works", to: "/how-it-works" },
    ],
  },
  {
    title: "Resources",
    items: [
      { label: "About", to: "/about" },
      { label: "FAQ", to: "/how-it-works" },
      { label: "Career Guides", to: "/guides" },
      { label: "Free Resume Checker", to: "/tools/resume-checker" },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Use", to: "/terms" },
      { label: "Disclaimer", to: "/disclaimer" },
      { label: "Refund Policy", to: "/refund-policy" },
      { label: "Service Delivery", to: "/service-delivery" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "For Employers", to: "/advertise" },
      { label: "Campus Ambassador", to: "/campus-ambassador" },
      { label: "For Colleges", to: "/for-colleges" },
      { label: "College Pages", to: "/colleges" },
      { label: "Contact", to: "/contact" },
      { label: "Profile", to: "/profile" },
    ],
  },
];

const socialLinks = [
  { label: "Email", href: `mailto:${CONTACT.email}`, icon: Mail, placeholder: false },
  {
    label: "WhatsApp Channel",
    href: CONTACT.whatsappChannel,
    icon: WhatsAppIcon,
    placeholder: true,
  },
  {
    label: "Telegram Channel",
    href: CONTACT.telegramChannel,
    icon: TelegramIcon,
    placeholder: true,
  },
] as const;

export function Footer() {
  // Instagram, Facebook, LinkedIn, X, YouTube: set in Admin → Settings. A link shows only once it's saved there.
  const socials = useLoaderData({ from: "__root__" })?.socials ?? {};
  const profileLinks = SOCIAL_KEYS.flatMap((key) => {
    const href = socials[key];
    return href ? [{ label: SOCIAL_LABELS[key], href, Icon: SOCIAL_ICONS[key] }] : [];
  });
  return (
    <footer
      className="relative mt-12 overflow-hidden sm:mt-16 text-white"
      style={{ backgroundImage: HERO_GRADIENT }}
    >
      <GradientGlow />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* CTA band */}
        <div className="flex flex-col items-start gap-5 border-b border-white/10 py-9 sm:flex-row sm:items-center sm:justify-between sm:py-12">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Your next job is one search away.
            </h2>
            <p className="mt-2 text-sm text-white/70">
              Fresh openings from company career pages, updated every day.
            </p>
          </div>
          <Link
            to="/jobs"
            search={{}}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[oklch(0.25_0.11_270)] shadow-lg transition-all hover:gap-3"
          >
            Browse jobs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:gap-10 sm:py-14 lg:grid-cols-[1.45fr_repeat(5,minmax(0,1fr))] lg:gap-8">
          <div className="col-span-2 max-w-xs lg:col-span-1">
            <JobScopeLogo tone="light" />
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              Jobs from companies&apos; official career pages, in one free search.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
                {col.title}
              </h3>
              <ul className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
                {col.items.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className="group/link inline-flex items-center gap-1 text-sm text-white/75 transition-colors hover:text-white"
                    >
                      {item.label}
                      <ArrowUpRight
                        className="h-3 w-3 translate-y-0.5 opacity-0 transition-all group-hover/link:translate-x-0.5 group-hover/link:translate-y-0 group-hover/link:opacity-70 motion-reduce:transform-none"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="col-span-2 sm:col-span-1">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
              Connect With Us
            </h3>
            <a
              href={`mailto:${CONTACT.email}`}
              className="mt-4 block break-all text-sm text-white/75 transition-colors hover:text-white"
            >
              {CONTACT.email}
            </a>
            <div className="mt-4 flex flex-wrap gap-2">
              {socialLinks.map(({ label, href, icon: Icon, placeholder }) => (
                <a
                  key={label}
                  href={href}
                  target={placeholder ? "_blank" : undefined}
                  rel={placeholder ? "noopener noreferrer" : undefined}
                  aria-label={label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[oklch(0.25_0.11_270)] motion-reduce:transform-none"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
              {profileLinks.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer me"
                  aria-label={`JobsScope on ${label}`}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[oklch(0.25_0.11_270)] motion-reduce:transform-none"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <p className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.05] p-4 text-xs leading-relaxed text-white/70 backdrop-blur">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[oklch(0.82_0.12_188)]"
            aria-hidden="true"
          />
          Jobs on JobsScope come from companies&apos; official career pages. JobsScope never charges
          job seekers, and no genuine employer will ask you to pay for a job offer.
        </p>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/10 py-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} JobsScope. All rights reserved. {BUSINESS.product}
          </p>
          <p>Made in India for job seekers everywhere.</p>
        </div>
      </div>
    </footer>
  );
}

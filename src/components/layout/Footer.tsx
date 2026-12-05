import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Facebook, Instagram, Linkedin, Mail } from "lucide-react";
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";
import { CONTACT } from "@/config/contact";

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
      { label: "Career Guide", to: "/how-it-works" },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Privacy", to: "/about" },
      { label: "Terms", to: "/about" },
      { label: "Disclaimer", to: "/about" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "Contact", to: "/about" },
      { label: "About", to: "/about" },
      { label: "Profile", to: "/profile" },
    ],
  },
];

const socialLinks = [
  { label: "Email", href: `mailto:${CONTACT.email}`, icon: Mail, placeholder: false },
  { label: "LinkedIn", href: CONTACT.socials.linkedin, icon: Linkedin, placeholder: true },
  { label: "Instagram", href: CONTACT.socials.instagram, icon: Instagram, placeholder: true },
  { label: "Facebook", href: CONTACT.socials.facebook, icon: Facebook, placeholder: true },
  {
    label: "X / Twitter",
    href: CONTACT.socials.x,
    icon: ({ className }: { className?: string }) => (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
        <path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.24l-4.89-6.39L6.48 22H3.36l7.25-8.29L2.96 2H9.36l4.42 5.85L18.9 2Zm-1.1 17.84h1.72L8.42 4.05H6.58L17.8 19.84Z" />
      </svg>
    ),
    placeholder: true,
  },
] as const;

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.45fr_repeat(5,minmax(0,1fr))] lg:gap-8">
          <div className="max-w-xs">
            <JobScopeLogo />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Jobs that match you, from verified companies that actually reply.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.items.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className="group/link inline-flex items-center gap-1 text-sm text-foreground/70 transition-colors hover:text-foreground"
                    >
                      {item.label}
                      <ArrowUpRight className="h-3 w-3 translate-y-0.5 opacity-0 transition-all group-hover/link:translate-x-0.5 group-hover/link:translate-y-0 group-hover/link:opacity-60 motion-reduce:transform-none" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Connect With Us
            </h3>
            <a
              href={`mailto:${CONTACT.email}`}
              className="mt-4 block break-all text-sm text-foreground/70 transition-colors hover:text-foreground"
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
                  aria-label={`${label}${placeholder ? " placeholder link" : ""}`}
                  title={placeholder ? `${label} placeholder — replace before launch` : `Email ${CONTACT.email}`}
                  className="grid h-10 w-10 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:text-primary hover:shadow-card motion-reduce:transform-none"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Social destinations are launch placeholders.
            </p>
          </div>
        </div>

        <p className="mt-14 rounded-xl border border-border bg-background p-4 text-xs leading-relaxed text-muted-foreground">
          Jobs on JobsScope are posted directly by verified employers. JobsScope never charges
          job seekers, and no genuine employer will ask you to pay for a job offer.
        </p>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 JobsScope. All rights reserved.</p>
          <p>A hiring platform connecting job seekers with verified employers.</p>
        </div>
      </div>
    </footer>
  );
}

import { Link } from "@tanstack/react-router";
import { Logo } from "./Navbar";

type Column = { title: string; items: { label: string; to?: string }[] };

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
      { label: "Career Guide", to: "/how-it-works" },
      { label: "About", to: "/about" },
      { label: "FAQ", to: "/how-it-works" },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Privacy Policy", to: "/about" },
      { label: "Terms", to: "/about" },
      { label: "Disclaimer", to: "/about" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "Contact", to: "/about" },
      { label: "About", to: "/about" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Job discovery across many company career pages, in one search. Applications
              always happen on the employer's official website.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-foreground">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.items.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to ?? "/"}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-12 rounded-xl border border-border bg-background p-4 text-xs leading-relaxed text-muted-foreground">
          Job information is aggregated from company career pages. Please verify details on
          the employer's official website before applying. Listings shown in this demo are
          sample data.
        </p>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 JobScope. All rights reserved.</p>
          <p>Built as a job discovery platform, not an employer.</p>
        </div>
      </div>
    </footer>
  );
}

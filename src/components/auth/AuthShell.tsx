import type { ReactNode } from "react";
import { BadgeCheck, Bookmark, Sparkles } from "lucide-react";
import { HERO_GRADIENT } from "@/components/layout/PageHero";
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";

/** Shared layout for sign in / sign up / password pages. */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-72 md:h-full"
        style={{ backgroundImage: HERO_GRADIENT }}
      />
      <div className="relative mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_minmax(0,26rem)] md:items-start md:py-16 lg:px-8">
        <div className="hidden pt-6 text-white md:block">
          <JobScopeLogo linked={false} tone="light" />
          <h2 className="mt-6 text-3xl font-bold leading-tight tracking-tight">
            Your job search,
            <br />
            saved everywhere.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-white/80">
            <li className="flex items-center gap-2.5">
              <Bookmark className="h-4 w-4 text-[oklch(0.8_0.12_188)]" aria-hidden="true" />
              Save jobs on your phone, see them on your laptop
            </li>
            <li className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[oklch(0.8_0.12_188)]" aria-hidden="true" />
              Add your skills for better matches
            </li>
            <li className="flex items-center gap-2.5">
              <BadgeCheck className="h-4 w-4 text-[oklch(0.8_0.12_188)]" aria-hidden="true" />
              Free forever. We never ask you for money.
            </li>
          </ul>
        </div>

        <div className="rounded-3xl border border-border bg-background p-6 shadow-[0_30px_60px_-30px_oklch(0.3_0.1_258/0.45)] sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

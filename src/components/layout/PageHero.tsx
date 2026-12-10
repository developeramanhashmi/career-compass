import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared gradient header band used on inner pages, matching the homepage hero. */
export const HERO_GRADIENT =
  "linear-gradient(135deg, oklch(0.2 0.08 265) 0%, oklch(0.25 0.12 275) 38%, oklch(0.3 0.11 220) 72%, oklch(0.36 0.09 192) 100%)";

export function GradientGlow() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-32 -top-32 h-[26rem] w-[26rem] rounded-full bg-[oklch(0.55_0.2_268)] opacity-50 blur-[120px]" />
      <div className="absolute -right-24 -top-10 h-[22rem] w-[22rem] rounded-full bg-[oklch(0.72_0.14_190)] opacity-40 blur-[120px]" />
      <div className="absolute -bottom-40 left-1/3 h-[20rem] w-[20rem] rounded-full bg-[oklch(0.6_0.2_320)] opacity-30 blur-[130px]" />
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  className,
  innerClassName,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <section
      className={cn("relative overflow-hidden text-white", className)}
      style={{ backgroundImage: HERO_GRADIENT }}
    >
      <GradientGlow />
      <div
        className={cn(
          "relative mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pb-12 sm:pt-14 lg:px-8",
          innerClassName,
        )}
      >
        {eyebrow && (
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11px] font-semibold text-white/85 backdrop-blur sm:text-xs">
            {eyebrow}
          </span>
        )}
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

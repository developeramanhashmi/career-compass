import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Award, GraduationCap } from "lucide-react";
import { getOwnAmbassadorCode } from "@/lib/ambassador-ref";
import { cn } from "@/lib/utils";

/**
 * Small "Become a Campus Ambassador" call-out for students.
 * Plain markup, no data and no images, so it costs nothing in page speed.
 * People who are already ambassadors see a link to their stats instead.
 */
export function AmbassadorPromo({
  variant = "card",
  className,
}: {
  /** card = compact box (job page sidebar), inline = slim strip (tools, lists) */
  variant?: "card" | "inline";
  className?: string;
}) {
  const [own, setOwn] = useState<string | null>(null);
  useEffect(() => setOwn(getOwnAmbassadorCode()), []);

  if (variant === "inline") {
    return (
      <Link
        to="/campus-ambassador"
        className={cn(
          "border-gradient group flex items-center gap-3 rounded-2xl p-3.5 sm:p-4",
          className,
        )}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white">
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-foreground">
            {own ? "Your Campus Ambassador stats" : "Become a JobsScope Campus Ambassador"}
          </span>
          <span className="block text-xs leading-relaxed text-muted-foreground">
            {own
              ? "See your visitors, level and share kit."
              : "Share real jobs with your college. Certificate, LinkedIn recommendation, free to join."}
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 text-sm font-bold text-primary sm:inline-flex">
          {own ? "Open" : "Apply free"}
        </span>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </Link>
    );
  }

  return (
    <Link
      to="/campus-ambassador"
      className={cn(
        "group relative block overflow-hidden rounded-2xl bg-gradient-to-br from-[oklch(0.3_0.1_265)] via-[oklch(0.36_0.12_285)] to-[oklch(0.45_0.12_40)] p-4 text-white shadow-card",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-amber-300/25 blur-2xl"
      />
      <span className="relative flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-200">
        <Award className="h-3.5 w-3.5" aria-hidden="true" /> For students
      </span>
      <span className="relative mt-1.5 block text-[15px] font-extrabold leading-snug">
        {own ? "Your ambassador dashboard" : "Help your college find jobs"}
      </span>
      <span className="relative mt-1 block text-xs leading-relaxed text-white/75">
        {own
          ? "Check your visitors and grab fresh share messages."
          : "Become a Campus Ambassador: certificate, LinkedIn recommendation and monthly rewards."}
      </span>
      <span className="relative mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[oklch(0.3_0.1_265)] transition-transform group-hover:scale-[1.03]">
        {own ? "Open my stats" : "Apply in 1 minute"}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </Link>
  );
}

import { Link } from "@tanstack/react-router";
import { ArrowRight, FileText, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const TO = "/tools/resume-checker";

/**
 * Small "upload resume → matching jobs" pill shown above search bars.
 * Pure link + CSS, no extra JS or data, so it costs nothing on page speed.
 */
export function ResumeMatchPill({
  tone = "dark",
  className,
}: {
  /** "dark" on gradient heroes, "light" on white pages. */
  tone?: "dark" | "light";
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <Link
      to={TO}
      className={cn(
        "group inline-flex max-w-full items-center gap-2 rounded-full p-1 pr-3 text-xs font-semibold transition-all active:scale-[0.98] sm:text-[13px]",
        dark
          ? "border border-white/15 bg-white/[0.08] text-white/90 backdrop-blur hover:border-white/30 hover:bg-white/[0.14]"
          : "border border-primary/20 bg-primary/[0.06] text-foreground hover:border-primary/40 hover:bg-primary/10",
        className,
      )}
    >
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[oklch(0.72_0.14_188)] to-[oklch(0.62_0.17_280)] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
        <Sparkles className="h-3 w-3" aria-hidden="true" /> New
      </span>
      <FileText
        className={cn("h-3.5 w-3.5 shrink-0", dark ? "text-white/70" : "text-primary")}
        aria-hidden="true"
      />
      <span className="truncate">
        <span className="sm:hidden">Find jobs from your resume</span>
        <span className="hidden sm:inline">Upload resume, see matching jobs</span>
      </span>
      <ArrowRight
        className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
        aria-hidden="true"
      />
    </Link>
  );
}

/** Highlight card for the mobile menu. */
export function ResumeMatchMenuCard({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      to={TO}
      onClick={onNavigate}
      className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-[oklch(0.97_0.02_250)] to-[oklch(0.96_0.03_190)] p-2.5 transition-all hover:border-primary/35 active:scale-[0.98] dark:from-white/[0.06] dark:to-white/[0.03]"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[oklch(0.42_0.14_258)] to-[oklch(0.55_0.12_190)] text-white shadow-md shadow-primary/25">
        <FileText className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[14px] font-bold text-foreground">Resume Match</span>
          <span className="shrink-0 rounded-full bg-gradient-to-r from-[oklch(0.72_0.14_188)] to-[oklch(0.62_0.17_280)] px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wider text-white">
            New
          </span>
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          Jobs that fit your resume
        </span>
      </span>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

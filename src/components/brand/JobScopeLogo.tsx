import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

type JobScopeLogoProps = {
  variant?: "full" | "compact";
  className?: string | undefined;
  markClassName?: string | undefined;
  linked?: boolean;
  /** Use "light" on dark backgrounds. */
  tone?: "default" | "light";
};

function ScopeMark({ className }: { className?: string | undefined }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 motion-reduce:transform-none",
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="h-[78%] w-[78%]" fill="none">
        <circle cx="14" cy="14" r="7.5" stroke="currentColor" strokeWidth="2.6" />
        <path d="M19.6 19.6 25 25" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <circle cx="14" cy="14" r="2.8" className="fill-highlight" />
      </svg>
    </span>
  );
}

export function JobScopeLogo({
  variant = "full",
  className,
  markClassName,
  linked = true,
  tone = "default",
}: JobScopeLogoProps) {
  const content = (
    <>
      <ScopeMark className={cn(tone === "light" && "bg-white text-primary", markClassName)} />
      {variant === "full" && (
        <span className={cn("text-[17px] font-bold tracking-tight transition-colors", tone === "light" ? "text-white" : "text-foreground")}>
          Jobs<span className="text-highlight">Scope</span>
        </span>
      )}
    </>
  );

  const classes = cn("group inline-flex shrink-0 items-center gap-2.5", className);

  if (!linked) {
    return <span className={classes}>{content}</span>;
  }

  return (
    <Link to="/" className={classes} aria-label="JobsScope home">
      {content}
    </Link>
  );
}

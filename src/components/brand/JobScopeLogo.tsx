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

/** The JobsScope compass mark (same art as the favicon) on a white tile, so it reads on light and dark bars. */
function ScopeMark({ className }: { className?: string | undefined }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 motion-reduce:transform-none",
        className,
      )}
    >
      <img
        src="/logo-mark.webp"
        alt=""
        width={128}
        height={128}
        decoding="async"
        draggable={false}
        className="h-[88%] w-[88%] select-none object-contain"
      />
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
      <ScopeMark className={markClassName} />
      {variant === "full" && (
        <span
          className={cn(
            "text-lg font-extrabold tracking-tight transition-colors",
            tone === "light" ? "text-white" : "text-foreground",
          )}
        >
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

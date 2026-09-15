import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

type JobScopeLogoProps = {
  variant?: "full" | "compact";
  className?: string | undefined;
  markClassName?: string | undefined;
  linked?: boolean;
};

function ScopeMark({ className }: { className?: string | undefined }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid h-8 w-8 shrink-0 place-items-center text-primary transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none",
        className,
      )}
    >
      <span className="absolute inset-0 rotate-45 rounded-[0.62rem] border-2 border-primary/20" />
      <span className="absolute inset-[4px] rounded-[0.48rem] border-2 border-primary" />
      <svg viewBox="0 0 24 24" className="relative h-4 w-4" fill="none">
        <path
          d="M7.5 16.5 16.5 7.5M16.5 7.5h-6.25M16.5 7.5v6.25"
          stroke="currentColor"
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="absolute right-[1px] top-[1px] h-1.5 w-1.5 rounded-full bg-primary ring-2 ring-background" />
    </span>
  );
}

export function JobScopeLogo({
  variant = "full",
  className,
  markClassName,
  linked = true,
}: JobScopeLogoProps) {
  const content = (
    <>
      <ScopeMark className={markClassName} />
      {variant === "full" && (
        <span className="text-[17px] font-semibold tracking-tight text-foreground">
          Job<span className="text-primary">Scope</span>
        </span>
      )}
    </>
  );

  const classes = cn("group inline-flex shrink-0 items-center gap-2.5", className);

  if (!linked) {
    return <span className={classes}>{content}</span>;
  }

  return (
    <Link to="/" className={classes} aria-label="JobScope home">
      {content}
    </Link>
  );
}
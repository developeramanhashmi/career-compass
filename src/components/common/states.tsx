import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, SearchX, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-background text-muted-foreground shadow-card">
        {icon ?? <SearchX className="h-5 w-5" aria-hidden="true" />}
      </span>
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/**
 * Reusable error state. Ready for real API failures: pass a message and a
 * retry handler, plus optional secondary navigation.
 */
export function ErrorState({
  onRetry,
  title = "Something went wrong",
  description = "We couldn't load this right now. Please try again.",
  icon,
  action,
  retryLabel = "Try Again",
}: {
  onRetry?: (() => void) | undefined;
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-destructive/25 bg-destructive/5 px-6 py-16 text-center"
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-background text-destructive shadow-card">
        {icon ?? <AlertCircle className="h-5 w-5" aria-hidden="true" />}
      </span>
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {onRetry && (
          <Button onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {retryLabel}
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}

export function JobsErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorState
      onRetry={onRetry}
      title="We couldn't load jobs right now"
      description="The job listings didn't load. Check your connection and try again."
      action={
        <Button asChild variant="outline">
          <Link to="/companies">Browse companies</Link>
        </Button>
      }
    />
  );
}

export function JobErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorState
      onRetry={onRetry}
      title="Couldn't load this job"
      description="This opportunity couldn't be opened. It may have been removed from the company's career page."
      action={
        <Button asChild variant="outline">
          <Link to="/jobs" search={{ q: "", loc: "" }}>
            Back to jobs
          </Link>
        </Button>
      }
    />
  );
}

export function CompanyErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <ErrorState
      onRetry={onRetry}
      title="Company information couldn't be loaded"
      description="We couldn't fetch this company's details. Please try again in a moment."
      action={
        <Button asChild variant="outline">
          <Link to="/companies">All companies</Link>
        </Button>
      }
    />
  );
}

export function JobCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[64, 80, 72, 56].map((w) => (
          <Skeleton key={w} className="h-6 rounded-full" style={{ width: w }} />
        ))}
      </div>
      <Skeleton className="mt-4 h-3 w-40" />
      <div className="mt-5 flex gap-2 border-t border-border pt-4">
        <Skeleton className="h-8 w-28 rounded-md" />
        <Skeleton className="h-8 w-24 rounded-md" />
      </div>
    </div>
  );
}

export function JobCardSkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <JobCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CompanyCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="mt-4 h-3 w-full" />
      <Skeleton className="mt-2 h-3 w-4/5" />
      <Skeleton className="mt-5 h-8 w-32 rounded-md" />
    </div>
  );
}

export function DetailsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}

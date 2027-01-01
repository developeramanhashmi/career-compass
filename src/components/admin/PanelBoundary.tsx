import { Component, Suspense, type ReactNode } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { isChunkLoadError, reloadForFreshCode } from "@/lib/lazy-retry";

const TabFallback = () => (
  <div className="grid place-items-center rounded-2xl border border-border bg-card py-16 text-sm text-muted-foreground">
    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
  </div>
);

type State = { error: unknown; attempt: number };

/**
 * Keeps a problem inside one admin tab: the rest of the admin panel stays usable
 * and the tab shows a small "Try again" box instead of the full-page error.
 */
export class PanelBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error };
  }

  override componentDidCatch(error: unknown) {
    console.error(error);
    if (isChunkLoadError(error)) reloadForFreshCode();
  }

  private retry = () => {
    if (isChunkLoadError(this.state.error)) {
      window.location.reload();
      return;
    }
    this.setState((s) => ({ error: null, attempt: s.attempt + 1 }));
  };

  override render() {
    if (this.state.error) {
      return (
        <div className="grid place-items-center gap-3 rounded-2xl border border-border bg-card px-4 py-12 text-center">
          <p className="text-sm font-medium text-foreground">This section didn't load.</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Usually a weak connection or a fresh update. Tap below to load it again.
          </p>
          <button
            type="button"
            onClick={this.retry}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      );
    }
    return (
      <Suspense key={this.state.attempt} fallback={<TabFallback />}>
        {this.props.children}
      </Suspense>
    );
  }
}

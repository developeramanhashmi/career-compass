import { lazy, type ComponentType } from "react";

// After every new deploy the old code files are removed, so a tab that was open
// before the deploy can fail to load the next piece of code. Slow mobile networks
// can also drop a download. These helpers retry quietly and, if the code is truly
// gone, reload the page once to pick up the latest version.

const CHUNK_ERROR =
  /dynamically imported module|importing a module script failed|failed to fetch module|loading chunk|loading css chunk|error loading dynamically imported|unable to preload css/i;

const RELOAD_KEY = "jobscope.chunk-reload";

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const e = error as { name?: string; message?: string };
  if (e.name === "ChunkLoadError") return true;
  return CHUNK_ERROR.test(String(e.message ?? error));
}

/** Reloads once per 10 seconds at most, so a real outage never loops. Returns true if it reloaded. */
export function reloadForFreshCode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const now = Date.now();
    const previous = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (now - previous < 10_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(now));
  } catch {
    // Private mode without storage: still reload once.
  }
  window.location.reload();
  return true;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function importWithRetry<T>(load: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await load();
    } catch (error) {
      lastError = error;
      if (attempt < retries) await wait(400 * (attempt + 1));
    }
  }
  if (isChunkLoadError(lastError) && reloadForFreshCode()) {
    // The page is reloading; keep the spinner instead of flashing an error.
    return new Promise<T>(() => {});
  }
  throw lastError;
}

/** Same as React.lazy, but retries and recovers from missing code after a deploy. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() => importWithRetry(load));
}

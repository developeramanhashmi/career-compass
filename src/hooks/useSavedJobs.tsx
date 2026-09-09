import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

const STORAGE_KEY = "jobscope.saved-jobs";

interface SavedJobsValue {
  savedIds: string[];
  isSaved: (id: string) => boolean;
  toggleSaved: (id: string) => boolean;
  hydrated: boolean;
}

const SavedJobsContext = createContext<SavedJobsValue | null>(null);

export function SavedJobsProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSavedIds(JSON.parse(raw) as string[]);
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      /* storage unavailable */
    }
  }, [savedIds, hydrated]);

  const toggleSaved = useCallback((id: string) => {
    let nowSaved = false;
    setSavedIds((prev) => {
      nowSaved = !prev.includes(id);
      return nowSaved ? [id, ...prev] : prev.filter((x) => x !== id);
    });
    return nowSaved;
  }, []);

  const value = useMemo<SavedJobsValue>(
    () => ({
      savedIds,
      hydrated,
      isSaved: (id) => savedIds.includes(id),
      toggleSaved,
    }),
    [savedIds, hydrated, toggleSaved],
  );

  return <SavedJobsContext.Provider value={value}>{children}</SavedJobsContext.Provider>;
}

export function useSavedJobs(): SavedJobsValue {
  const ctx = useContext(SavedJobsContext);
  if (!ctx) throw new Error("useSavedJobs must be used inside SavedJobsProvider");
  return ctx;
}

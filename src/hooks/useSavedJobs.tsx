import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { track } from "@/lib/analytics";
import { useAuth } from "@/hooks/useAuth";
import { addSavedJobs, listSavedJobIds, removeSavedJob } from "@/services/userAuth";

/**
 * Saved jobs.
 * - Signed out: kept in this browser (localStorage).
 * - Signed in: kept in the database, so they follow the person to any device.
 *   Anything saved while signed out is moved into the account on sign-in.
 */

const STORAGE_KEY = "jobscope.saved-jobs";
const NUDGE_KEY = "jobscope.saved-nudge";

interface SavedJobsValue {
  savedIds: string[];
  isSaved: (id: string) => boolean;
  toggleSaved: (id: string) => boolean;
  hydrated: boolean;
  /** true when saved jobs are synced to an account. */
  synced: boolean;
}

const SavedJobsContext = createContext<SavedJobsValue | null>(null);

const readLocal = (): string[] => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};
const writeLocal = (ids: string[]) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* storage unavailable */
  }
};

export function SavedJobsProvider({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth();
  const userId = user?.id ?? null;
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const idsRef = useRef<string[]>([]);
  idsRef.current = savedIds;

  // Load from the right place whenever the signed-in person changes.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    setHydrated(false);

    if (!userId) {
      setSavedIds(readLocal());
      setHydrated(true);
      return;
    }

    (async () => {
      try {
        const local = readLocal();
        if (local.length) {
          await addSavedJobs(userId, local);
          writeLocal([]);
        }
        const ids = await listSavedJobIds(userId);
        if (!cancelled) setSavedIds(ids);
      } catch {
        // Database not ready (e.g. accounts SQL not run yet): fall back to this browser.
        if (!cancelled) setSavedIds(readLocal());
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, userId]);

  // Guests: mirror changes into this browser.
  useEffect(() => {
    if (hydrated && !userId) writeLocal(savedIds);
  }, [savedIds, hydrated, userId]);

  const toggleSaved = useCallback(
    (id: string) => {
      const nowSaved = !idsRef.current.includes(id);
      const next = nowSaved ? [id, ...idsRef.current] : idsRef.current.filter((x) => x !== id);
      idsRef.current = next;
      setSavedIds(next);
      if (nowSaved) track("save_job", { jobId: id });

      if (userId) {
        const op = nowSaved ? addSavedJobs(userId, [id]) : removeSavedJob(userId, id);
        op.catch(() => {
          // Undo the change on screen if the database did not accept it.
          setSavedIds((prev) => (nowSaved ? prev.filter((x) => x !== id) : [id, ...prev]));
          toast.error("Could not update saved jobs. Please try again.");
        });
      } else if (nowSaved) {
        try {
          if (!window.localStorage.getItem(NUDGE_KEY)) {
            window.localStorage.setItem(NUDGE_KEY, "1");
            setTimeout(() => {
              toast("Keep your saved jobs on every device", {
                description: "Create a free account — takes 30 seconds.",
                action: {
                  label: "Sign up",
                  onClick: () => window.location.assign("/login?mode=signup"),
                },
              });
            }, 1200);
          }
        } catch {
          /* storage unavailable */
        }
      }
      return nowSaved;
    },
    [userId],
  );

  const value = useMemo<SavedJobsValue>(
    () => ({
      savedIds,
      hydrated,
      synced: Boolean(userId),
      isSaved: (id) => savedIds.includes(id),
      toggleSaved,
    }),
    [savedIds, hydrated, userId, toggleSaved],
  );

  return <SavedJobsContext.Provider value={value}>{children}</SavedJobsContext.Provider>;
}

export function useSavedJobs(): SavedJobsValue {
  const ctx = useContext(SavedJobsContext);
  if (!ctx) throw new Error("useSavedJobs must be used inside SavedJobsProvider");
  return ctx;
}

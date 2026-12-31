/**
 * Remembers which campus ambassador sent a visitor here (?ref=ca-<code>), so
 * that if this visitor later applies to become an ambassador too, the person
 * who invited them gets the credit. Stored only in this browser, for 30 days.
 */
export const AMBASSADOR_CODE_KEY = "js_ca_code"; // the visitor's own ambassador code
const REF_KEY = "js_ca_ref"; // the ambassador who sent this visitor
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

const clean = (v: string | null | undefined) =>
  (v ?? "")
    .toLowerCase()
    .replace(/^ca-/, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 16);

export function rememberAmbassadorRef() {
  if (typeof window === "undefined") return;
  try {
    const ref = new URLSearchParams(window.location.search).get("ref") ?? "";
    if (!/^ca-/i.test(ref)) return;
    const code = clean(ref);
    if (code.length < 4) return;
    localStorage.setItem(REF_KEY, JSON.stringify({ code, at: Date.now() }));
  } catch {
    /* storage blocked: nothing to remember */
  }
}

/** The ambassador who invited this browser, if within 30 days and not the visitor themself. */
export function getAmbassadorRef(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(REF_KEY);
    if (!raw) return null;
    const { code, at } = JSON.parse(raw) as { code?: string; at?: number };
    const c = clean(code);
    if (!c || !at || Date.now() - at > KEEP_MS) return null;
    if (c === getOwnAmbassadorCode()) return null;
    return c;
  } catch {
    return null;
  }
}

export function getOwnAmbassadorCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return clean(localStorage.getItem(AMBASSADOR_CODE_KEY)) || null;
  } catch {
    return null;
  }
}

const NUDGE_KEY = "js_ca_nudge_at";
const NUDGE_EVERY_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * After someone clicks "Apply" on a job, show one small, polite invite to the
 * ambassador programme. At most once a week, never to existing ambassadors.
 */
export function installAmbassadorNudge(show: () => void) {
  if (typeof window === "undefined") return () => undefined;
  let timer: number | undefined;
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.('a[data-track="apply"]');
    if (!el) return;
    if (window.location.pathname.startsWith("/campus-ambassador")) return;
    if (window.location.pathname.startsWith("/admin")) return;
    if (getOwnAmbassadorCode()) return;
    try {
      const last = Number(localStorage.getItem(NUDGE_KEY) || 0);
      if (Date.now() - last < NUDGE_EVERY_MS) return;
      localStorage.setItem(NUDGE_KEY, String(Date.now()));
    } catch {
      return;
    }
    window.clearTimeout(timer);
    timer = window.setTimeout(show, 1200);
  };
  document.addEventListener("click", onClick, { capture: true });
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("click", onClick, { capture: true });
  };
}

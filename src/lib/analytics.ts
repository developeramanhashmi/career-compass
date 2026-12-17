/**
 * JobsScope's own, privacy-friendly analytics (no Google Analytics).
 * Sends small events straight to the `site_events` table:
 * page views, Apply clicks, WhatsApp clicks, outbound clicks and saves.
 * No names, emails or IP addresses are stored; each browser gets a random ID.
 */

const DB_URL = import.meta.env["VITE_JOBSSCOPE_DB_URL"] as string | undefined;
const DB_KEY = import.meta.env["VITE_JOBSSCOPE_DB_KEY"] as string | undefined;

export type TrackEvent =
  "page_view" | "apply_click" | "whatsapp_click" | "outbound_click" | "save_job";

const VISITOR_KEY = "js_vid";
const SESSION_KEY = "js_sid";
const SESSION_SEEN_KEY = "js_sid_seen";
const SOURCE_KEY = "js_src";
export const NO_TRACK_KEY = "js_no_track";
const SESSION_IDLE_MS = 30 * 60 * 1000;

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse|pagespeed|curl|wget|python-requests|axios/i;

const clip = (v: string | null | undefined, n: number) => (v ? v.slice(0, n) : null);

function randomId() {
  try {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  } catch {
    return (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 24);
  }
}

function safeGet(store: Storage, key: string) {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(store: Storage, key: string, value: string) {
  try {
    store.setItem(key, value);
  } catch {
    /* private mode */
  }
}

export function isTrackingDisabled() {
  if (typeof window === "undefined") return true;
  if (!DB_URL || !DB_KEY) return true;
  if (navigator.webdriver || BOT_RE.test(navigator.userAgent)) return true;
  if (safeGet(localStorage, NO_TRACK_KEY) === "1") return true;
  if (window.location.pathname.startsWith("/admin")) return true;
  return false;
}

/** Owner's own visits on this device can be left out of the numbers. */
export function setExcludeThisDevice(exclude: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (exclude) localStorage.setItem(NO_TRACK_KEY, "1");
    else localStorage.removeItem(NO_TRACK_KEY);
  } catch {
    /* ignore */
  }
}
export const isThisDeviceExcluded = () =>
  typeof window !== "undefined" && safeGet(localStorage, NO_TRACK_KEY) === "1";

function visitorId() {
  let id = safeGet(localStorage, VISITOR_KEY);
  if (!id) {
    id = randomId();
    safeSet(localStorage, VISITOR_KEY, id);
  }
  return id;
}

/** A visit ends after 30 minutes without activity. */
function sessionId(): { id: string; isNew: boolean } {
  const now = Date.now();
  let id = safeGet(sessionStorage, SESSION_KEY);
  const seen = Number(safeGet(sessionStorage, SESSION_SEEN_KEY) ?? 0);
  let isNew = false;
  if (!id || now - seen > SESSION_IDLE_MS) {
    id = randomId();
    isNew = true;
    safeSet(sessionStorage, SESSION_KEY, id);
    try {
      sessionStorage.removeItem(SOURCE_KEY);
    } catch {
      /* ignore */
    }
  }
  safeSet(sessionStorage, SESSION_SEEN_KEY, String(now));
  return { id, isNew };
}

function device(): "mobile" | "tablet" | "desktop" {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "mobile";
  return "desktop";
}

function browser() {
  const ua = navigator.userAgent;
  if (/SamsungBrowser/i.test(ua)) return "Samsung Internet";
  if (/Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/Firefox|FxiOS/i.test(ua)) return "Firefox";
  if (/Chrome|CriOS/i.test(ua)) return "Chrome";
  if (/Safari/i.test(ua)) return "Safari";
  return "Other";
}

function os() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Other";
}

type Attribution = {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  referrer_host: string | null;
};

/** Where this visit came from: ?ref= / utm_* tags first, then the referring site. */
function attribution(isNew: boolean): Attribution {
  const stored = safeGet(sessionStorage, SOURCE_KEY);
  if (stored && !isNew) {
    try {
      return JSON.parse(stored) as Attribution;
    } catch {
      /* fall through */
    }
  }
  const params = new URLSearchParams(window.location.search);
  let referrer_host: string | null = null;
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (host && host !== window.location.hostname.replace(/^www\./, "")) referrer_host = host;
    }
  } catch {
    /* ignore */
  }
  const a: Attribution = {
    source: clip(params.get("ref") || params.get("utm_source"), 60),
    medium: clip(params.get("utm_medium"), 60),
    campaign: clip(params.get("utm_campaign"), 80),
    referrer_host: clip(referrer_host, 120),
  };
  safeSet(sessionStorage, SOURCE_KEY, JSON.stringify(a));
  return a;
}

function send(row: Record<string, unknown>) {
  try {
    void fetch(`${DB_URL}/rest/v1/site_events`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: DB_KEY as string,
        ...(DB_KEY && !DB_KEY.startsWith("sb_") ? { Authorization: `Bearer ${DB_KEY}` } : {}),
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    }).catch(() => undefined);
  } catch {
    /* never break the site for analytics */
  }
}

export function track(
  event: TrackEvent,
  extra: { jobId?: string | null; targetHost?: string | null } = {},
) {
  if (isTrackingDisabled()) return;
  const session = sessionId();
  const a = attribution(session.isNew);
  const params = new URLSearchParams(window.location.search);
  send({
    event,
    path: clip(window.location.pathname || "/", 300),
    search_query: event === "page_view" ? clip(params.get("q")?.trim() || null, 120) : null,
    ...a,
    job_id: clip(extra.jobId ?? null, 120),
    target_host: clip(extra.targetHost ?? null, 120),
    visitor_id: visitorId(),
    session_id: session.id,
    is_new_session: session.isNew,
    device: device(),
    browser: browser(),
    os: os(),
    language: clip(navigator.language, 20),
    timezone: clip(Intl.DateTimeFormat().resolvedOptions().timeZone, 60),
  });
}

let lastView = { href: "", at: 0 };
export function trackPageView() {
  if (typeof window === "undefined") return;
  const href = window.location.pathname + window.location.search;
  const now = Date.now();
  if (href === lastView.href && now - lastView.at < 1500) return;
  lastView = { href, at: now };
  track("page_view");
}

/**
 * One listener for the whole site:
 * - links with data-track="apply" (and data-job-id) count as Apply clicks
 * - links to WhatsApp count as WhatsApp clicks
 * - other links to outside sites count as outbound clicks
 */
export function installClickTracking() {
  if (typeof window === "undefined") return () => undefined;
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!el) return;
    let url: URL;
    try {
      url = new URL(el.href, window.location.href);
    } catch {
      return;
    }
    const host = url.hostname.replace(/^www\./, "");
    if (el.dataset["track"] === "apply") {
      track("apply_click", { jobId: el.dataset["jobId"] ?? null, targetHost: host });
    } else if (/(^|\.)whatsapp\.com$|^wa\.me$/.test(host)) {
      track("whatsapp_click", { targetHost: host });
    } else if (
      /^https?:$/.test(url.protocol) &&
      host !== window.location.hostname.replace(/^www\./, "")
    ) {
      track("outbound_click", { targetHost: host });
    }
  };
  document.addEventListener("click", onClick, { capture: true });
  document.addEventListener("auxclick", onClick, { capture: true });
  return () => {
    document.removeEventListener("click", onClick, { capture: true });
    document.removeEventListener("auxclick", onClick, { capture: true });
  };
}

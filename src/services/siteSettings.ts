/**
 * Site-wide settings the admin can change without a code update
 * (today: JobsScope's social profile links). Stored in the public
 * `site_settings` table: anyone may read, only admins may write.
 *
 * Reads use a plain REST call (no extra library) with a short timeout and a
 * 10-minute in-memory cache, so pages never wait on this.
 */

export const SOCIAL_KEYS = [
  "social_instagram",
  "social_facebook",
  "social_linkedin",
  "social_x",
  "social_youtube",
] as const;

export type SocialKey = (typeof SOCIAL_KEYS)[number];
export type SocialLinks = Partial<Record<SocialKey, string>>;

export const SOCIAL_LABELS: Record<SocialKey, string> = {
  social_instagram: "Instagram",
  social_facebook: "Facebook",
  social_linkedin: "LinkedIn",
  social_x: "X (Twitter)",
  social_youtube: "YouTube",
};

/** Which website each link must point to, so a typo can't send visitors elsewhere. */
export const SOCIAL_HOSTS: Record<SocialKey, RegExp> = {
  social_instagram: /(^|\.)instagram\.com$/i,
  social_facebook: /(^|\.)(facebook\.com|fb\.com)$/i,
  social_linkedin: /(^|\.)linkedin\.com$/i,
  social_x: /(^|\.)(x\.com|twitter\.com)$/i,
  social_youtube: /(^|\.)(youtube\.com|youtu\.be)$/i,
};

/** A profile link is valid when it is https, on the right site and not just the site's homepage. */
export function checkSocialUrl(key: SocialKey, raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "Paste the full link, starting with https://";
  }
  if (url.protocol !== "https:") return "The link must start with https://";
  if (!SOCIAL_HOSTS[key].test(url.hostname)) return `This is not a ${SOCIAL_LABELS[key]} link`;
  if (url.pathname.replace(/\/+$/, "") === "")
    return "Use your profile page link, not the homepage";
  return null;
}

const DB_URL = import.meta.env["VITE_JOBSSCOPE_DB_URL"] as string | undefined;
const DB_KEY = import.meta.env["VITE_JOBSSCOPE_DB_KEY"] as string | undefined;
const CACHE_MS = 10 * 60_000;
let cache: { at: number; links: SocialLinks } | null = null;
let inflight: Promise<SocialLinks> | null = null;

function clean(rows: unknown): SocialLinks {
  const links: SocialLinks = {};
  if (!Array.isArray(rows)) return links;
  for (const row of rows as { key?: unknown; value?: unknown }[]) {
    const key = String(row?.key ?? "") as SocialKey;
    const value = String(row?.value ?? "").trim();
    if ((SOCIAL_KEYS as readonly string[]).includes(key) && value && !checkSocialUrl(key, value)) {
      links[key] = value;
    }
  }
  return links;
}

export async function getSocialLinks(): Promise<SocialLinks> {
  if (!DB_URL || !DB_KEY) return {};
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.links;
  inflight ??= (async () => {
    try {
      const res = await fetch(
        `${DB_URL}/rest/v1/site_settings?select=key,value&key=like.social_*`,
        {
          headers: { apikey: DB_KEY, Authorization: `Bearer ${DB_KEY}` },
          signal: AbortSignal.timeout(1500),
        },
      );
      const links = res.ok ? clean(await res.json()) : (cache?.links ?? {});
      cache = { at: Date.now(), links };
      return links;
    } catch {
      // Slow or missing table: show the page without these icons, try again later.
      cache = { at: Date.now() - CACHE_MS + 60_000, links: cache?.links ?? {} };
      return cache.links;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export function clearSocialLinksCache() {
  cache = null;
}

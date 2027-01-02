import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Pages that depend on who is signed in, or that change on every action, are never
// cached. Everything else (home, jobs, companies, city/role pages, sitemap, llms.txt)
// is the same for every visitor, so Vercel's CDN may keep a copy for a few minutes.
const PRIVATE_PATHS =
  /^\/(admin|profile|saved-jobs|login|reset-password|payment-status|_serverFn|api)(\/|$)/;
const CACHEABLE_TYPES = /text\/html|application\/xml|text\/xml|text\/plain/;

function withEdgeCache(request: Request, response: Response): Response {
  if (request.method !== "GET" || response.status !== 200) return response;
  const url = new URL(request.url);
  if (PRIVATE_PATHS.test(url.pathname)) return response;
  if (response.headers.has("set-cookie")) return response;
  if (!CACHEABLE_TYPES.test(response.headers.get("content-type") ?? "")) return response;
  const headers = new Headers(response.headers);
  // Browsers always re-check; the CDN serves a cached copy for 10 minutes and
  // refreshes it in the background for up to a week, so pages open instantly
  // even when nobody has visited them for a while.
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  headers.set("CDN-Cache-Control", "public, s-maxage=600, stale-while-revalidate=604800");
  headers.set("Vercel-CDN-Cache-Control", "public, s-maxage=600, stale-while-revalidate=604800");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const requestUrl = new URL(request.url);
    const hostname = requestUrl.hostname.toLowerCase();
    if (hostname === "jobsscope.dev" || hostname === "www.jobsscope.dev") {
      requestUrl.protocol = "https:";
      requestUrl.hostname = "jobsscope.in";
      requestUrl.port = "";
      return new Response(null, {
        status: 301,
        headers: { Location: requestUrl.toString() },
      });
    }

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return withEdgeCache(request, await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Home, Search } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { isChunkLoadError, reloadForFreshCode } from "@/lib/lazy-retry";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SavedJobsProvider } from "@/hooks/useSavedJobs";
import { AuthProvider } from "@/hooks/useAuth";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";
import { SITE_URL } from "@/lib/job-seo";
import { CONTACT } from "@/config/contact";
import { getSocialLinks, SOCIAL_KEYS } from "@/services/siteSettings";
import fontLatin from "@/assets/fonts/plus-jakarta-sans-latin.woff2?url";

const JOBS_DB_ORIGIN = (() => {
  try {
    const url = import.meta.env["VITE_JOBSSCOPE_DB_URL"] as string | undefined;
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
})();
import { installClickTracking, trackPageView } from "@/lib/analytics";
import { installAmbassadorNudge, rememberAmbassadorRef } from "@/lib/ambassador-ref";
import { toast } from "sonner";

function NotFoundComponent() {
  return (
    <div className="relative flex min-h-[72vh] items-center justify-center overflow-hidden px-4 py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_28rem_at_50%_-10%,var(--color-accent),transparent)]"
      />
      <div className="relative mx-auto w-full max-w-lg text-center">
        <JobScopeLogo variant="compact" linked={false} markClassName="mx-auto h-10 w-10" />
        <svg
          viewBox="0 0 200 120"
          role="img"
          aria-label="An empty job card drifting away"
          className="mx-auto mt-4 h-28 w-full max-w-[15rem] text-primary sm:h-32"
        >
          <rect
            x="42"
            y="24"
            width="116"
            height="72"
            rx="12"
            className="fill-card stroke-border"
            strokeWidth="2"
          />
          <rect x="58" y="44" width="34" height="6" rx="3" className="fill-border" />
          <rect x="58" y="58" width="62" height="6" rx="3" className="fill-border" />
          <rect x="58" y="72" width="46" height="6" rx="3" className="fill-border" />
          <circle
            cx="150"
            cy="30"
            r="16"
            className="fill-none stroke-current opacity-30"
            strokeWidth="2"
            strokeDasharray="4 6"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 150 30"
              to="360 150 30"
              dur="18s"
              repeatCount="indefinite"
            />
          </circle>
          <path
            d="M143 34L148 26L156 21L151 29L143 34Z"
            className="fill-current"
            strokeLinejoin="round"
          />
        </svg>

        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          404
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Oops, this opportunity disappeared.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
          The page you're looking for may have been removed, expired, or moved. Plenty of fresh
          listings are still waiting.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link to="/jobs" search={{}}>
              <Search className="h-4 w-4" aria-hidden="true" />
              Back to Jobs
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              Go Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  // A missing code file after a new deploy (or a dropped download) is fixed by
  // loading the latest version, so do that once automatically instead of
  // showing this page.
  const staleCode = isChunkLoadError(error);
  useEffect(() => {
    if (staleCode && reloadForFreshCode()) return;
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error, staleCode]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              if (staleCode) {
                window.location.reload();
                return;
              }
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  // Social profile links set in Admin → Settings. Read once per full page load
  // (cached 10 min on the server, 1.5 s timeout), never again on in-app clicks.
  loader: async () => ({ socials: await getSocialLinks() }),
  staleTime: Infinity,
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "JobsScope — Jobs posted directly by companies in India" },
      {
        name: "description",
        content:
          "JobsScope collects fresh job openings from the official career pages of companies hiring in India. Search for free and apply on the employer's own site.",
      },
      { name: "theme-color", content: "#1f3d72" },
      { property: "og:site_name", content: "JobsScope" },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_IN" },
      { property: "og:image", content: `${SITE_URL}/og-image.png` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "JobsScope — jobs posted directly by companies in India",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `${SITE_URL}/og-image.png` },
      { name: "google-site-verification", content: "W4YBjl6O1XJN0g27XUQjFvZYwCNM8f-Eyf3xk5V5zI0" },
      { name: "msvalidate.01", content: "7B72A89B8A5B985523D8BAA475964C2C" },
      // Tells Google, Bing and AI assistants who runs the site and how to search it.
      {
        "script:ld+json": {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": `${SITE_URL}/#organization`,
              name: "JobsScope",
              url: `${SITE_URL}/`,
              logo: `${SITE_URL}/logo-512.png`,
              email: CONTACT.email,
              sameAs: [
                CONTACT.whatsappChannel,
                CONTACT.telegramChannel,
                ...SOCIAL_KEYS.map((k) => loaderData?.socials?.[k]).filter((u): u is string =>
                  Boolean(u),
                ),
              ],
              description:
                "JobsScope is a free job search site for India that lists openings taken directly from companies' official career pages.",
            },
            {
              "@type": "WebSite",
              "@id": `${SITE_URL}/#website`,
              name: "JobsScope",
              // How people also type the name in search ("job scope", "jobscope").
              alternateName: ["Jobs Scope", "Job Scope", "JobScope", "jobsscope.in"],
              url: `${SITE_URL}/`,
              inLanguage: "en-IN",
              publisher: { "@id": `${SITE_URL}/#organization` },
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: `${SITE_URL}/jobs?q={search_term_string}&loc=`,
                },
                "query-input": "required name=search_term_string",
              },
            },
          ],
        },
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // Job data comes from here: open the connection early so lists and quick views load sooner.
      ...(JOBS_DB_ORIGIN
        ? [{ rel: "preconnect", href: JOBS_DB_ORIGIN, crossOrigin: "anonymous" as const }]
        : []),
      // The font is served from jobsscope.in itself (no Google Fonts round trips).
      {
        rel: "preload",
        href: fontLatin,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var key="jobscope.chunk-reload";function recover(event){var reason=event&&("reason" in event?event.reason:event.error);var message=String(reason&&reason.message||reason||"");if(event.type!=="vite:preloadError"&&!/dynamically imported module|importing a module script failed|failed to fetch module/i.test(message))return;var now=Date.now();var previous=Number(sessionStorage.getItem(key)||0);if(now-previous<10000)return;if(event.preventDefault)event.preventDefault();sessionStorage.setItem(key,String(now));var url=new URL(window.location.href);url.searchParams.set("__js_reload",String(now));window.location.replace(url.toString());}window.addEventListener("vite:preloadError",recover);window.addEventListener("unhandledrejection",recover);window.addEventListener("error",recover);})();`,
          }}
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("__js_reload")) {
      url.searchParams.delete("__js_reload");
      window.history.replaceState(window.history.state, "", url.toString());
    }
  }, []);

  // JobsScope's own analytics: one page view per route change + click tracking.
  const locationKey = useRouterState({
    select: (s) => s.location.pathname + s.location.searchStr,
  });
  useEffect(() => installClickTracking(), []);
  useEffect(() => {
    trackPageView();
    rememberAmbassadorRef();
  }, [locationKey]);

  // One polite invite to the Campus Ambassador programme after an Apply click.
  const router = useRouter();
  useEffect(
    () =>
      installAmbassadorNudge(() =>
        toast("Know friends looking for jobs? 🎓", {
          description:
            "Become a JobsScope Campus Ambassador. Share jobs with your college and get a certificate. Free.",
          duration: 12000,
          action: {
            label: "Join",
            onClick: () => void router.navigate({ to: "/campus-ambassador" }),
          },
        }),
      ),
    [router],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SavedJobsProvider>
          <div className="app-shell flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">
              {/* Required: nested routes render here. */}
              <Outlet />
            </main>
            <Footer />
          </div>
          <Toaster position="bottom-right" />
        </SavedJobsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

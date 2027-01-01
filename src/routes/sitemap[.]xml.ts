import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { listCompanies, listVisibleJobs } from "@/services/jobService";
import { fetchCollegePages } from "@/services/liveData";
import { jobPath } from "@/lib/job-seo";
import { comboCounts, landingCounts } from "@/lib/landing-pages";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";

const BASE_URL = "https://jobsscope.in";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        // Loaded here (server only) so guide text never ships in the browser bundle.
        const { GUIDES } = await import("@/data/guides");
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        const companyRoute = router.routesById["/companies/$company"];

        if (isSitemapRouteIncluded(companyRoute)) {
          const companies = await listCompanies().catch(() => []);
          for (const company of companies) {
            const location = router.buildLocation({
              to: "/companies/$company",
              params: { company: company.id },
            });
            const path = sitemapPathForLocation(router, location, "/companies/$company");
            if (path) entries.push({ path });
          }
        }

        // Every open job gets its own page, so Google can show it in job search.
        const jobs = await listVisibleJobs().catch(() => []);
        for (const job of jobs) {
          entries.push({
            path: jobPath(job),
            lastmod: (job.lastCheckedAt || job.postedDate)?.slice(0, 10),
          });
        }

        // Career guides (static text pages).
        for (const g of GUIDES) entries.push({ path: `/guides/${g.slug}`, lastmod: g.updated });

        // City and role pages ("Jobs in Bengaluru", "Python jobs") that have open jobs.
        const today = new Date().toISOString().slice(0, 10);
        for (const [path, count] of Object.entries(landingCounts(jobs))) {
          if (count > 0) entries.push({ path, lastmod: today });
        }
        // City + role pages ("Python jobs in Pune") with enough jobs to be useful.
        for (const path of Object.keys(comboCounts(jobs))) entries.push({ path, lastmod: today });

        // College pages (approved only).
        const colleges = await fetchCollegePages();
        if (colleges.length >= 3) entries.push({ path: "/colleges", lastmod: today });
        for (const c of colleges) entries.push({ path: `/colleges/${c.slug}`, lastmod: today });

        if (entries.length === 0) {
          return new Response("No public pages are included in the sitemap", {
            status: 404,
            headers: { "Cache-Control": "no-store" },
          });
        }

        return new Response(sitemapXML(BASE_URL, entries), {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});

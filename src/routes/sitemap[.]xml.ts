import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { listCompanies, listVisibleJobs } from "@/services/jobService";
import { jobPath } from "@/lib/job-seo";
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
import { createFileRoute } from "@tanstack/react-router";
import { listVisibleJobs } from "@/services/jobService";
import { SITE_URL, jobPath } from "@/lib/job-seo";
import { relativeTime } from "@/lib/job-utils";
import { WIDGET_TYPES, cleanRef, type WidgetType } from "@/lib/widget";
import type { Job } from "@/types";

// /embed/jobs — a tiny HTML page that colleges put in an <iframe> on their own site.
// Plain HTML, no JavaScript, so it loads instantly and works on any website.

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const MATCH: Record<WidgetType, (j: Job) => boolean> = {
  fresher: (j) =>
    j.experience === "Fresher" ||
    j.experience === "0-1 years" ||
    j.experience === "Internship" ||
    j.jobType === "Internship",
  internship: (j) => j.experience === "Internship" || j.jobType === "Internship",
  all: () => true,
  remote: (j) => j.workMode === "Remote" || j.workMode === "Hybrid",
};

const MORE_LINK: Record<WidgetType, string> = {
  fresher: "/jobs/role/fresher",
  internship: "/jobs/role/internship",
  all: "/jobs",
  remote: "/jobs/in/remote",
};

export const Route = createFileRoute("/embed/jobs")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const typeParam = url.searchParams.get("type") ?? "fresher";
        const type = (
          WIDGET_TYPES.some((t) => t.value === typeParam) ? typeParam : "fresher"
        ) as WidgetType;
        const count = Math.min(10, Math.max(3, Number(url.searchParams.get("count")) || 5));
        const dark = url.searchParams.get("theme") === "dark";
        const ref = `widget-${cleanRef(url.searchParams.get("ref")) || "college"}`;
        const label = WIDGET_TYPES.find((t) => t.value === type)!.label;

        const jobs = await listVisibleJobs().catch(() => [] as Job[]);
        const matching = jobs.filter(MATCH[type]);
        const sorted = [...matching].sort((a, b) => b.postedDate.localeCompare(a.postedDate));
        // One job per company so the list looks varied.
        const seen = new Set<string>();
        const picked: Job[] = [];
        for (const j of sorted) {
          if (seen.has(j.companyId)) continue;
          seen.add(j.companyId);
          picked.push(j);
          if (picked.length >= count) break;
        }

        const link = (path: string) =>
          `${SITE_URL}${path}${path.includes("?") ? "&" : "?"}ref=${ref}`;
        const rows = picked
          .map((j) => {
            const where = (j.location.split(/[;|,]/)[0] ?? j.location).trim();
            return `<li><a href="${esc(link(jobPath(j)))}" target="_blank" rel="noopener"><span class="t">${esc(j.title)}</span><span class="m">${esc(j.companyName)} · ${esc(where)} · ${esc(relativeTime(j.postedDate))}</span></a></li>`;
          })
          .join("");

        const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(label)} by JobsScope</title><style>
*{box-sizing:border-box}html,body{margin:0}body{font:14px/1.35 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:${dark ? "#0f1222" : "#fff"};color:${dark ? "#e5e7eb" : "#111827"}}
.w{border:1px solid ${dark ? "#262b45" : "#e5e7eb"};border-radius:16px;overflow:hidden}
.h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;color:#fff;background:linear-gradient(135deg,#2d1f7a,#0f5b6e)}
.h b{font-size:15px}.h small{opacity:.8;font-size:11px}
ul{list-style:none;margin:0;padding:0}li+li{border-top:1px solid ${dark ? "#1f2440" : "#f1f2f4"}}
li a{display:block;padding:10px 14px;text-decoration:none;color:inherit}li a:hover{background:${dark ? "#171b33" : "#f7f7fb"}}
.t{display:block;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m{display:block;margin-top:2px;font-size:12px;color:${dark ? "#9ca3af" : "#6b7280"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.f{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid ${dark ? "#262b45" : "#e5e7eb"};font-size:12px}
.f a{color:${dark ? "#a5b4fc" : "#4f46e5"};font-weight:700;text-decoration:none}.e{padding:18px 14px;color:#6b7280}
</style></head><body><div class="w"><div class="h"><b>${esc(label)}</b><small>Updated daily</small></div>${
          rows
            ? `<ul>${rows}</ul>`
            : `<p class="e">New jobs are added every day. Check back soon.</p>`
        }<div class="f"><span>Apply free on company websites</span><a href="${esc(link(MORE_LINK[type]))}" target="_blank" rel="noopener">See all ${matching.length.toLocaleString("en-IN")} →</a></div></div></body></html>`;

        return new Response(html, {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "x-robots-tag": "noindex",
          },
        });
      },
    },
  },
});

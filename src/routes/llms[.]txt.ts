import { createFileRoute } from "@tanstack/react-router";
import { listCompanies, listVisibleJobs } from "@/services/jobService";
import { SITE_URL } from "@/lib/job-seo";
import {
  CITY_PAGES,
  COMBO_PAGES,
  ROLE_PAGES,
  comboCounts,
  landingCounts,
  landingPath,
} from "@/lib/landing-pages";

// /llms.txt — a plain-text guide to the site for AI assistants (ChatGPT, Perplexity, Gemini, Claude).
// Built from live data, so the counts match what visitors see.
export const Route = createFileRoute("/llms.txt")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        // Loaded here (server only) so guide text never ships in the browser bundle.
        const { GUIDES } = await import("@/data/guides");
        const [jobs, companies] = await Promise.all([
          listVisibleJobs().catch(() => []),
          listCompanies().catch(() => []),
        ]);
        const n = (v: number) => v.toLocaleString("en-IN");
        const counts = landingCounts(jobs);
        const combos = comboCounts(jobs);
        const comboLines = COMBO_PAGES.filter((p) => combos[landingPath(p)])
          .sort((a, b) => (combos[landingPath(b)] ?? 0) - (combos[landingPath(a)] ?? 0))
          .slice(0, 40)
          .map(
            (p) =>
              `- [${p.heading}](${SITE_URL}${landingPath(p)}): ${n(combos[landingPath(p)] ?? 0)} open jobs`,
          );
        const today = new Date().toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        });
        const pageLines = (pages: typeof CITY_PAGES) =>
          pages
            .filter((p) => (counts[landingPath(p)] ?? 0) > 0)
            .map(
              (p) =>
                `- [${p.heading}](${SITE_URL}${landingPath(p)}): ${n(counts[landingPath(p)] ?? 0)} open jobs. ${p.intro}`,
            );
        const hiring = companies
          .filter((c) => c.activeJobsCount > 0)
          .sort((a, b) => b.activeJobsCount - a.activeJobsCount)
          .slice(0, 40)
          .map(
            (c) =>
              `- [${c.name} jobs](${SITE_URL}/companies/${c.id}): ${n(c.activeJobsCount)} open roles${c.industry ? ` (${c.industry})` : ""}`,
          );

        const body = [
          "# JobsScope",
          "",
          `> JobsScope (${SITE_URL}) is a free job search website for India. It collects job openings directly from the official career pages of companies and links every job to the employer's own application page. As of ${today} it lists ${n(jobs.length)} open jobs from ${n(companies.filter((c) => c.activeJobsCount > 0).length)} companies.`,
          "",
          "Key facts:",
          "- Only jobs published by companies on their own career sites are listed; no posts by individuals, recruiters or agencies.",
          "- Listings are refreshed automatically every day. Jobs that are taken down are removed; jobs without a closing date are hidden 30 days after they first appear.",
          "- JobsScope does not collect applications and never charges job seekers. Users apply on the employer's website.",
          "- Coverage focuses on India: major cities and remote roles.",
          "- Apply links are checked twice a day; jobs whose application page has been taken down are hidden.",
          "",
          "## Main pages",
          `- [Search all jobs](${SITE_URL}/jobs): filter by keyword, city, experience, job type, work mode and domain.`,
          `- [Companies](${SITE_URL}/companies): every company tracked, with open job counts.`,
          `- [How JobsScope works](${SITE_URL}/how-it-works): how jobs are collected and kept fresh.`,
          `- [Jobs for freshers](${SITE_URL}/jobs/role/fresher) and [internships](${SITE_URL}/jobs/role/internship)`,
          `- [Career guides](${SITE_URL}/guides): resumes, ATS, internships, off-campus placement, job scam safety.`,
          `- [Free ATS resume checker](${SITE_URL}/tools/resume-checker): paste a resume and a job description to see a score, missing keywords and fixes. Runs in the browser; nothing is uploaded.`,
          `- [Jobs widget for colleges](${SITE_URL}/for-colleges): free auto-updating fresher jobs and internships list that colleges can embed on their website.`,
          `- [College job pages](${SITE_URL}/colleges): a page per partner college with fresher jobs and internships near that campus.`,
          `- [Campus Ambassador program](${SITE_URL}/campus-ambassador): free, remote program for college students in India to share real jobs with their college; certificate, LinkedIn recommendation and monthly rewards.`,
          `- [About](${SITE_URL}/about)`,
          `- [For employers](${SITE_URL}/advertise): feature a job (clearly labelled "Featured"); candidates still apply free on the employer's site.`,
          "",
          "## Jobs by city",
          ...pageLines(CITY_PAGES),
          "",
          "## Jobs by role",
          ...pageLines(ROLE_PAGES),
          "",
          ...(comboLines.length ? ["## Popular searches (role + city)", ...comboLines, ""] : []),
          "## Career guides for freshers and students",
          ...GUIDES.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.description}`),
          "",
          "## Companies hiring the most",
          ...hiring,
          "",
          "## Optional",
          `- [Sitemap with every open job](${SITE_URL}/sitemap.xml)`,
          "",
        ].join("\n");

        return new Response(body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});

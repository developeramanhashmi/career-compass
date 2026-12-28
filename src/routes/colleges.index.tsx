import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, School } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { SITE_URL } from "@/lib/job-seo";
import { fetchCollegePages } from "@/services/liveData";
import { CollegePageRequest } from "@/components/colleges/CollegePageRequest";

const PATH = "/colleges";

export const Route = createFileRoute("/colleges/")({
  // Added to sitemap.xml by hand once it lists at least 3 colleges.
  staticData: { sitemap: false },
  loader: async () => ({ colleges: await fetchCollegePages() }),
  head: ({ loaderData }) => {
    const n = loaderData?.colleges.length ?? 0;
    const title = "College job pages: fresher jobs for your campus | JobsScope";
    const description =
      "Free job pages for Indian colleges: fresher jobs and internships near each campus, updated daily from official company career pages. Add your college for free.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}${PATH}` },
        // Keep the list out of search results until it has a few colleges.
        ...(n < 3 ? [{ name: "robots", content: "noindex, follow" }] : []),
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}${PATH}` }],
    };
  },
  component: CollegesIndex,
});

function CollegesIndex() {
  const { colleges } = Route.useLoaderData();
  const byCity = new Map<string, typeof colleges>();
  for (const c of [...colleges].sort((a, b) => a.name.localeCompare(b.name))) {
    const key = c.city.trim();
    byCity.set(key, [...(byCity.get(key) ?? []), c]);
  }
  const cities = [...byCity.keys()].sort((a, b) => a.localeCompare(b));

  return (
    <div>
      <PageHero
        eyebrow={
          <>
            <School className="h-3.5 w-3.5" aria-hidden="true" /> For students & placement cells
          </>
        }
        title="College job pages"
        description="Every partner college gets its own free page with fresher jobs and internships near its campus, updated daily."
      >
        <Button asChild className="mt-5 rounded-full bg-white text-foreground hover:bg-white/90">
          <a href="#college-page">
            Request your college page <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </Button>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {cities.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center">
            <p className="text-base font-bold text-foreground">
              The first college pages are coming soon
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Placement officers, faculty and students can ask for a free page for their college.
            </p>
            <Button asChild className="mt-4 rounded-full">
              <a href="#college-page">Request your college page</a>
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            {cities.map((city) => (
              <section key={city}>
                <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" /> {city}
                </h2>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {byCity.get(city)!.map((c) => (
                    <li key={c.slug}>
                      <Link
                        to="/colleges/$college"
                        params={{ college: c.slug }}
                        className="border-gradient group flex items-center gap-3 rounded-2xl p-3.5"
                      >
                        <span
                          aria-hidden="true"
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[oklch(0.42_0.16_268)] to-[oklch(0.5_0.13_200)] text-xs font-black text-white"
                        >
                          {c.name
                            .split(/\s+/)
                            .filter((w) => w && !/^(of|and|the|for|&)$/i.test(w))
                            .slice(0, 3)
                            .map((w) => w[0])
                            .join("")
                            .toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-foreground">
                            {c.name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            Jobs & internships · {c.city}
                          </span>
                        </span>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        <CollegePageRequest className="mt-10" />
      </div>
    </div>
  );
}

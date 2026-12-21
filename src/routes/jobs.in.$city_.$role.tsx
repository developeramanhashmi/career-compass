import { createFileRoute, notFound } from "@tanstack/react-router";
import { LandingView, landingHead, loadLanding } from "@/components/seo/LandingView";

// "Python jobs in Pune" style pages (a city and a role together). Listed in sitemap.xml
// only when they have enough open jobs; thinner ones are marked noindex.
export const Route = createFileRoute("/jobs/in/$city_/$role")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    const data = await loadLanding("combo", `${params.city}/${params.role}`);
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => landingHead(loaderData),
  component: Page,
});

function Page() {
  return <LandingView data={Route.useLoaderData()} />;
}

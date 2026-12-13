import { createFileRoute, notFound } from "@tanstack/react-router";
import { LandingView, landingHead, loadLanding } from "@/components/seo/LandingView";

// "Jobs in Bengaluru" style pages. Listed in the sitemap by sitemap.xml.
export const Route = createFileRoute("/jobs/in/$city")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    const data = await loadLanding("city", params.city);
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => landingHead(loaderData),
  component: Page,
});

function Page() {
  return <LandingView data={Route.useLoaderData()} />;
}

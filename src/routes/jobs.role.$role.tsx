import { createFileRoute, notFound } from "@tanstack/react-router";
import { LandingView, landingHead, loadLanding } from "@/components/seo/LandingView";

// "Python jobs", "Jobs for freshers" style pages. Listed in the sitemap by sitemap.xml.
export const Route = createFileRoute("/jobs/role/$role")({
  staticData: { sitemap: false },
  loader: async ({ params }) => {
    const data = await loadLanding("role", params.role);
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => landingHead(loaderData),
  component: Page,
});

function Page() {
  return <LandingView data={Route.useLoaderData()} />;
}

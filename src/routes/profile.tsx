import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { UserProfileCard, demoProfile } from "@/components/profile/UserProfileCard";

export const Route = createFileRoute("/profile")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Your profile — JobScope" },
      {
        name: "description",
        content:
          "Preview of the JobScope profile card: role, experience, location, skills and profile completeness used for future job matching.",
      },
      { property: "og:title", content: "Your profile — JobScope" },
      {
        property: "og:description",
        content: "A preview of the JobScope profile used for future skill-based job matching.",
      },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <UserProfileCard
          profile={demoProfile}
          onEdit={() => toast("Profile editing arrives with accounts", {
            description: "This demo profile is not stored yet.",
          })}
        />

        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Your JobScope profile
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            This is a preview of the profile card. Once accounts are available, your skills,
            experience and location will be used to surface matching opportunities from
            company career pages.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/jobs" search={{ q: "", loc: "" }}>
                Explore jobs
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/saved-jobs">Saved jobs</Link>
            </Button>
          </div>
          <p className="mt-8 rounded-xl border border-border bg-surface p-4 text-xs leading-relaxed text-muted-foreground">
            Demo profile — sample values only. Nothing is saved and no account is required to
            search or view jobs on JobScope.
          </p>
        </div>
      </div>
    </div>
  );
}

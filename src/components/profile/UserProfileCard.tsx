import { MapPin, Pencil, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";

export interface UserProfile {
  name: string;
  role: string;
  experience: string;
  location: string;
  skills: string[];
  /** 0–100 */
  completeness: number;
}

/** 0–100: how much of the profile is filled in. */
export const profileCompleteness = (p: Omit<UserProfile, "completeness">) => {
  const parts = [p.name, p.role, p.experience, p.location].filter((x) => x.trim()).length;
  return Math.round(((parts + (p.skills.length >= 3 ? 1 : p.skills.length / 3)) / 5) * 100);
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

export function UserProfileCard({
  profile,
  onEdit,
  className,
}: {
  profile: UserProfile;
  onEdit?: () => void;
  className?: string;
}) {
  const empty = (v: string, fallback: string) => v.trim() || fallback;
  const pct = Math.max(0, Math.min(100, Math.round(profile.completeness)));

  return (
    <article
      className={cn(
        "w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-card",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Profile
        </p>
        <JobScopeLogo variant="compact" linked={false} markClassName="h-6 w-6" />
      </div>

      <div className="mt-4 flex items-start gap-4">
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-accent text-lg font-semibold text-accent-foreground"
        >
          {initials(profile.name) || "?"}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold tracking-tight text-foreground">
            {profile.name}
          </h2>
          <p className="mt-0.5 truncate text-sm font-medium text-foreground/80">
            {empty(profile.role, "Add your role")}
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {empty(profile.location, "Location")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              {empty(profile.experience, "Experience")}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 border-t border-border pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Skills
        </h3>
        {profile.skills.length === 0 && (
          <p className="mt-3 text-sm text-muted-foreground">No skills added yet.</p>
        )}
        <ul className="mt-3 flex flex-wrap gap-2">
          {profile.skills.map((s) => (
            <li
              key={s}
              className="rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
            >
              {s}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 border-t border-border pt-5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Profile completeness
          </h3>
          <span className="text-sm font-semibold tabular-nums text-foreground">{pct}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completeness"
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
        >
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {onEdit && (
        <Button variant="outline" className="mt-6 w-full" onClick={onEdit}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit Profile
        </Button>
      )}
    </article>
  );
}

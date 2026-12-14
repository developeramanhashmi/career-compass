import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, Loader2, LogOut, Search, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, NativeSelect } from "@/components/admin/fields";
import { UserProfileCard, profileCompleteness } from "@/components/profile/UserProfileCard";
import { displayName, useAuth } from "@/hooks/useAuth";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { saveProfile, type Profile } from "@/services/userAuth";

export const Route = createFileRoute("/profile")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Your profile — JobsScope" },
      { name: "description", content: "Your JobsScope profile and saved jobs." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

const EXPERIENCE = ["", "Fresher", "0–1 years", "1–3 years", "3–5 years", "5–8 years", "8+ years"];

function ProfilePage() {
  const { ready, user, profile } = useAuth();

  if (!ready) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
      </div>
    );
  }
  if (!user) return <SignedOut />;
  return (
    <SignedIn
      key={user.id}
      email={user.email ?? ""}
      profile={profile}
      fallbackName={displayName(user, profile)}
      userId={user.id}
    />
  );
}

function SignedOut() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-secondary text-primary">
        <UserRound className="h-8 w-8" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Create your JobsScope profile
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Sign in to keep saved jobs on every device and add your skills for better matches. Searching
        jobs never needs an account.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button asChild className="h-12 rounded-full px-7 text-[15px] font-bold">
          <Link to="/login" search={{ mode: "signup", next: "/profile" }}>
            Create free account
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-12 rounded-full px-7 text-[15px] font-semibold"
        >
          <Link to="/login" search={{ mode: "signin", next: "/profile" }}>
            Sign in
          </Link>
        </Button>
      </div>
    </div>
  );
}

function SignedIn({
  userId,
  email,
  profile,
  fallbackName,
}: {
  userId: string;
  email: string;
  profile: Profile | null;
  fallbackName: string;
}) {
  const { setProfile, signOut } = useAuth();
  const { savedIds } = useSavedJobs();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState({
    name: "",
    role: "",
    experience: "",
    location: "",
    skills: [] as string[],
  });
  const [skillDraft, setSkillDraft] = useState("");
  const [busy, setBusy] = useState(false);

  // Fill the form once the profile has loaded.
  useEffect(() => {
    setForm({
      name: profile?.full_name || fallbackName,
      role: profile?.headline ?? "",
      experience: profile?.experience ?? "",
      location: profile?.location ?? "",
      skills: profile?.skills ?? [],
    });
  }, [profile, fallbackName]);

  const addSkill = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim().slice(0, 30))
      .filter(Boolean);
    if (!parts.length) return;
    setForm((f) => {
      const have = new Set(f.skills.map((s) => s.toLowerCase()));
      const fresh = parts.filter((p) => !have.has(p.toLowerCase()));
      return { ...f, skills: [...f.skills, ...fresh].slice(0, 30) };
    });
    setSkillDraft("");
  };
  const onSkillKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(skillDraft);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const skills = skillDraft.trim() ? [...form.skills, skillDraft.trim()] : form.skills;
    setBusy(true);
    try {
      const saved = await saveProfile({
        id: userId,
        full_name: form.name.trim().slice(0, 80),
        headline: form.role.trim().slice(0, 80),
        experience: form.experience,
        location: form.location.trim().slice(0, 80),
        skills: [...new Set(skills)].slice(0, 30),
      });
      setProfile(saved);
      setSkillDraft("");
      toast.success("Profile saved");
    } catch {
      toast.error("Could not save your profile. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const card = { ...form, completeness: 0 };
  card.completeness = profileCompleteness(card);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <UserProfileCard
            profile={card}
            onEdit={() => {
              formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              formRef.current?.querySelector("input")?.focus({ preventScroll: true });
            }}
            className="max-w-none"
          />
          <div className="grid grid-cols-2 gap-3">
            <Button asChild variant="outline" className="h-11 rounded-full">
              <Link to="/saved-jobs">
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                Saved ({savedIds.length})
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full">
              <Link to="/jobs" search={{ q: form.role || form.skills[0] || "", loc: "" }}>
                <Search className="h-4 w-4" aria-hidden="true" />
                Find jobs
              </Link>
            </Button>
          </div>
          <Button
            variant="ghost"
            className="h-11 w-full rounded-full text-muted-foreground"
            onClick={async () => {
              await signOut();
              toast("Signed out");
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>

        <form
          ref={formRef}
          onSubmit={submit}
          className="scroll-mt-24 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8"
        >
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Your profile</h1>
          <p className="mt-1 break-all text-sm text-muted-foreground">Signed in as {email}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="p-name">
              <Input
                id="p-name"
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-11 rounded-xl"
              />
            </Field>
            <Field label="Role you want" htmlFor="p-role">
              <Input
                id="p-role"
                maxLength={80}
                placeholder="e.g. Data Analyst"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="h-11 rounded-xl"
              />
            </Field>
            <Field label="Experience" htmlFor="p-exp">
              <NativeSelect
                id="p-exp"
                value={form.experience}
                onChange={(v) => setForm({ ...form, experience: v })}
                options={EXPERIENCE.map((x) => ({ value: x, label: x || "Choose…" }))}
              />
            </Field>
            <Field label="City" htmlFor="p-loc">
              <Input
                id="p-loc"
                maxLength={80}
                placeholder="e.g. Bengaluru"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="h-11 rounded-xl"
              />
            </Field>
          </div>

          <Field
            label="Skills"
            htmlFor="p-skill"
            hint="Type a skill and press Enter."
            className="mt-4"
          >
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-input bg-background p-2">
              {form.skills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary py-1 pl-3 pr-1 text-xs font-medium text-secondary-foreground"
                >
                  {s}
                  <button
                    type="button"
                    aria-label={`Remove ${s}`}
                    onClick={() => setForm({ ...form, skills: form.skills.filter((x) => x !== s) })}
                    className="grid h-5 w-5 place-items-center rounded-full hover:bg-background"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              <input
                id="p-skill"
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={onSkillKey}
                onBlur={() => addSkill(skillDraft)}
                placeholder={form.skills.length ? "Add more" : "Python, SQL, Excel…"}
                className="h-8 min-w-[8rem] flex-1 bg-transparent px-1 text-sm focus:outline-none"
              />
            </div>
          </Field>

          <Button
            type="submit"
            disabled={busy}
            className="mt-6 h-12 w-full rounded-full text-[15px] font-bold sm:w-auto sm:px-8"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Save profile
          </Button>
        </form>
      </div>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/fields";
import { AuthShell, GoogleIcon } from "@/components/auth/AuthShell";
import { useAuth } from "@/hooks/useAuth";
import {
  authDb,
  authErrorMessage,
  isAuthConfigured,
  isGoogleLoginEnabled,
  siteOrigin,
} from "@/services/userAuth";

type Mode = "signin" | "signup" | "forgot";
interface LoginSearch {
  mode: Mode;
  next: string;
}

/** Only allow redirects back into this site. */
const safeNext = (v: unknown) =>
  typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : "/profile";

export const Route = createFileRoute("/login")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): LoginSearch => ({
    mode: s["mode"] === "signup" || s["mode"] === "forgot" ? (s["mode"] as Mode) : "signin",
    next: safeNext(s["next"]),
  }),
  head: () => ({
    meta: [
      { title: "Sign in — JobsScope" },
      {
        name: "description",
        content: "Sign in or create a free JobsScope account to save jobs on every device.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

const COPY: Record<Mode, { title: string; subtitle: string }> = {
  signin: { title: "Welcome back", subtitle: "Sign in to see your saved jobs and profile." },
  signup: {
    title: "Create your free account",
    subtitle: "Save jobs on every device. Takes 30 seconds.",
  },
  forgot: {
    title: "Reset your password",
    subtitle: "We'll email you a link to set a new password.",
  },
};

function LoginPage() {
  const { mode, next } = Route.useSearch();
  const navigate = useNavigate();
  const { ready, user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<{ email: string; kind: "confirm" | "reset" } | null>(null);

  // Already signed in (or just signed in): continue.
  useEffect(() => {
    if (ready && user) navigate({ to: next, replace: true });
  }, [ready, user, next, navigate]);

  const setMode = (m: Mode) => {
    setSentTo(null);
    navigate({ to: "/login", search: { mode: m, next }, replace: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthConfigured()) {
      toast.error("Accounts are not connected yet.");
      return;
    }
    const db = authDb();
    const cleanEmail = email.trim().toLowerCase();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await db.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        toast.success("Signed in");
      } else if (mode === "signup") {
        if (password.length < 8) throw new Error("Password should be at least 8 characters");
        const { data, error } = await db.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${siteOrigin()}/profile`,
          },
        });
        if (error) throw error;
        if (data.session) toast.success("Account created");
        else if (data.user && data.user.identities?.length === 0)
          throw new Error("User already registered");
        else setSentTo({ email: cleanEmail, kind: "confirm" });
      } else {
        const { error } = await db.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${siteOrigin()}/reset-password`,
        });
        if (error) throw error;
        setSentTo({ email: cleanEmail, kind: "reset" });
      }
    } catch (err) {
      toast.error(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    const { error } = await authDb().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${siteOrigin()}${next}` },
    });
    if (error) {
      setBusy(false);
      toast.error(authErrorMessage(error));
    }
  };

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={
          sentTo.kind === "confirm"
            ? "One last step to create your account."
            : "Your reset link is on its way."
        }
      >
        <div className="rounded-2xl border border-border bg-secondary/50 p-5 text-center">
          <MailCheck className="mx-auto h-10 w-10 text-[oklch(0.5_0.12_188)]" aria-hidden="true" />
          <p className="mt-3 text-sm text-foreground">
            We sent a link to <strong className="break-all">{sentTo.email}</strong>.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Open it on this device. Can't find it? Check Spam or Promotions.
          </p>
        </div>
        <Button
          variant="outline"
          className="mt-5 h-11 w-full rounded-full"
          onClick={() => setMode("signin")}
        >
          Back to sign in
        </Button>
      </AuthShell>
    );
  }

  const copy = COPY[mode];
  return (
    <AuthShell title={copy.title} subtitle={copy.subtitle}>
      {mode !== "forgot" && isGoogleLoginEnabled() && (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={google}
            className="h-12 w-full gap-2.5 rounded-full text-[15px] font-semibold"
          >
            <GoogleIcon />
            Continue with Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or with email
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && (
          <Field label="Full name" htmlFor="u-name">
            <Input
              id="u-name"
              autoComplete="name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-12 rounded-xl text-base"
            />
          </Field>
        )}
        <Field label="Email" htmlFor="u-email">
          <Input
            id="u-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-xl text-base"
          />
        </Field>
        {mode !== "forgot" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="u-pass" className="text-sm font-medium">
                Password
              </label>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Input
                id="u-pass"
                type={showPass ? "text" : "password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={mode === "signup" ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 rounded-xl pr-12 text-base"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {mode === "signup" && (
              <p className="text-xs text-muted-foreground">At least 8 characters.</p>
            )}
          </div>
        )}

        <Button
          type="submit"
          disabled={busy}
          className="h-12 w-full rounded-full bg-gradient-to-r from-[oklch(0.42_0.14_258)] to-[oklch(0.52_0.12_200)] text-[15px] font-bold text-white shadow-md shadow-primary/25"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {mode === "signin" ? (
          <>
            New to JobsScope?{" "}
            <button
              type="button"
              onClick={() => setMode("signup")}
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </button>
          </>
        ) : (
          <>
            {mode === "signup" ? "Already have an account? " : "Remembered it? "}
            <button
              type="button"
              onClick={() => setMode("signin")}
              className="font-semibold text-primary hover:underline"
            >
              Sign in
            </button>
          </>
        )}
      </p>
      {mode === "signup" && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Free forever. We never sell your data.
        </p>
      )}
    </AuthShell>
  );
}

import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/admin/fields";
import { AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/hooks/useAuth";
import { authDb, authErrorMessage } from "@/services/userAuth";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Set a new password — JobsScope" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { ready, user } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (password.length < 8) throw new Error("Password should be at least 8 characters");
      const { error } = await authDb().auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated");
      navigate({ to: "/profile" });
    } catch (err) {
      toast.error(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <AuthShell title="Set a new password" subtitle="Checking your reset link…">
        <Loader2
          className="mx-auto h-6 w-6 animate-spin text-muted-foreground"
          aria-hidden="true"
        />
      </AuthShell>
    );
  }

  if (!user) {
    return (
      <AuthShell
        title="Link expired"
        subtitle="This reset link is no longer valid. Ask for a new one."
      >
        <Button asChild className="h-12 w-full rounded-full">
          <Link to="/login" search={{ mode: "forgot", next: "/profile" }}>
            Send a new link
          </Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set a new password" subtitle={`For ${user.email ?? "your account"}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password" htmlFor="new-pass" hint="At least 8 characters.">
          <Input
            id="new-pass"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 rounded-xl text-base"
          />
        </Field>
        <Button
          type="submit"
          disabled={busy}
          className="h-12 w-full rounded-full text-[15px] font-bold"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Save new password
        </Button>
      </form>
    </AuthShell>
  );
}

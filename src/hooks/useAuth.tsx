import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { authDb, fetchProfile, isAuthConfigured, type Profile } from "@/services/userAuth";

interface AuthValue {
  /** false until the stored session has been checked in the browser. */
  ready: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  setProfile: (p: Profile) => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export const displayName = (user: User | null, profile: Profile | null) =>
  profile?.full_name?.trim() ||
  (user?.user_metadata?.["full_name"] as string | undefined)?.trim() ||
  user?.email?.split("@")[0] ||
  "";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const user = session?.user ?? null;

  useEffect(() => {
    if (!isAuthConfigured()) {
      setReady(true);
      return;
    }
    const db = authDb();
    db.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = db.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  const metaName = (user?.user_metadata?.["full_name"] as string | undefined) ?? "";

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    try {
      setProfile(await fetchProfile(userId, metaName));
    } catch {
      /* profile table not set up yet; the account still works */
    }
  }, [userId, metaName]);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      return;
    }
    void refreshProfile();
  }, [userId, refreshProfile]);

  const signOut = useCallback(async () => {
    await authDb().auth.signOut();
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ ready, session, user, profile, setProfile, refreshProfile, signOut }),
    [ready, session, user, profile, refreshProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

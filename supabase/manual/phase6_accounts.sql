-- =====================================================================
-- JobsScope - Phase 6: user accounts (profile + saved jobs)
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing. Admin access is NOT affected:
-- only people listed in admin_users can manage jobs/companies.
-- =====================================================================

-- 1) One profile per signed-in user
CREATE TABLE IF NOT EXISTS public.profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 80),
  headline    text NOT NULL DEFAULT '' CHECK (char_length(headline) <= 80),
  experience  text NOT NULL DEFAULT '' CHECK (char_length(experience) <= 40),
  location    text NOT NULL DEFAULT '' CHECK (char_length(location) <= 80),
  skills      text[] NOT NULL DEFAULT '{}' CHECK (cardinality(skills) <= 30),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles: read own" ON public.profiles;
CREATE POLICY "profiles: read own" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid());
DROP POLICY IF EXISTS "profiles: insert own" ON public.profiles;
CREATE POLICY "profiles: insert own" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "profiles: update own" ON public.profiles;
CREATE POLICY "profiles: update own" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

REVOKE ALL ON public.profiles FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

-- keep updated_at fresh
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
DROP TRIGGER IF EXISTS profiles_touch ON public.profiles;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- create the profile automatically when someone signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''), 80))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
-- only the trigger may run it
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- profiles for anyone who already has an account (e.g. the admin)
INSERT INTO public.profiles (id, full_name)
SELECT id, left(coalesce(raw_user_meta_data->>'full_name', ''), 80) FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- 2) Saved jobs, per user
CREATE TABLE IF NOT EXISTS public.saved_jobs (
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id      text NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, job_id)
);
CREATE INDEX IF NOT EXISTS saved_jobs_user_idx ON public.saved_jobs (user_id, created_at DESC);
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "saved_jobs: read own" ON public.saved_jobs;
CREATE POLICY "saved_jobs: read own" ON public.saved_jobs
  FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "saved_jobs: add own" ON public.saved_jobs;
CREATE POLICY "saved_jobs: add own" ON public.saved_jobs
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "saved_jobs: remove own" ON public.saved_jobs;
CREATE POLICY "saved_jobs: remove own" ON public.saved_jobs
  FOR DELETE TO authenticated USING (user_id = auth.uid());

REVOKE ALL ON public.saved_jobs FROM anon;
GRANT SELECT, INSERT, DELETE ON public.saved_jobs TO authenticated;

-- 3) Check: both tables should be listed with rls = true
SELECT tablename, rowsecurity AS rls FROM pg_tables
WHERE schemaname = 'public' AND tablename IN ('profiles', 'saved_jobs');

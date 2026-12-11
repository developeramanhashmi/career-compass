-- =====================================================================
-- JobsScope - Phase 3: admin access
-- Run ONCE in the JobsScope Supabase project (SQL Editor -> New query -> Run),
-- AFTER phase2_jobsscope.sql.
--
-- Only users listed in public.admin_users can add / edit / delete
-- jobs and companies. Website visitors stay read-only.
-- =====================================================================

-- ---------- Admin list ----------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_users FROM anon, authenticated;
GRANT SELECT ON public.admin_users TO authenticated;

DROP POLICY IF EXISTS "Users can see their own admin row" ON public.admin_users;
CREATE POLICY "Users can see their own admin row" ON public.admin_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- ---------- is_admin() helper ----------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ---------- Admin permissions on companies and jobs ----------
GRANT INSERT, UPDATE, DELETE ON public.companies, public.jobs TO authenticated;

-- Admins see everything (including expired / removed / hidden)
DROP POLICY IF EXISTS "Admins read all companies" ON public.companies;
CREATE POLICY "Admins read all companies" ON public.companies
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admins read all jobs" ON public.jobs;
CREATE POLICY "Admins read all jobs" ON public.jobs
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admins insert companies" ON public.companies;
CREATE POLICY "Admins insert companies" ON public.companies
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update companies" ON public.companies;
CREATE POLICY "Admins update companies" ON public.companies
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete companies" ON public.companies;
CREATE POLICY "Admins delete companies" ON public.companies
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admins insert jobs" ON public.jobs;
CREATE POLICY "Admins insert jobs" ON public.jobs
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update jobs" ON public.jobs;
CREATE POLICY "Admins update jobs" ON public.jobs
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete jobs" ON public.jobs;
CREATE POLICY "Admins delete jobs" ON public.jobs
  FOR DELETE TO authenticated USING (public.is_admin());

-- =====================================================================
-- Make YOURSELF admin.
-- 1) First create your login: Authentication -> Users -> Add user -> Create new user
--    (enter email + password, tick "Auto Confirm User").
-- 2) Replace the email below with that email, then run just this part:
-- =====================================================================
-- INSERT INTO public.admin_users (user_id)
-- SELECT id FROM auth.users WHERE email = 'your-email@example.com'
-- ON CONFLICT DO NOTHING;
--
-- Check:
-- SELECT u.email FROM public.admin_users a JOIN auth.users u ON u.id = a.user_id;

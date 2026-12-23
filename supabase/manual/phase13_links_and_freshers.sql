-- =====================================================================
-- JobsScope - Phase 13: broken apply-link checker + better fresher tagging
-- Run ONCE after deploying the Edge Function "check-job-links":
--   Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Does NOT delete anything.
--
-- What it adds:
--   * 3 columns on jobs: when the apply link was last opened, its result,
--     and how many checks in a row found it broken
--   * link_check_runs: history of every link check (admins can read)
--   * a schedule: every day at 08:00 and 20:00 India time
--   * re-tags existing crawled jobs whose title clearly says Intern /
--     Fresher / Graduate / Trainee, so they show on the fresher and
--     internship pages right away (jobs you added by hand are not touched)
-- =====================================================================

-- ---------- 1. Link check columns ----------
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS link_checked_at timestamptz;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS link_status text;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS link_fail_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_link_status_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_link_status_check
  CHECK (link_status IS NULL OR link_status IN ('ok', 'broken', 'unknown'));

-- The checker picks "live jobs checked longest ago" - this keeps that instant.
CREATE INDEX IF NOT EXISTS jobs_link_checked_idx
  ON public.jobs (link_checked_at NULLS FIRST)
  WHERE status IN ('active', 'closing-soon');

-- ---------- 2. Run history ----------
CREATE TABLE IF NOT EXISTS public.link_check_runs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  started_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  trigger     text NOT NULL DEFAULT 'schedule' CHECK (trigger IN ('manual', 'schedule')),
  status      text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'success', 'failed')),
  checked     integer NOT NULL DEFAULT 0,
  ok          integer NOT NULL DEFAULT 0,
  broken      integer NOT NULL DEFAULT 0,
  hidden      integer NOT NULL DEFAULT 0,
  unknown     integer NOT NULL DEFAULT 0,
  summary     jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX IF NOT EXISTS link_check_runs_started_idx ON public.link_check_runs (started_at DESC);

ALTER TABLE public.link_check_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.link_check_runs FROM anon, authenticated;
GRANT SELECT ON public.link_check_runs TO authenticated;
GRANT ALL ON public.link_check_runs TO service_role;

DROP POLICY IF EXISTS "Admins read link checks" ON public.link_check_runs;
CREATE POLICY "Admins read link checks" ON public.link_check_runs
  FOR SELECT TO authenticated USING (public.is_admin());

-- ---------- 3. Schedule: 02:30 and 14:30 UTC = 08:00 and 20:00 India time ----------
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.unschedule(jobname) FROM cron.job
WHERE jobname IN ('jobsscope-link-check-morning', 'jobsscope-link-check-evening');

SELECT cron.schedule('jobsscope-link-check-morning', '30 2 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/check-job-links',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb, timeout_milliseconds := 150000);
$cron$);
SELECT cron.schedule('jobsscope-link-check-evening', '30 14 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/check-job-links',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb, timeout_milliseconds := 150000);
$cron$);

-- ---------- 4. Better fresher / internship tags for jobs already saved ----------
-- Internships: the title says Intern / Internship.
UPDATE public.jobs
SET experience = 'Internship'
WHERE source <> 'manual'
  AND experience <> 'Internship'
  AND title ~* '\mintern(ship)?\M';

-- Freshers: the title says Fresher / Graduate / Trainee / Apprentice / Entry level /
-- Early career / Campus, and is not a job ABOUT freshers (like "Campus Recruiter").
UPDATE public.jobs
SET experience = 'Fresher'
WHERE source <> 'manual'
  AND experience NOT IN ('Fresher', 'Internship')
  AND title ~* '\m(freshers?|graduates?|new grads?|recent grads?|trainees?|apprentices?|apprenticeship|entry[- ]level|early[- ]careers?|campus|university hire)\M'
  AND title !~* '\m(recruit\w*|talent|manager|lead|senior|sr|head|director|partner|coordinator)\M';

-- ---------- Check ----------
SELECT
  (SELECT count(*) FROM cron.job WHERE jobname LIKE 'jobsscope-link-check-%') AS link_check_schedules,
  (SELECT count(*) FROM public.jobs WHERE experience = 'Fresher'    AND status IN ('active','closing-soon')) AS fresher_jobs,
  (SELECT count(*) FROM public.jobs WHERE experience = 'Internship' AND status IN ('active','closing-soon')) AS internship_jobs;

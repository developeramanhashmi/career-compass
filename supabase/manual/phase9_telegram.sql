-- =====================================================================
-- JobsScope - Phase 9: automatic Telegram channel posts
-- Run ONCE after deploying the Edge Function "telegram-post":
--   Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Does NOT delete anything.
--
-- What it adds:
--   * telegram_posted_jobs: which jobs were already posted (never twice)
--   * telegram_posts: history of every post (admins can read)
--   * a schedule: 07:30, 13:00 and 19:00 India time
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.telegram_posted_jobs (
  job_id    text PRIMARY KEY REFERENCES public.jobs(id) ON DELETE CASCADE,
  posted_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.telegram_posts (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  posted_at  timestamptz NOT NULL DEFAULT now(),
  trigger    text NOT NULL DEFAULT 'schedule' CHECK (trigger IN ('manual', 'schedule')),
  status     text NOT NULL CHECK (status IN ('sent', 'failed')),
  job_count  integer NOT NULL DEFAULT 0,
  message_id bigint,
  error      text
);
CREATE INDEX IF NOT EXISTS telegram_posts_posted_at_idx ON public.telegram_posts (posted_at DESC);

ALTER TABLE public.telegram_posted_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.telegram_posted_jobs FROM anon, authenticated;
REVOKE ALL ON public.telegram_posts FROM anon, authenticated;
GRANT SELECT ON public.telegram_posts TO authenticated;
GRANT ALL ON public.telegram_posted_jobs, public.telegram_posts TO service_role;

DROP POLICY IF EXISTS "Admins read telegram posts" ON public.telegram_posts;
CREATE POLICY "Admins read telegram posts" ON public.telegram_posts
  FOR SELECT TO authenticated USING (public.is_admin());

-- Schedule: 02:00, 07:30 and 13:30 UTC = 07:30, 13:00, 19:00 India time
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.unschedule(jobname) FROM cron.job
WHERE jobname IN ('jobsscope-telegram-morning', 'jobsscope-telegram-noon', 'jobsscope-telegram-evening');

SELECT cron.schedule('jobsscope-telegram-morning', '0 2 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/telegram-post',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb, timeout_milliseconds := 30000);
$cron$);
SELECT cron.schedule('jobsscope-telegram-noon', '30 7 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/telegram-post',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb, timeout_milliseconds := 30000);
$cron$);
SELECT cron.schedule('jobsscope-telegram-evening', '30 13 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/telegram-post',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb, timeout_milliseconds := 30000);
$cron$);

-- Check: should show 3 schedules
SELECT jobname, schedule FROM cron.job WHERE jobname LIKE 'jobsscope-telegram-%' ORDER BY 1;

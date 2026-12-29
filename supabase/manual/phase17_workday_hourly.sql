-- JobsScope Phase 17: gentler, more frequent Workday crawl
-- Run once in Supabase -> SQL Editor AFTER deploying the new crawl-jobs function.
-- Deletes nothing. Safe to run again.
--
-- Why: Workday was answering "429 - too many requests" for 13 companies.
-- The new crawler asks more slowly and does fewer companies per run, so it
-- now runs every hour (instead of every 3 hours) to still cover all of them daily.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.unschedule('jobsscope-workday-crawl')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'jobsscope-workday-crawl');

SELECT cron.schedule(
  'jobsscope-workday-crawl',
  '15 * * * *',
  $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/crawl-jobs',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "schedule", "group": "workday"}'::jsonb,
    timeout_milliseconds := 150000
  );
  $cron$
);

-- Coursera moved its careers site off the public Greenhouse board (404).
-- Stop crawling it; its company page stays.
UPDATE public.companies SET crawl_enabled = false WHERE ats_provider = 'greenhouse' AND ats_board = 'coursera';

-- Check: should show '15 * * * *'
SELECT jobname, schedule, active FROM cron.job WHERE jobname = 'jobsscope-workday-crawl';

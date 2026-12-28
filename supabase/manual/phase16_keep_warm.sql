-- JobsScope Phase 16: keep the website fast (keep-warm pings)
-- Every 5 minutes Supabase opens the main public pages once, so Vercel's
-- cache always holds a fresh copy and the first visitor never waits for a
-- "cold" page. Uses pg_cron + pg_net (already used by the crawler).
-- Deletes nothing and is safe to run again. To stop it later:
--   SELECT cron.unschedule('jobsscope-keep-warm');

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.unschedule(jobname) FROM cron.job WHERE jobname = 'jobsscope-keep-warm';

SELECT cron.schedule('jobsscope-keep-warm', '*/5 * * * *', $cron$
  SELECT net.http_get(url := u, timeout_milliseconds := 20000)
  FROM unnest(ARRAY[
    'https://jobsscope.in/',
    'https://jobsscope.in/jobs',
    'https://jobsscope.in/companies',
    'https://jobsscope.in/colleges',
    'https://jobsscope.in/for-colleges',
    'https://jobsscope.in/campus-ambassador',
    'https://jobsscope.in/tools/resume-checker',
    'https://jobsscope.in/jobs/role/fresher',
    'https://jobsscope.in/jobs/role/internship'
  ]) AS u;
$cron$);

-- Every approved college page too (picked up automatically when you approve one).
SELECT cron.unschedule(jobname) FROM cron.job WHERE jobname = 'jobsscope-keep-warm-colleges';

SELECT cron.schedule('jobsscope-keep-warm-colleges', '*/10 * * * *', $cron$
  SELECT net.http_get(url := 'https://jobsscope.in/colleges/' || slug, timeout_milliseconds := 20000)
  FROM public.college_pages
  WHERE status = 'approved';
$cron$);

-- Check: should list both jobs
SELECT jobname, schedule, active FROM cron.job WHERE jobname LIKE 'jobsscope-keep-warm%';

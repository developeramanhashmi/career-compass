-- JobsScope Phase 11: Featured (paid) jobs
-- Run once in Supabase > SQL Editor. Safe to run again. Deletes nothing.
--
-- Adds one column: jobs.featured_until.
--   * A job is "featured" while featured_until is in the future.
--   * Featured jobs show first on /jobs, the homepage and company pages,
--     with a "Featured" label. When the date passes they go back to normal
--     automatically; nothing else changes.
-- Admins set or remove it from Admin > Jobs (star button).

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS featured_until timestamptz;

CREATE INDEX IF NOT EXISTS jobs_featured_until_idx
  ON public.jobs (featured_until)
  WHERE featured_until IS NOT NULL;

-- Check: should return 0 right after running (no job is featured yet).
SELECT count(*) AS featured_now FROM public.jobs WHERE featured_until > now();

-- =====================================================================
-- JobsScope - Phase 4 + 5: automatic jobs from company career boards
-- Run ONCE after phase2_jobsscope.sql and phase3_admin.sql:
--   Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Does NOT delete anything.
--
-- What it adds:
--   * companies: which job board to read (Greenhouse / Lever / Ashby)
--   * jobs: where the job came from, so the crawler can update it
--   * crawl_runs: history of every crawl (admin only)
--   * 15 real companies that publish their jobs openly
--   * daily automatic crawl at 06:00 India time
-- =====================================================================

-- ---------- Companies: job board settings ----------
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS ats_provider      text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS ats_board         text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS crawl_enabled     boolean NOT NULL DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS last_crawled_at   timestamptz;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS last_crawl_status text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS last_crawl_count  integer;

ALTER TABLE public.companies DROP CONSTRAINT IF EXISTS companies_ats_provider_check;
ALTER TABLE public.companies ADD CONSTRAINT companies_ats_provider_check
  CHECK (ats_provider IS NULL OR ats_provider IN ('greenhouse', 'lever', 'ashby'));

ALTER TABLE public.companies DROP CONSTRAINT IF EXISTS companies_ats_board_format;
ALTER TABLE public.companies ADD CONSTRAINT companies_ats_board_format
  CHECK (ats_board IS NULL OR ats_board ~ '^[A-Za-z0-9._-]{1,100}$');

-- ---------- Jobs: where each job came from ----------
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS source      text NOT NULL DEFAULT 'manual';
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS external_id text;

ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_source_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_source_check
  CHECK (source IN ('manual', 'greenhouse', 'lever', 'ashby'));

-- one row per job on each board (manual jobs have no external_id)
ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_source_external_id_key;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_source_external_id_key UNIQUE (source, external_id);

-- ---------- Crawl history (admins can read, only the crawler writes) ----------
CREATE TABLE IF NOT EXISTS public.crawl_runs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trigger     text NOT NULL DEFAULT 'schedule' CHECK (trigger IN ('manual', 'schedule')),
  status      text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'success', 'partial', 'failed')),
  started_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  jobs_found  integer NOT NULL DEFAULT 0,
  jobs_added  integer NOT NULL DEFAULT 0,
  jobs_closed integer NOT NULL DEFAULT 0,
  summary     jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX IF NOT EXISTS crawl_runs_started_at_idx ON public.crawl_runs (started_at DESC);

ALTER TABLE public.crawl_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crawl_runs FROM anon, authenticated;
GRANT SELECT ON public.crawl_runs TO authenticated;
GRANT ALL ON public.crawl_runs TO service_role;

DROP POLICY IF EXISTS "Admins read crawl runs" ON public.crawl_runs;
CREATE POLICY "Admins read crawl runs" ON public.crawl_runs
  FOR SELECT TO authenticated USING (public.is_admin());

-- ---------- 15 companies that publish their jobs openly ----------
-- Only their jobs in India, published in the last 30 days, are imported.
INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  ('groww', 'Groww', 'GW', 'Fintech', 'Investing app for stocks, mutual funds and more, used by millions of Indians.', 'Bengaluru, India', 'https://groww.in', 'https://boards.greenhouse.io/groww', true, false, 'greenhouse', 'groww', true),
  ('cred', 'CRED', 'CR', 'Fintech', 'Members-only platform that rewards people for paying their credit card bills.', 'Bengaluru, India', 'https://cred.club', 'https://jobs.lever.co/cred', true, false, 'lever', 'cred', true),
  ('meesho', 'Meesho', 'ME', 'E-commerce', 'Online marketplace that helps small businesses sell to customers across India.', 'Bengaluru, India', 'https://www.meesho.com', 'https://jobs.lever.co/meesho', true, false, 'lever', 'meesho', true),
  ('paytm', 'Paytm', 'PT', 'Fintech', 'Payments and financial services company behind one of India''s largest payment apps.', 'Noida, India', 'https://paytm.com', 'https://jobs.lever.co/paytm', true, false, 'lever', 'paytm', true),
  ('zeta', 'Zeta', 'ZT', 'Fintech', 'Banking technology company building cloud-native card and payment platforms for banks.', 'Bengaluru, India', 'https://www.zeta.tech', 'https://jobs.lever.co/zeta', true, false, 'lever', 'zeta', true),
  ('fampay', 'FamPay', 'FP', 'Fintech', 'Payments app built for teenagers and young adults in India.', 'Bengaluru, India', 'https://famapp.in', 'https://jobs.lever.co/fampay', true, false, 'lever', 'fampay', true),
  ('mindtickle', 'Mindtickle', 'MT', 'SaaS', 'Sales readiness and enablement software used by revenue teams worldwide.', 'San Francisco, USA & Pune, India', 'https://www.mindtickle.com', 'https://jobs.lever.co/mindtickle', true, false, 'lever', 'mindtickle', true),
  ('inmobi', 'InMobi', 'IM', 'Advertising Technology', 'Mobile advertising and marketing technology company founded in India.', 'Bengaluru, India', 'https://www.inmobi.com', 'https://boards.greenhouse.io/inmobi', true, false, 'greenhouse', 'inmobi', true),
  ('glance', 'Glance', 'GL', 'Consumer Technology', 'Lock-screen content and AI commerce platform, part of the InMobi group.', 'Bengaluru, India', 'https://glance.com', 'https://boards.greenhouse.io/glance', true, false, 'greenhouse', 'glance', true),
  ('druva', 'Druva', 'DR', 'Cloud Software', 'Cloud data protection and backup company with a large engineering team in Pune.', 'Pune, India & California, USA', 'https://www.druva.com', 'https://boards.greenhouse.io/druva', true, false, 'greenhouse', 'druva', true),
  ('atlan', 'Atlan', 'AT', 'Data Software', 'Active metadata platform that helps data teams find, trust and govern data.', 'Remote-first', 'https://atlan.com', 'https://jobs.ashbyhq.com/atlan', true, false, 'ashby', 'atlan', true),
  ('stripe', 'Stripe', 'ST', 'Fintech', 'Financial infrastructure for the internet, with an engineering and business team in India.', 'San Francisco, USA & Dublin, Ireland', 'https://stripe.com', 'https://stripe.com/jobs', true, false, 'greenhouse', 'stripe', true),
  ('databricks', 'Databricks', 'DB', 'Data & AI', 'Data and AI company behind the lakehouse platform, with a growing Bengaluru team.', 'San Francisco, USA', 'https://www.databricks.com', 'https://www.databricks.com/company/careers', true, false, 'greenhouse', 'databricks', true),
  ('rubrik', 'Rubrik', 'RB', 'Cybersecurity', 'Data security company with a large engineering centre in Bengaluru.', 'Palo Alto, USA', 'https://www.rubrik.com', 'https://www.rubrik.com/company/careers', true, false, 'greenhouse', 'rubrik', true),
  ('coinbase', 'Coinbase', 'CB', 'Crypto', 'Cryptocurrency exchange and platform, hiring remote roles in India.', 'Remote-first', 'https://www.coinbase.com', 'https://www.coinbase.com/careers', true, false, 'greenhouse', 'coinbase', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  crawl_enabled = EXCLUDED.crawl_enabled;

-- ---------- Daily automatic crawl (06:00 India time = 00:30 UTC) ----------
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

DO $$
BEGIN
  PERFORM cron.unschedule('jobsscope-daily-crawl');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'jobsscope-daily-crawl',
  '30 0 * * *',
  $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/crawl-jobs',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "schedule"}'::jsonb,
    timeout_milliseconds := 150000
  );
  $cron$
);

-- Check: should show 15 companies with crawling on, and 1 scheduled job
SELECT
  (SELECT count(*) FROM public.companies WHERE crawl_enabled) AS crawl_companies,
  (SELECT count(*) FROM cron.job WHERE jobname = 'jobsscope-daily-crawl') AS daily_schedule;

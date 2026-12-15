-- =====================================================================
-- JobsScope - Phase 7: Workday career sites + 21 big companies
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing. The daily 6:00 AM crawl is unchanged.
-- Needs the new crawl-jobs Edge Function (with Workday) deployed.
-- Every site was checked live on 15 Dec 2026 and had fresh India jobs
-- (about 1,300 in total).
-- =====================================================================

-- 1. Allow Workday as a job source
ALTER TABLE public.companies DROP CONSTRAINT IF EXISTS companies_ats_provider_check;
ALTER TABLE public.companies ADD CONSTRAINT companies_ats_provider_check
  CHECK (ats_provider IS NULL OR ats_provider IN ('greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workday'));

ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_source_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_source_check
  CHECK (source IN ('manual', 'greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workday'));

-- 2. Crawl history remembers which group ran ("boards" or "workday")
ALTER TABLE public.crawl_runs ADD COLUMN IF NOT EXISTS crawl_group text NOT NULL DEFAULT 'boards';
CREATE INDEX IF NOT EXISTS crawl_runs_group_started_idx ON public.crawl_runs (crawl_group, started_at DESC);

-- 3. 21 companies on Workday (board = tenant.wdN.SiteName)
INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  ('nvidia', 'NVIDIA', 'NV', 'Semiconductors & AI', 'Maker of GPUs and AI computing platforms, with large engineering centres in Bengaluru, Hyderabad and Pune.', 'Santa Clara, USA', 'https://www.nvidia.com', 'https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite', true, false, 'workday', 'nvidia.wd5.NVIDIAExternalCareerSite', true),
  ('salesforce', 'Salesforce', 'SF', 'Enterprise Software', 'CRM and AI cloud company with one of its biggest teams in Hyderabad and Bengaluru.', 'San Francisco, USA', 'https://www.salesforce.com', 'https://salesforce.wd12.myworkdayjobs.com/External_Career_Site', true, false, 'workday', 'salesforce.wd12.External_Career_Site', true),
  ('adobe', 'Adobe', 'AD', 'Creative Software', 'Creates design, document and digital experience software, with large offices in Noida and Bengaluru.', 'San Jose, USA', 'https://www.adobe.com', 'https://adobe.wd5.myworkdayjobs.com/external_experienced', true, false, 'workday', 'adobe.wd5.external_experienced', true),
  ('workday', 'Workday', 'WD', 'Enterprise Software', 'HR and finance cloud software company with a development centre in Pune.', 'Pleasanton, USA', 'https://www.workday.com', 'https://workday.wd5.myworkdayjobs.com/Workday', true, false, 'workday', 'workday.wd5.Workday', true),
  ('citi', 'Citi', 'CT', 'Banking', 'Global bank with large technology and operations teams in Pune, Chennai, Mumbai and Bengaluru.', 'New York, USA', 'https://www.citigroup.com', 'https://citi.wd5.myworkdayjobs.com/2', true, false, 'workday', 'citi.wd5.2', true),
  ('cadence', 'Cadence', 'CD', 'Semiconductors', 'Chip design software and hardware company with R&D centres in Noida and Bengaluru.', 'San Jose, USA', 'https://www.cadence.com', 'https://cadence.wd1.myworkdayjobs.com/External_Careers', true, false, 'workday', 'cadence.wd1.External_Careers', true),
  ('pfizer', 'Pfizer', 'PF', 'Pharmaceuticals', 'Global pharmaceutical company with teams in Mumbai and Chennai.', 'New York, USA', 'https://www.pfizer.com', 'https://pfizer.wd1.myworkdayjobs.com/PfizerCareers', true, false, 'workday', 'pfizer.wd1.PfizerCareers', true),
  ('target', 'Target', 'TG', 'Retail', 'US retailer whose Target in India centre in Bengaluru runs technology, data and operations.', 'Minneapolis, USA', 'https://corporate.target.com', 'https://target.wd5.myworkdayjobs.com/targetcareers', true, false, 'workday', 'target.wd5.targetcareers', true),
  ('morgan-stanley', 'Morgan Stanley', 'MS', 'Financial Services', 'Investment bank with large technology and finance teams in Mumbai and Bengaluru.', 'New York, USA', 'https://www.morganstanley.com', 'https://ms.wd5.myworkdayjobs.com/External', true, false, 'workday', 'ms.wd5.External', true),
  ('philips', 'Philips', 'PH', 'Health Technology', 'Health technology company with an innovation campus in Bengaluru and offices in Pune.', 'Amsterdam, Netherlands', 'https://www.philips.com', 'https://philips.wd3.myworkdayjobs.com/jobs-and-careers', true, false, 'workday', 'philips.wd3.jobs-and-careers', true),
  ('visa', 'Visa', 'VS', 'Payments', 'Global payments network with technology centres in Bengaluru.', 'San Francisco, USA', 'https://www.visa.com', 'https://visa.wd5.myworkdayjobs.com/Visa', true, false, 'workday', 'visa.wd5.Visa', true),
  ('novartis', 'Novartis', 'NO', 'Pharmaceuticals', 'Pharmaceutical company with a large global capability centre in Hyderabad.', 'Basel, Switzerland', 'https://www.novartis.com', 'https://novartis.wd3.myworkdayjobs.com/Novartis_Careers', true, false, 'workday', 'novartis.wd3.Novartis_Careers', true),
  ('unilever', 'Unilever', 'UL', 'Consumer Goods', 'Consumer goods company (Hindustan Unilever in India) hiring across functions.', 'London, UK', 'https://www.unilever.com', 'https://unilever.wd3.myworkdayjobs.com/Unilever_Experienced_Professionals', true, false, 'workday', 'unilever.wd3.Unilever_Experienced_Professionals', true),
  ('shell', 'Shell', 'SH', 'Energy', 'Energy company with technology and business centres in Bengaluru and Chennai.', 'London, UK', 'https://www.shell.com', 'https://shell.wd3.myworkdayjobs.com/ShellCareers', true, false, 'workday', 'shell.wd3.ShellCareers', true),
  ('state-street', 'State Street', 'SS', 'Financial Services', 'Asset management and custody bank with large teams in Bengaluru and Hyderabad.', 'Boston, USA', 'https://www.statestreet.com', 'https://statestreet.wd1.myworkdayjobs.com/Global', true, false, 'workday', 'statestreet.wd1.Global', true),
  ('guidewire', 'Guidewire', 'GW', 'Insurance Software', 'Software for insurance companies, with a development centre in Bengaluru.', 'San Mateo, USA', 'https://www.guidewire.com', 'https://guidewire.wd5.myworkdayjobs.com/External', true, false, 'workday', 'guidewire.wd5.External', true),
  ('kla', 'KLA', 'KL', 'Semiconductors', 'Semiconductor equipment company with R&D teams in Chennai and Bengaluru.', 'Milpitas, USA', 'https://www.kla.com', 'https://kla.wd1.myworkdayjobs.com/Search', true, false, 'workday', 'kla.wd1.Search', true),
  ('gartner', 'Gartner', 'GT', 'Research & Advisory', 'Research and advisory company with large offices in Gurugram.', 'Stamford, USA', 'https://www.gartner.com', 'https://gartner.wd5.myworkdayjobs.com/EXT', true, false, 'workday', 'gartner.wd5.EXT', true),
  ('thomson-reuters', 'Thomson Reuters', 'TR', 'Information Services', 'News, legal and tax information company with technology centres in Bengaluru and Hyderabad.', 'Toronto, Canada', 'https://www.thomsonreuters.com', 'https://thomsonreuters.wd5.myworkdayjobs.com/External_Career_Site', true, false, 'workday', 'thomsonreuters.wd5.External_Career_Site', true),
  ('equinix', 'Equinix', 'EQ', 'Data Centres', 'Data centre and interconnection company with sites in Mumbai and an office in Bengaluru.', 'Redwood City, USA', 'https://www.equinix.com', 'https://equinix.wd1.myworkdayjobs.com/External', true, false, 'workday', 'equinix.wd1.External', true),
  ('analog-devices', 'Analog Devices', 'AN', 'Semiconductors', 'Semiconductor company with design centres in Bengaluru and Hyderabad.', 'Wilmington, USA', 'https://www.analog.com', 'https://analogdevices.wd1.myworkdayjobs.com/External', true, false, 'workday', 'analogdevices.wd1.External', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  career_page   = EXCLUDED.career_page,
  crawl_enabled = EXCLUDED.crawl_enabled,
  is_demo       = false,
  is_active     = true;

-- 4. Workday crawl every 3 hours (each run reads as many Workday companies as
--    fit in ~2 minutes, longest-waiting first, so all of them are covered daily)
SELECT cron.unschedule('jobsscope-workday-crawl')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'jobsscope-workday-crawl');

SELECT cron.schedule(
  'jobsscope-workday-crawl',
  '15 */3 * * *',
  $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/crawl-jobs',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "schedule", "group": "workday"}'::jsonb,
    timeout_milliseconds := 150000
  );
  $cron$
);

-- Check: companies per job source (workday should show 21)
SELECT ats_provider, count(*) FROM public.companies WHERE crawl_enabled GROUP BY ats_provider ORDER BY 1;

-- =====================================================================
-- JobsScope - Phase 20: social links setting + 26 more companies
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing.
--
-- 1. site_settings: Instagram / Facebook / LinkedIn / X / YouTube links that
--    you edit in Admin -> Settings. Anyone can read them (they're public
--    links on the website); only admins can change them.
-- 2. 26 companies. Every board was checked live on 1 Jan 2027 and had India
--    jobs posted in the last 30 days. Uses the existing Greenhouse, Lever,
--    Ashby and SmartRecruiters crawlers - no Workday, so no rate-limit trouble.
-- 3. One more morning catch-up crawl at 09:00 India time, so the bigger list
--    still finishes every day.
-- =====================================================================

-- ---------- 1. Site settings ----------
CREATE TABLE IF NOT EXISTS public.site_settings (
  key        text PRIMARY KEY,
  value      text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT site_settings_value_https CHECK (value = '' OR value ~ '^https://')
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_settings TO authenticated;

DROP POLICY IF EXISTS "Anyone can read site settings" ON public.site_settings;
CREATE POLICY "Anyone can read site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can add site settings" ON public.site_settings;
CREATE POLICY "Admins can add site settings" ON public.site_settings
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can change site settings" ON public.site_settings;
CREATE POLICY "Admins can change site settings" ON public.site_settings
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO public.site_settings (key, value) VALUES
  ('social_instagram', ''),
  ('social_facebook', ''),
  ('social_linkedin', ''),
  ('social_x', ''),
  ('social_youtube', '')
ON CONFLICT (key) DO NOTHING;

-- ---------- 2. More companies ----------
INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  -- Greenhouse
  ('cloudflare', 'Cloudflare', 'CF', 'Cybersecurity', 'Global network and security company with a large engineering office in Bengaluru.', 'San Francisco, USA', 'https://www.cloudflare.com', 'https://job-boards.greenhouse.io/cloudflare', true, false, 'greenhouse', 'cloudflare', true),
  ('braze', 'Braze', 'BZ', 'Marketing Technology', 'Customer engagement platform with a growing team in Pune.', 'New York, USA', 'https://www.braze.com', 'https://job-boards.greenhouse.io/braze', true, false, 'greenhouse', 'braze', true),
  ('scopely', 'Scopely', 'SC', 'Gaming', 'Mobile games company (Monopoly GO!, Stumble Guys) with a studio in Bengaluru.', 'Culver City, USA', 'https://www.scopely.com', 'https://job-boards.greenhouse.io/scopely', true, false, 'greenhouse', 'scopely', true),
  ('onetrust', 'OneTrust', 'OT', 'Enterprise Software', 'Privacy, data and AI governance software with a large team in Bengaluru.', 'Atlanta, USA', 'https://www.onetrust.com', 'https://job-boards.greenhouse.io/onetrust', true, false, 'greenhouse', 'onetrust', true),
  ('jazzx-ai', 'JazzX AI', 'JX', 'Artificial Intelligence', 'Enterprise AI company with engineering, product and lending-operations teams in Bengaluru.', 'Los Altos, USA', 'https://www.jazzx.ai', 'https://job-boards.greenhouse.io/jazzx-ai', true, false, 'greenhouse', 'jazzx-ai', true),
  ('veeam', 'Veeam Software', 'VE', 'Data Protection', 'Backup and data-resilience software company with a large R&D centre in Bengaluru.', 'Seattle, USA', 'https://www.veeam.com', 'https://job-boards.eu.greenhouse.io/veeamsoftware', true, false, 'greenhouse', 'veeamsoftware', true),
  ('cognite', 'Cognite', 'CG', 'Industrial Software', 'Industrial data and AI platform with an engineering hub in Bengaluru.', 'Oslo, Norway', 'https://www.cognite.com', 'https://job-boards.eu.greenhouse.io/cognite', true, false, 'greenhouse', 'cognite', true),
  ('neuraflash', 'NeuraFlash', 'NF', 'IT Consulting', 'Salesforce and AWS AI consultancy (part of Accenture) hiring remotely across major Indian cities.', 'Burlington, USA', 'https://www.neuraflash.com', 'https://job-boards.greenhouse.io/neuraflash', true, false, 'greenhouse', 'neuraflash', true),
  ('tide', 'Tide', 'TD', 'Financial Technology', 'Business banking platform for small businesses, with a large team in Hyderabad.', 'London, UK', 'https://www.tide.co', 'https://job-boards.greenhouse.io/tide', true, false, 'greenhouse', 'tide', true),
  ('roboyo', 'Roboyo', 'RB', 'IT Consulting', 'Intelligent automation and applied AI consultancy with teams in Hyderabad and Pune.', 'Nuremberg, Germany', 'https://roboyo.ai', 'https://job-boards.eu.greenhouse.io/roboyo', true, false, 'greenhouse', 'roboyo', true),
  -- Lever
  ('everbridge', 'Everbridge', 'EV', 'Enterprise Software', 'Critical event management software with an engineering team in Bengaluru.', 'Burlington, USA', 'https://www.everbridge.com', 'https://jobs.lever.co/everbridge', true, false, 'lever', 'everbridge', true),
  -- Ashby
  ('atlys', 'Atlys', 'AT', 'Travel Technology', 'Online visa application platform, building its product and operations teams in India.', 'Bengaluru, India', 'https://www.atlys.com', 'https://jobs.ashbyhq.com/atlys', true, false, 'ashby', 'atlys', true),
  ('kaigentic', 'kAIgentic', 'KA', 'Artificial Intelligence', 'Enterprise AI platform company with its engineering centre in Bengaluru.', 'Singapore', 'https://kaigentic.com', 'https://jobs.ashbyhq.com/kaigentic', true, false, 'ashby', 'kaigentic', true),
  ('certifyos', 'CertifyOS', 'CO', 'Healthcare Technology', 'Healthcare provider credentialing platform with remote teams in Bengaluru and Pune.', 'New York, USA', 'https://www.certifyos.com', 'https://jobs.ashbyhq.com/certifyos', true, false, 'ashby', 'certifyos', true),
  ('span', 'SPAN', 'SP', 'Clean Energy', 'Home electrification company with a software engineering team in Bengaluru.', 'San Francisco, USA', 'https://www.span.io', 'https://jobs.ashbyhq.com/span', true, false, 'ashby', 'span', true),
  ('bolna', 'Bolna AI', 'BO', 'Artificial Intelligence', 'Voice AI infrastructure startup built for India, based in Bengaluru.', 'Bengaluru, India', 'https://www.bolna.ai', 'https://jobs.ashbyhq.com/bolna', true, false, 'ashby', 'bolna', true),
  -- SmartRecruiters
  ('assystem', 'Assystem', 'AS', 'Engineering & Infrastructure', 'Engineering and infrastructure consultancy with 1,500+ engineers across eight Indian offices.', 'Courbevoie, France', 'https://www.assystem.com', 'https://jobs.smartrecruiters.com/assystem', true, false, 'smartrecruiters', 'assystem', true),
  ('nagarro', 'Nagarro', 'NG', 'IT Services', 'Digital engineering company with large teams in Gurugram, Bengaluru, Hyderabad, Pune and remote.', 'Munich, Germany', 'https://www.nagarro.com', 'https://jobs.smartrecruiters.com/Nagarro1', true, false, 'smartrecruiters', 'Nagarro1', true),
  ('t-systems-india', 'T-Systems ICT India', 'TS', 'IT Services', 'Deutsche Telekom''s IT services arm in India, based in Pune and Bengaluru.', 'Pune, India', 'https://www.t-systems.com/in', 'https://jobs.smartrecruiters.com/T-SystemsICTIndiaPvtLtd1', true, false, 'smartrecruiters', 'T-SystemsICTIndiaPvtLtd1', true),
  ('hitachi-solutions', 'Hitachi Solutions', 'HS', 'IT Consulting', 'Microsoft Dynamics and cloud consultancy with teams in Chennai, Pune and Bengaluru.', 'Tokyo, Japan', 'https://global.hitachi-solutions.com', 'https://jobs.smartrecruiters.com/hitachisolutions', true, false, 'smartrecruiters', 'hitachisolutions', true),
  ('tietoevry', 'Tietoevry', 'TE', 'IT Services', 'Nordic IT services and software company with a large delivery centre in Pune.', 'Espoo, Finland', 'https://www.tietoevry.com', 'https://jobs.smartrecruiters.com/tieto2', true, false, 'smartrecruiters', 'tieto2', true),
  ('nemetschek', 'Nemetschek Group', 'NM', 'Construction Software', 'Software for architects, engineers and builders, with a team in Bengaluru.', 'Munich, Germany', 'https://www.nemetschek.com', 'https://jobs.smartrecruiters.com/nemetschekse2', true, false, 'smartrecruiters', 'nemetschekse2', true),
  ('metro-makro', 'METRO / MAKRO', 'ME', 'Retail Technology', 'Wholesale group METRO''s technology and services hub in Pune.', 'Düsseldorf, Germany', 'https://www.metroag.de', 'https://jobs.smartrecruiters.com/METROMAKRO', true, false, 'smartrecruiters', 'METROMAKRO', true),
  ('avaloq', 'Avaloq', 'AV', 'Financial Technology', 'Banking and wealth-management software company with operations in Pune and Chennai.', 'Zurich, Switzerland', 'https://www.avaloq.com', 'https://jobs.smartrecruiters.com/Avaloq1', true, false, 'smartrecruiters', 'Avaloq1', true),
  ('betsol', 'BETSOL', 'BE', 'IT Services', 'Cloud, data and software engineering company with offices in Bengaluru and Pune.', 'Broomfield, USA', 'https://www.betsol.com', 'https://jobs.smartrecruiters.com/BETSOL', true, false, 'smartrecruiters', 'BETSOL', true),
  ('assent', 'Assent', 'AE', 'Enterprise Software', 'Supply-chain sustainability software company with an office in Pune.', 'Ottawa, Canada', 'https://www.assent.com', 'https://jobs.smartrecruiters.com/Assent', true, false, 'smartrecruiters', 'Assent', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  crawl_enabled = EXCLUDED.crawl_enabled,
  is_active     = true;

-- ---------- 3. 09:00 India time catch-up (03:30 UTC) ----------
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.unschedule(jobname) FROM cron.job WHERE jobname = 'jobsscope-boards-catchup-3';

SELECT cron.schedule('jobsscope-boards-catchup-3', '30 3 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/crawl-jobs',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "schedule", "group": "boards"}'::jsonb,
    timeout_milliseconds := 150000);
$cron$);

-- Check 1: the five social link rows
SELECT key, value FROM public.site_settings ORDER BY key;
-- Check 2: companies with automatic jobs on, by job board
SELECT ats_provider, count(*) FROM public.companies WHERE crawl_enabled GROUP BY ats_provider ORDER BY 1;

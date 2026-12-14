-- =====================================================================
-- JobsScope - Phase 6b: 11 more companies
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing and does not change the daily schedule.
-- Every board was checked live on 14 Dec 2026 and had fresh India jobs.
-- Needs the SmartRecruiters crawler (Phase 5c) already deployed - no new code.
-- =====================================================================

INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  ('openai', 'OpenAI', 'OA', 'Artificial Intelligence', 'AI research and product company behind ChatGPT, now hiring for its India team.', 'San Francisco, USA', 'https://openai.com', 'https://jobs.ashbyhq.com/openai', true, false, 'ashby', 'openai', true),
  ('elevenlabs', 'ElevenLabs', 'XI', 'Artificial Intelligence', 'AI voice and audio company with team members across India.', 'London, UK & New York, USA', 'https://elevenlabs.io', 'https://jobs.ashbyhq.com/elevenlabs', true, false, 'ashby', 'elevenlabs', true),
  ('clickhouse', 'ClickHouse', 'CH', 'Databases', 'Company behind the open-source ClickHouse analytics database.', 'San Francisco, USA', 'https://clickhouse.com', 'https://jobs.ashbyhq.com/clickhouse', true, false, 'ashby', 'clickhouse', true),
  ('composio', 'Composio', 'CP', 'Artificial Intelligence', 'Developer platform that connects AI agents to apps, with an engineering team in Bengaluru.', 'San Francisco, USA & Bengaluru, India', 'https://composio.dev', 'https://jobs.ashbyhq.com/composio', true, false, 'ashby', 'composio', true),
  ('deliveroo', 'Deliveroo', 'DR', 'Food Delivery', 'Online food delivery company with a large technology centre in Hyderabad.', 'London, UK', 'https://deliveroo.co.uk', 'https://boards.greenhouse.io/deliveroo', true, false, 'greenhouse', 'deliveroo', true),
  ('sentinelone', 'SentinelOne', 'S1', 'Cybersecurity', 'AI-powered cybersecurity company with offices in Bengaluru.', 'Mountain View, USA', 'https://www.sentinelone.com', 'https://boards.greenhouse.io/sentinellabs', true, false, 'greenhouse', 'sentinellabs', true),
  ('appian', 'Appian', 'AP', 'Enterprise Software', 'Low-code automation platform with a growing team in Chennai.', 'McLean, USA', 'https://appian.com', 'https://boards.greenhouse.io/appian', true, false, 'greenhouse', 'appian', true),
  ('coursera', 'Coursera', 'CS', 'Education Technology', 'Online learning platform with an office in Bengaluru.', 'Mountain View, USA', 'https://www.coursera.org', 'https://boards.greenhouse.io/coursera', true, false, 'greenhouse', 'coursera', true),
  ('100ms', '100ms', '1H', 'Developer Tools', 'Live video and audio infrastructure company founded in Bengaluru.', 'Bengaluru, India', 'https://www.100ms.live', 'https://jobs.lever.co/100ms', true, false, 'lever', '100ms', true),
  ('sgs', 'SGS', 'SG', 'Testing & Inspection', 'Global testing, inspection and certification company with labs across India.', 'Geneva, Switzerland', 'https://www.sgs.com', 'https://jobs.smartrecruiters.com/SGS', true, false, 'smartrecruiters', 'SGS', true),
  ('grab', 'Grab', 'GR', 'Super App', 'Southeast Asian super app with a large engineering centre in Bengaluru.', 'Singapore', 'https://www.grab.com', 'https://jobs.smartrecruiters.com/Grab', true, false, 'smartrecruiters', 'Grab', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  crawl_enabled = EXCLUDED.crawl_enabled,
  is_active     = true;

-- Check: about 90 companies with automatic jobs on
SELECT ats_provider, count(*) FROM public.companies WHERE crawl_enabled GROUP BY ats_provider ORDER BY 1;

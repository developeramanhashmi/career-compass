-- =====================================================================
-- JobsScope - Phase 10: 12 more companies
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing and does not change the schedule.
-- Every board was checked live on 21 Dec 2026 and had fresh India jobs.
-- Uses the existing Greenhouse, Lever and SmartRecruiters crawlers - no new code.
-- (No new Workday companies: Workday is rate-limiting us, so we keep it as is.)
-- =====================================================================

INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  ('nasdaq', 'Nasdaq', 'NQ', 'Financial Technology', 'Global stock exchange and market technology company with a large technology centre in Bengaluru.', 'New York, USA', 'https://www.nasdaq.com', 'https://boards.greenhouse.io/nasdaq', true, false, 'greenhouse', 'nasdaq', true),
  ('anthropic', 'Anthropic', 'AN', 'Artificial Intelligence', 'AI safety and research company behind Claude, now hiring for India.', 'San Francisco, USA', 'https://www.anthropic.com', 'https://boards.greenhouse.io/anthropic', true, false, 'greenhouse', 'anthropic', true),
  ('blinkhealth', 'Blink Health', 'BH', 'Healthcare Technology', 'Online pharmacy and healthcare technology company with an engineering team in India.', 'New York, USA', 'https://www.blinkhealth.com', 'https://boards.greenhouse.io/blinkhealth', true, false, 'greenhouse', 'blinkhealth', true),
  ('zocdoc', 'Zocdoc', 'ZD', 'Healthcare Technology', 'Doctor booking platform with a technology team in Pune.', 'New York, USA', 'https://www.zocdoc.com', 'https://boards.greenhouse.io/zocdoc', true, false, 'greenhouse', 'zocdoc', true),
  ('turing', 'Turing', 'TU', 'Artificial Intelligence', 'AI and remote engineering company that hires developers across India.', 'Palo Alto, USA', 'https://www.turing.com', 'https://boards.greenhouse.io/turing', true, false, 'greenhouse', 'turing', true),
  ('towerresearchcapital', 'Tower Research Capital', 'TR', 'Quantitative Trading', 'Quantitative trading firm with offices in Gurugram.', 'New York, USA', 'https://www.tower-research.com', 'https://boards.greenhouse.io/towerresearchcapital', true, false, 'greenhouse', 'towerresearchcapital', true),
  ('taboola', 'Taboola', 'TB', 'Advertising Technology', 'Content recommendation and advertising platform with an office in India.', 'New York, USA', 'https://www.taboola.com', 'https://boards.greenhouse.io/taboola', true, false, 'greenhouse', 'taboola', true),
  ('6sense', '6sense', '6S', 'Enterprise Software', 'B2B sales and marketing intelligence platform with a team in Pune.', 'San Francisco, USA', 'https://6sense.com', 'https://boards.greenhouse.io/6sense', true, false, 'greenhouse', '6sense', true),
  ('falconx', 'FalconX', 'FX', 'Financial Technology', 'Digital asset trading platform for institutions, with an engineering team in Bengaluru.', 'San Mateo, USA', 'https://www.falconx.io', 'https://boards.greenhouse.io/falconx', true, false, 'greenhouse', 'falconx', true),
  ('veeva', 'Veeva Systems', 'VV', 'Life Sciences Software', 'Cloud software company for the life sciences industry with offices in India.', 'Pleasanton, USA', 'https://www.veeva.com', 'https://jobs.lever.co/veeva', true, false, 'lever', 'veeva', true),
  ('averydennison', 'Avery Dennison', 'AD', 'Manufacturing', 'Materials science and labelling company with sites in Bengaluru and Pune.', 'Mentor, USA', 'https://www.averydennison.com', 'https://jobs.smartrecruiters.com/AveryDennison', true, false, 'smartrecruiters', 'AveryDennison', true),
  ('ixigo', 'ixigo', 'IX', 'Travel Technology', 'Indian travel booking app for trains, flights and buses.', 'Gurugram, India', 'https://www.ixigo.com', 'https://jobs.smartrecruiters.com/Ixigo', true, false, 'smartrecruiters', 'Ixigo', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  crawl_enabled = EXCLUDED.crawl_enabled,
  is_active     = true;

-- Check: about 123 companies with automatic jobs on
SELECT ats_provider, count(*) FROM public.companies WHERE crawl_enabled GROUP BY ats_provider ORDER BY 1;

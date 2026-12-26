-- =====================================================================
-- JobsScope - Phase 14: 18 more companies
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing and does not change the schedule.
-- Every board was checked live on 26 Dec 2026 and had India jobs posted
-- in the last 30 days (about 200 between them).
-- Uses the existing Greenhouse, Ashby and Lever crawlers - no new code.
-- =====================================================================

INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  ('mongodb', 'MongoDB', 'MD', 'Enterprise Software', 'Database company behind MongoDB Atlas, with a large engineering centre in Gurugram.', 'New York, USA', 'https://www.mongodb.com', 'https://boards.greenhouse.io/mongodb', true, false, 'greenhouse', 'mongodb', true),
  ('okta', 'Okta', 'OK', 'Cybersecurity', 'Identity and access management company with an engineering team in Bengaluru.', 'San Francisco, USA', 'https://www.okta.com', 'https://boards.greenhouse.io/okta', true, false, 'greenhouse', 'okta', true),
  ('purestorage', 'Everpure (Pure Storage)', 'PS', 'Data Storage', 'Data storage and cloud data management company with a large R&D centre in Bengaluru.', 'Santa Clara, USA', 'https://www.purestorage.com', 'https://boards.greenhouse.io/purestorage', true, false, 'greenhouse', 'purestorage', true),
  ('zscaler', 'Zscaler', 'ZS', 'Cybersecurity', 'Cloud security company with major offices in Bengaluru, Mohali and Pune.', 'San Jose, USA', 'https://www.zscaler.com', 'https://boards.greenhouse.io/zscaler', true, false, 'greenhouse', 'zscaler', true),
  ('nice', 'NICE', 'NI', 'Enterprise Software', 'Customer experience and contact centre software company with a big team in Pune.', 'Hoboken, USA', 'https://www.nice.com', 'https://boards.greenhouse.io/nice', true, false, 'greenhouse', 'nice', true),
  ('sigmoid', 'Sigmoid', 'SG', 'Data & Analytics', 'Data engineering and AI services company headquartered in Bengaluru.', 'Bengaluru, India', 'https://www.sigmoid.com', 'https://boards.greenhouse.io/sigmoid', true, false, 'greenhouse', 'sigmoid', true),
  ('jfrog', 'JFrog', 'JF', 'Developer Tools', 'DevOps and software supply chain platform with an R&D centre in Bengaluru.', 'Sunnyvale, USA', 'https://jfrog.com', 'https://boards.greenhouse.io/jfrog', true, false, 'greenhouse', 'jfrog', true),
  ('yext', 'Yext', 'YX', 'Enterprise Software', 'Search and digital presence platform with an office in Hyderabad.', 'New York, USA', 'https://www.yext.com', 'https://boards.greenhouse.io/yext', true, false, 'greenhouse', 'yext', true),
  ('anaplan', 'Anaplan', 'AP', 'Enterprise Software', 'Business planning software company with a team in Gurugram.', 'San Francisco, USA', 'https://www.anaplan.com', 'https://boards.greenhouse.io/anaplan', true, false, 'greenhouse', 'anaplan', true),
  ('kaseya', 'Kaseya', 'KS', 'IT Software', 'IT management and security software company with offices in Bengaluru.', 'Miami, USA', 'https://www.kaseya.com', 'https://boards.greenhouse.io/kaseya', true, false, 'greenhouse', 'kaseya', true),
  ('gitlab', 'GitLab', 'GL', 'Developer Tools', 'DevSecOps platform company that hires remotely across India.', 'San Francisco, USA', 'https://about.gitlab.com', 'https://boards.greenhouse.io/gitlab', true, false, 'greenhouse', 'gitlab', true),
  ('commvault', 'Commvault', 'CV', 'Data Protection', 'Data backup and cyber resilience company with a large centre in Hyderabad.', 'Tinton Falls, USA', 'https://www.commvault.com', 'https://boards.greenhouse.io/commvault', true, false, 'greenhouse', 'commvault', true),
  ('elastic', 'Elastic', 'EL', 'Enterprise Software', 'Search, observability and security company behind Elasticsearch, hiring in India.', 'San Francisco, USA', 'https://www.elastic.co', 'https://boards.greenhouse.io/elastic', true, false, 'greenhouse', 'elastic', true),
  ('newrelic', 'New Relic', 'NR', 'Developer Tools', 'Observability platform with an engineering hub in Hyderabad.', 'San Francisco, USA', 'https://newrelic.com', 'https://boards.greenhouse.io/newrelic', true, false, 'greenhouse', 'newrelic', true),
  ('hackerrank', 'HackerRank', 'HR', 'HR Technology', 'Developer skills and hiring platform with its main office in Bengaluru.', 'Mountain View, USA', 'https://www.hackerrank.com', 'https://boards.greenhouse.io/hackerrank', true, false, 'greenhouse', 'hackerrank', true),
  ('sarvam', 'Sarvam AI', 'SA', 'Artificial Intelligence', 'Indian AI company building language models for Indian languages.', 'Bengaluru, India', 'https://www.sarvam.ai', 'https://jobs.ashbyhq.com/sarvam', true, false, 'ashby', 'sarvam', true),
  ('snowflake', 'Snowflake', 'SF', 'Data & Analytics', 'Cloud data platform with a fast-growing team in Pune.', 'Bozeman, USA', 'https://www.snowflake.com', 'https://jobs.ashbyhq.com/snowflake', true, false, 'ashby', 'snowflake', true),
  ('nium', 'Nium', 'NM', 'Financial Technology', 'Global cross-border payments company with teams in Mumbai and Bengaluru.', 'Singapore', 'https://www.nium.com', 'https://jobs.lever.co/nium', true, false, 'lever', 'nium', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  crawl_enabled = EXCLUDED.crawl_enabled,
  is_active     = true;

-- Check: companies with automatic jobs on, by job board
SELECT ats_provider, count(*) FROM public.companies WHERE crawl_enabled GROUP BY ats_provider ORDER BY 1;

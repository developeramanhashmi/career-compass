-- =====================================================================
-- JobsScope - Phase 5c: SmartRecruiters + 31 more companies
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing and does not change the daily schedule.
-- Every board below was checked live on 13 Dec 2026 and had fresh India jobs.
-- IMPORTANT: also update the crawl-jobs Edge Function with the new code,
-- otherwise the SmartRecruiters companies will show "failed" in the crawl.
-- =====================================================================

-- 1) Allow the new job board type
ALTER TABLE public.companies DROP CONSTRAINT IF EXISTS companies_ats_provider_check;
ALTER TABLE public.companies ADD CONSTRAINT companies_ats_provider_check
  CHECK (ats_provider IS NULL OR ats_provider IN ('greenhouse', 'lever', 'ashby', 'smartrecruiters'));

ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_source_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_source_check
  CHECK (source IN ('manual', 'greenhouse', 'lever', 'ashby', 'smartrecruiters'));

-- 2) New companies
INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  -- SmartRecruiters (the big ones)
  ('bosch', 'Bosch', 'BO', 'Engineering & Technology', 'Global engineering and technology company with one of its largest software and R&D centres in Bengaluru.', 'Gerlingen, Germany', 'https://www.bosch.in', 'https://jobs.smartrecruiters.com/BoschGroup', true, false, 'smartrecruiters', 'BoschGroup', true),
  ('nielseniq', 'NielsenIQ', 'NQ', 'Data & Analytics', 'Consumer data and analytics company with large teams in Pune, Chennai and Vadodara.', 'Chicago, USA', 'https://nielseniq.com', 'https://jobs.smartrecruiters.com/NielsenIQ', true, false, 'smartrecruiters', 'NielsenIQ', true),
  ('swiggy', 'Swiggy', 'SW', 'Food & Quick Commerce', 'Indian food delivery and Instamart quick-commerce company headquartered in Bengaluru.', 'Bengaluru, India', 'https://www.swiggy.com', 'https://jobs.smartrecruiters.com/Swiggy', true, false, 'smartrecruiters', 'Swiggy', true),
  ('experian', 'Experian', 'EX', 'Data & Credit', 'Global credit information and analytics company with offices in Mumbai and Hyderabad.', 'Dublin, Ireland', 'https://www.experian.in', 'https://jobs.smartrecruiters.com/Experian', true, false, 'smartrecruiters', 'Experian', true),
  ('sutherland', 'Sutherland', 'SU', 'Business Services', 'Digital transformation and business process company with large Indian delivery centres.', 'Rochester, USA', 'https://www.sutherlandglobal.com', 'https://jobs.smartrecruiters.com/Sutherland', true, false, 'smartrecruiters', 'Sutherland', true),
  ('endava', 'Endava', 'EN', 'IT Services', 'Technology services company building software for banks, payments and retail.', 'London, UK', 'https://www.endava.com', 'https://jobs.smartrecruiters.com/Endava', true, false, 'smartrecruiters', 'Endava', true),
  ('freshworks', 'Freshworks', 'FW', 'SaaS', 'Customer and IT service software company founded in Chennai.', 'San Mateo, USA & Chennai, India', 'https://www.freshworks.com', 'https://jobs.smartrecruiters.com/Freshworks', true, false, 'smartrecruiters', 'Freshworks', true),
  ('abbvie', 'AbbVie', 'AV', 'Pharmaceuticals', 'Global biopharmaceutical company with business and technology roles in India.', 'North Chicago, USA', 'https://www.abbvie.com', 'https://jobs.smartrecruiters.com/AbbVie', true, false, 'smartrecruiters', 'AbbVie', true),
  ('western-digital', 'Western Digital', 'WD', 'Data Storage', 'Data storage hardware company with engineering centres in Bengaluru.', 'San Jose, USA', 'https://www.westerndigital.com', 'https://jobs.smartrecruiters.com/WesternDigital', true, false, 'smartrecruiters', 'WesternDigital', true),
  ('ubisoft', 'Ubisoft', 'UB', 'Gaming', 'Video game publisher behind Assassin''s Creed, with studios in Pune and Mumbai.', 'Saint-Mandé, France', 'https://www.ubisoft.com', 'https://jobs.smartrecruiters.com/Ubisoft2', true, false, 'smartrecruiters', 'Ubisoft2', true),
  ('continental', 'Continental', 'CO', 'Automotive', 'Automotive technology company with engineering teams in Bengaluru and Pune.', 'Hanover, Germany', 'https://www.continental.com', 'https://jobs.smartrecruiters.com/Continental', true, false, 'smartrecruiters', 'Continental', true),
  -- Greenhouse
  ('roblox', 'Roblox', 'RB', 'Gaming', 'Online platform where millions of people play and create 3D experiences, with a Gurugram office.', 'San Mateo, USA', 'https://www.roblox.com', 'https://careers.roblox.com', true, false, 'greenhouse', 'roblox', true),
  ('zoominfo', 'ZoomInfo', 'ZI', 'Sales Software', 'Business data and go-to-market platform with a large Bengaluru team.', 'Vancouver, USA', 'https://www.zoominfo.com', 'https://boards.greenhouse.io/zoominfo', true, false, 'greenhouse', 'zoominfo', true),
  ('smartsheet', 'Smartsheet', 'SM', 'Work Management', 'Work management and collaboration software with a Bengaluru engineering hub.', 'Bellevue, USA', 'https://www.smartsheet.com', 'https://boards.greenhouse.io/smartsheet', true, false, 'greenhouse', 'smartsheet', true),
  ('zuora', 'Zuora', 'ZU', 'Fintech SaaS', 'Subscription billing software company with a team in Chennai.', 'Redwood City, USA', 'https://www.zuora.com', 'https://boards.greenhouse.io/zuora', true, false, 'greenhouse', 'zuora', true),
  ('toast', 'Toast', 'TO', 'Restaurant Technology', 'Point-of-sale and software platform for restaurants, with a Chennai office.', 'Boston, USA', 'https://pos.toasttab.com', 'https://boards.greenhouse.io/toast', true, false, 'greenhouse', 'toast', true),
  ('samsara', 'Samsara', 'SS', 'IoT Software', 'Connected operations cloud for fleets and industrial companies, with a Bengaluru team.', 'San Francisco, USA', 'https://www.samsara.com', 'https://boards.greenhouse.io/samsara', true, false, 'greenhouse', 'samsara', true),
  ('datadog', 'Datadog', 'DD', 'Developer Tools', 'Monitoring and security platform for cloud applications.', 'New York, USA', 'https://www.datadoghq.com', 'https://boards.greenhouse.io/datadog', true, false, 'greenhouse', 'datadog', true),
  ('twilio', 'Twilio', 'TW', 'Communications', 'Cloud communications platform for messaging, voice and email, with a Bengaluru office.', 'San Francisco, USA', 'https://www.twilio.com', 'https://boards.greenhouse.io/twilio', true, false, 'greenhouse', 'twilio', true),
  ('netskope', 'Netskope', 'NS', 'Cybersecurity', 'Cloud security company with a large engineering centre in Bengaluru.', 'Santa Clara, USA', 'https://www.netskope.com', 'https://boards.greenhouse.io/netskope', true, false, 'greenhouse', 'netskope', true),
  ('cloudsek', 'CloudSEK', 'CS', 'Cybersecurity', 'AI-powered cyber threat intelligence company founded in Bengaluru.', 'Bengaluru, India', 'https://www.cloudsek.com', 'https://boards.greenhouse.io/cloudsek', true, false, 'greenhouse', 'cloudsek', true),
  ('imc', 'IMC Trading', 'IM', 'Trading', 'Global trading firm with a technology office in Mumbai.', 'Amsterdam, Netherlands', 'https://www.imc.com', 'https://boards.greenhouse.io/imc', true, false, 'greenhouse', 'imc', true),
  ('airbnb', 'Airbnb', 'AB', 'Travel Technology', 'Online marketplace for stays and experiences, with a Bengaluru tech team.', 'San Francisco, USA', 'https://www.airbnb.co.in', 'https://careers.airbnb.com', true, false, 'greenhouse', 'airbnb', true),
  ('figma', 'Figma', 'FG', 'Design Software', 'Collaborative design tool used by product teams around the world.', 'San Francisco, USA', 'https://www.figma.com', 'https://boards.greenhouse.io/figma', true, false, 'greenhouse', 'figma', true),
  ('yugabyte', 'Yugabyte', 'YB', 'Databases', 'Distributed SQL database company with a Bengaluru engineering team.', 'Sunnyvale, USA', 'https://www.yugabyte.com', 'https://boards.greenhouse.io/yugabyte', true, false, 'greenhouse', 'yugabyte', true),
  ('zeta-global', 'Zeta Global', 'ZG', 'Marketing Technology', 'AI marketing platform with large teams in Hyderabad and Bengaluru.', 'New York, USA', 'https://zetaglobal.com', 'https://boards.greenhouse.io/zetaglobal', true, false, 'greenhouse', 'zetaglobal', true),
  -- Lever
  ('outreach', 'Outreach', 'OR', 'Sales Software', 'Sales engagement platform with a growing Hyderabad team.', 'Seattle, USA', 'https://www.outreach.io', 'https://jobs.lever.co/outreach', true, false, 'lever', 'outreach', true),
  ('coupa', 'Coupa', 'CP', 'Finance Software', 'Business spend management software with a big Pune engineering centre.', 'San Mateo, USA', 'https://www.coupa.com', 'https://jobs.lever.co/coupa', true, false, 'lever', 'coupa', true),
  -- Ashby
  ('sophos', 'Sophos', 'SO', 'Cybersecurity', 'Cybersecurity company with a large Ahmedabad development centre.', 'Abingdon, UK', 'https://www.sophos.com', 'https://jobs.ashbyhq.com/sophos', true, false, 'ashby', 'sophos', true),
  ('spotdraft', 'SpotDraft', 'SD', 'Legal Technology', 'AI contract management software built in Bengaluru.', 'Bengaluru, India & New York, USA', 'https://www.spotdraft.com', 'https://jobs.ashbyhq.com/spotdraft', true, false, 'ashby', 'spotdraft', true),
  ('redis', 'Redis', 'RD', 'Databases', 'Company behind the Redis in-memory database, with an engineering team in Bengaluru.', 'Mountain View, USA', 'https://redis.io', 'https://jobs.ashbyhq.com/redis', true, false, 'ashby', 'redis', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  crawl_enabled = EXCLUDED.crawl_enabled,
  is_active     = true;

-- Check: should now show about 79 companies (48 old + 31 new) with automatic jobs on
SELECT ats_provider, count(*) FROM public.companies WHERE crawl_enabled GROUP BY ats_provider ORDER BY 1;

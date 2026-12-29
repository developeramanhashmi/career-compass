-- =====================================================================
-- JobsScope - Phase 18: 32 more companies + morning catch-up crawls
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Run it AFTER deploying the new crawl-jobs Edge Function.
-- Safe to run again. Deletes nothing.
--
-- Every board was checked live on 29 Dec 2026 and had India jobs posted
-- in the last 30 days (about 1,000 between them). Uses the existing
-- Greenhouse, Lever, Ashby and SmartRecruiters crawlers - no Workday,
-- so no rate-limit trouble.
-- =====================================================================

INSERT INTO public.companies
  (id, name, logo, industry, description, headquarters, website, career_page,
   is_active, is_demo, ats_provider, ats_board, crawl_enabled)
VALUES
  -- SmartRecruiters
  ('phonepe', 'PhonePe', 'PP', 'Financial Technology', 'India''s largest UPI payments app, headquartered in Bengaluru.', 'Bengaluru, India', 'https://www.phonepe.com', 'https://jobs.smartrecruiters.com/PhonePeLimited', true, false, 'smartrecruiters', 'phonepelimited', true),
  ('accor', 'Accor', 'AC', 'Hospitality', 'Global hotel group behind ibis, Novotel, Pullman and Sofitel, with many hotels across India.', 'Paris, France', 'https://group.accor.com', 'https://jobs.smartrecruiters.com/AccorHotel', true, false, 'smartrecruiters', 'AccorHotel', true),
  ('aecom', 'AECOM', 'AE', 'Engineering & Infrastructure', 'Infrastructure consulting firm with large design and delivery centres in Bengaluru, Gurugram and Mumbai.', 'Dallas, USA', 'https://aecom.com', 'https://jobs.smartrecruiters.com/AECOM2', true, false, 'smartrecruiters', 'AECOM2', true),
  ('eurofins', 'Eurofins', 'EU', 'Life Sciences', 'Testing and laboratory services group with IT and lab teams in Bengaluru.', 'Luxembourg', 'https://www.eurofins.com', 'https://jobs.smartrecruiters.com/Eurofins', true, false, 'smartrecruiters', 'eurofins', true),
  ('turner-townsend', 'Turner & Townsend', 'TT', 'Construction Consulting', 'Project, cost and programme management consultancy with offices across India.', 'Leeds, UK', 'https://www.turnerandtownsend.com', 'https://jobs.smartrecruiters.com/TurnerTownsend', true, false, 'smartrecruiters', 'TurnerTownsend', true),
  ('smiths-group', 'Smiths Group', 'SM', 'Engineering', 'Engineering group (Smiths Detection, John Crane, Flex-Tek) with teams in Pune and Bengaluru.', 'London, UK', 'https://www.smiths.com', 'https://jobs.smartrecruiters.com/SmithsGroup2', true, false, 'smartrecruiters', 'smithsgroup2', true),
  ('wns', 'WNS', 'WN', 'Business Services', 'Business process management company with large delivery centres in Mumbai, Pune and Gurugram.', 'Mumbai, India', 'https://www.wns.com', 'https://jobs.smartrecruiters.com/WNSGlobalServices144', true, false, 'smartrecruiters', 'WNSGlobalServices144', true),
  ('syngenta', 'Syngenta Group', 'SY', 'Agriculture', 'Agricultural science company with field, R&D and digital teams across India.', 'Basel, Switzerland', 'https://www.syngentagroup.com', 'https://jobs.smartrecruiters.com/SyngentaGroup', true, false, 'smartrecruiters', 'syngentagroup', true),
  ('wabtec', 'Wabtec', 'WB', 'Engineering', 'Rail and transit technology company with engineering centres in Bengaluru.', 'Pittsburgh, USA', 'https://www.wabteccorp.com', 'https://jobs.smartrecruiters.com/Wabtec', true, false, 'smartrecruiters', 'Wabtec', true),
  ('version1', 'Version 1', 'V1', 'IT Services', 'Digital and cloud consultancy (Oracle, Microsoft, AWS) with a delivery centre in Bengaluru.', 'Dublin, Ireland', 'https://www.version1.com', 'https://jobs.smartrecruiters.com/Version1', true, false, 'smartrecruiters', 'version1', true),
  ('colliers', 'Colliers', 'CO', 'Real Estate', 'Real estate services and investment management firm with offices in major Indian cities.', 'Toronto, Canada', 'https://www.colliers.com', 'https://jobs.smartrecruiters.com/Colliers1', true, false, 'smartrecruiters', 'Colliers1', true),
  ('qad', 'QAD', 'QA', 'Enterprise Software', 'Manufacturing ERP software company with a large development centre in Pune.', 'Austin, USA', 'https://www.qad.com', 'https://jobs.smartrecruiters.com/QADInc', true, false, 'smartrecruiters', 'QADInc', true),
  ('nec-software-solutions', 'NEC Software Solutions', 'NE', 'IT Services', 'Public-sector and healthcare software company with teams in Pune and Mumbai.', 'Hemel Hempstead, UK', 'https://www.necsws.com', 'https://jobs.smartrecruiters.com/NECSWS', true, false, 'smartrecruiters', 'necsws', true),
  -- Greenhouse
  ('razorpay', 'Razorpay', 'RP', 'Financial Technology', 'Payments and banking platform for Indian businesses, headquartered in Bengaluru.', 'Bengaluru, India', 'https://razorpay.com', 'https://job-boards.greenhouse.io/razorpaysoftwareprivatelimited', true, false, 'greenhouse', 'razorpaysoftwareprivatelimited', true),
  ('capco', 'Capco', 'CP', 'Consulting', 'Financial services consultancy (part of Wipro) with offices in Bengaluru, Pune, Mumbai and Gurugram.', 'London, UK', 'https://www.capco.com', 'https://job-boards.greenhouse.io/capco', true, false, 'greenhouse', 'capco', true),
  ('wpp-media', 'WPP Media', 'WM', 'Media & Advertising', 'Media investment arm of WPP (formerly GroupM) with teams in Mumbai, Gurugram and Bengaluru.', 'London, UK', 'https://www.wppmedia.com', 'https://job-boards.greenhouse.io/wppmedia', true, false, 'greenhouse', 'wppmedia', true),
  ('castrol', 'Castrol', 'CA', 'Energy', 'Lubricants company with its Indian headquarters in Mumbai.', 'Pangbourne, UK', 'https://www.castrol.com', 'https://job-boards.greenhouse.io/castrol', true, false, 'greenhouse', 'castrol', true),
  ('point72', 'Point72', 'P7', 'Financial Services', 'Global investment firm with a technology and research centre in Bengaluru.', 'Stamford, USA', 'https://point72.com', 'https://boards.greenhouse.io/point72', true, false, 'greenhouse', 'point72', true),
  ('sonicwall', 'SonicWall', 'SW', 'Cybersecurity', 'Network security company with an R&D centre in Bengaluru.', 'Milpitas, USA', 'https://www.sonicwall.com', 'https://job-boards.greenhouse.io/sonicwall', true, false, 'greenhouse', 'sonicwall', true),
  ('connectwise', 'ConnectWise', 'CW', 'IT Software', 'Software for IT service providers, with a development centre in Mumbai and Pune.', 'Tampa, USA', 'https://www.connectwise.com', 'https://job-boards.greenhouse.io/connectwise', true, false, 'greenhouse', 'connectwise', true),
  ('arcesium', 'Arcesium', 'AR', 'Financial Technology', 'Post-trade and data platform for investment firms with large teams in Hyderabad and Bengaluru.', 'New York, USA', 'https://www.arcesium.com', 'https://job-boards.greenhouse.io/arcesiumllc', true, false, 'greenhouse', 'arcesiumllc', true),
  ('doordash', 'DoorDash', 'DD', 'Technology', 'Local commerce platform with an engineering hub in Pune.', 'San Francisco, USA', 'https://www.doordash.com', 'https://job-boards.greenhouse.io/doordashindia', true, false, 'greenhouse', 'doordashindia', true),
  ('highradius', 'HighRadius', 'HI', 'Financial Technology', 'AI-powered finance automation software with its largest office in Hyderabad.', 'Houston, USA', 'https://www.highradius.com', 'https://boards.greenhouse.io/highradius', true, false, 'greenhouse', 'highradius', true),
  ('chargepoint', 'ChargePoint', 'CH', 'Electric Vehicles', 'EV charging network company with an engineering centre in Bengaluru.', 'Campbell, USA', 'https://www.chargepoint.com', 'https://boards.greenhouse.io/chargepoint', true, false, 'greenhouse', 'chargepoint', true),
  ('addepar', 'Addepar', 'AD', 'Financial Technology', 'Wealth management software company with an office in Pune.', 'Mountain View, USA', 'https://addepar.com', 'https://job-boards.greenhouse.io/addepar1', true, false, 'greenhouse', 'addepar1', true),
  -- Lever
  ('paytm-payments', 'Paytm Payments Services', 'PY', 'Financial Technology', 'Paytm''s merchant payments business - EDC, soundbox and payment gateway - hiring across India.', 'Noida, India', 'https://paytm.com', 'https://jobs.lever.co/paytmpayments', true, false, 'lever', 'paytmpayments', true),
  ('brillio', 'Brillio', 'BR', 'IT Services', 'Digital technology consulting company with large teams in Bengaluru, Pune and Chennai.', 'Santa Clara, USA', 'https://www.brillio.com', 'https://jobs.lever.co/brillio-2', true, false, 'lever', 'brillio-2', true),
  ('dun-bradstreet', 'Dun & Bradstreet', 'DB', 'Data & Analytics', 'Business data and analytics company with technology centres in Hyderabad and Mumbai.', 'Jacksonville, USA', 'https://www.dnb.com', 'https://jobs.lever.co/dnb', true, false, 'lever', 'dnb', true),
  ('dozee', 'Dozee', 'DZ', 'Healthcare Technology', 'Bengaluru health-tech company making contactless patient monitoring for hospitals.', 'Bengaluru, India', 'https://www.dozee.health', 'https://jobs.lever.co/dozee', true, false, 'lever', 'dozee', true),
  ('hevo-data', 'Hevo Data', 'HD', 'Data & Analytics', 'No-code data pipeline company founded in Bengaluru.', 'Bengaluru, India', 'https://hevodata.com', 'https://jobs.lever.co/hevodata', true, false, 'lever', 'hevodata', true),
  -- Ashby
  ('g2', 'G2', 'G2', 'Enterprise Software', 'Software reviews marketplace with a growing team in Bengaluru.', 'Chicago, USA', 'https://www.g2.com', 'https://jobs.ashbyhq.com/G2', true, false, 'ashby', 'G2', true),
  ('kong', 'Kong', 'KO', 'Developer Tools', 'API platform company with an engineering centre in Bengaluru.', 'San Francisco, USA', 'https://konghq.com', 'https://jobs.ashbyhq.com/kong', true, false, 'ashby', 'kong', true)
ON CONFLICT (id) DO UPDATE SET
  ats_provider  = EXCLUDED.ats_provider,
  ats_board     = EXCLUDED.ats_board,
  crawl_enabled = EXCLUDED.crawl_enabled,
  is_active     = true;

-- Morning catch-ups: 07:00 and 08:00 India time (01:30 and 02:30 UTC).
-- They only read companies the 06:00 run couldn't finish, so most days
-- they end in a second without touching any job board.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.unschedule(jobname) FROM cron.job
WHERE jobname IN ('jobsscope-boards-catchup-1', 'jobsscope-boards-catchup-2');

SELECT cron.schedule('jobsscope-boards-catchup-1', '30 1 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/crawl-jobs',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "schedule", "group": "boards"}'::jsonb,
    timeout_milliseconds := 150000);
$cron$);

SELECT cron.schedule('jobsscope-boards-catchup-2', '30 2 * * *', $cron$
  SELECT net.http_post(
    url := 'https://quumglgehevstjgbxryh.supabase.co/functions/v1/crawl-jobs',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"trigger": "schedule", "group": "boards"}'::jsonb,
    timeout_milliseconds := 150000);
$cron$);

-- Check 1: companies with automatic jobs on, by job board
SELECT ats_provider, count(*) FROM public.companies WHERE crawl_enabled GROUP BY ats_provider ORDER BY 1;
-- Check 2: crawl schedules
SELECT jobname, schedule, active FROM cron.job WHERE jobname LIKE 'jobsscope-%crawl%' OR jobname LIKE 'jobsscope-boards%' ORDER BY 1;

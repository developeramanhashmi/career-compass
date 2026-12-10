-- =====================================================================
-- JobsScope - Phase 2 database setup
-- Run this ONCE in a NEW, EMPTY Supabase project:
--   Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Creates: companies + jobs tables, public read-only access, demo data.
-- Visitors can only READ. Nobody can add/edit/delete from the website yet
-- (that comes with the admin panel in Phase 3).
-- =====================================================================

-- ---------- Companies ----------
CREATE TABLE IF NOT EXISTS public.companies (
  id            text PRIMARY KEY,                 -- url slug, e.g. 'microsoft'
  name          text NOT NULL,
  logo          text NOT NULL DEFAULT '',         -- short initials or image URL
  industry      text NOT NULL DEFAULT '',
  description   text NOT NULL DEFAULT '',
  headquarters  text NOT NULL DEFAULT '',
  website       text NOT NULL DEFAULT '',
  linkedin      text NOT NULL DEFAULT '',
  career_page   text NOT NULL DEFAULT '',
  is_active     boolean NOT NULL DEFAULT true,
  is_demo       boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT companies_id_format CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

-- ---------- Jobs ----------
CREATE TABLE IF NOT EXISTS public.jobs (
  id                    text PRIMARY KEY DEFAULT ('job-' || replace(gen_random_uuid()::text, '-', '')),
  company_id            text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title                 text NOT NULL,
  location              text NOT NULL DEFAULT '',
  country               text NOT NULL DEFAULT 'India',
  experience            text NOT NULL DEFAULT 'Fresher'
    CHECK (experience IN ('Fresher','Internship','0-1 years','1-3 years','3-5 years','5-8 years','8+ years')),
  job_type              text NOT NULL DEFAULT 'Full-time'
    CHECK (job_type IN ('Full-time','Part-time','Internship','Contract')),
  work_mode             text CHECK (work_mode IN ('On-site','Hybrid','Remote')),
  domain                text NOT NULL DEFAULT '',
  skills                text[] NOT NULL DEFAULT '{}',
  description           text NOT NULL DEFAULT '',
  responsibilities      text[] NOT NULL DEFAULT '{}',
  requirements          text[] NOT NULL DEFAULT '{}',
  benefits              text[] NOT NULL DEFAULT '{}',
  salary                text,
  posted_at             timestamptz NOT NULL DEFAULT now(),
  opening_date          timestamptz,
  application_deadline  timestamptz,
  source_url            text NOT NULL,            -- original apply link
  status                text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','closing-soon','expired','removed')),
  last_checked_at       timestamptz NOT NULL DEFAULT now(),
  is_demo               boolean NOT NULL DEFAULT false,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS jobs_company_id_idx  ON public.jobs (company_id);
CREATE INDEX IF NOT EXISTS jobs_posted_at_idx   ON public.jobs (posted_at DESC);
CREATE INDEX IF NOT EXISTS jobs_status_idx      ON public.jobs (status);

-- ---------- Keep updated_at fresh ----------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS companies_set_updated_at ON public.companies;
CREATE TRIGGER companies_set_updated_at BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS jobs_set_updated_at ON public.jobs;
CREATE TRIGGER jobs_set_updated_at BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Security: website visitors can only READ ----------
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs      ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.companies, public.jobs FROM anon, authenticated;
GRANT SELECT ON public.companies, public.jobs TO anon, authenticated;
GRANT ALL ON public.companies, public.jobs TO service_role;

DROP POLICY IF EXISTS "Public can read active companies" ON public.companies;
CREATE POLICY "Public can read active companies" ON public.companies
  FOR SELECT TO anon, authenticated
  USING (is_active);

-- A job is visible only while it is live:
--   * status is active / closing-soon
--   * deadline (if any) has not passed
--   * no deadline -> hidden 30 days after it was posted
DROP POLICY IF EXISTS "Public can read live jobs" ON public.jobs;
CREATE POLICY "Public can read live jobs" ON public.jobs
  FOR SELECT TO anon, authenticated
  USING (
    status IN ('active', 'closing-soon')
    AND (
      (application_deadline IS NOT NULL AND application_deadline > now())
      OR (application_deadline IS NULL AND posted_at > now() - interval '30 days')
    )
    AND EXISTS (SELECT 1 FROM public.companies c WHERE c.id = company_id AND c.is_active)
  );

-- =====================================================================
-- Demo data (marked is_demo = true, easy to delete later with:
--   DELETE FROM public.jobs WHERE is_demo; DELETE FROM public.companies WHERE is_demo;)
-- =====================================================================
-- Demo companies (same as the site's current demo data)
INSERT INTO public.companies (id, name, logo, industry, description, headquarters, website, linkedin, career_page, is_demo) VALUES
  ('microsoft', 'Microsoft', 'MS', 'Software & Cloud', 'Builds productivity software, cloud infrastructure and developer platforms used by teams across the world.', 'Redmond, United States', 'https://www.microsoft.com', 'https://www.linkedin.com/company/microsoft', 'https://careers.microsoft.com', true),
  ('google', 'Google', 'G', 'Internet & AI', 'Works on search, advertising, cloud computing and large-scale AI research and products.', 'Mountain View, United States', 'https://about.google', 'https://www.linkedin.com/company/google', 'https://careers.google.com', true),
  ('amazon', 'Amazon', 'AMZ', 'E-commerce & Cloud', 'Operates global e-commerce marketplaces, logistics networks and Amazon Web Services.', 'Seattle, United States', 'https://www.amazon.com', 'https://www.linkedin.com/company/amazon', 'https://www.amazon.jobs', true),
  ('adobe', 'Adobe', 'AD', 'Creative Software', 'Creates design, document and digital experience software for creators and enterprises.', 'San Jose, United States', 'https://www.adobe.com', 'https://www.linkedin.com/company/adobe', 'https://careers.adobe.com', true),
  ('ibm', 'IBM', 'IBM', 'Enterprise Technology', 'Provides hybrid cloud, consulting and enterprise AI platforms to large organisations.', 'Armonk, United States', 'https://www.ibm.com', 'https://www.linkedin.com/company/ibm', 'https://www.ibm.com/careers', true),
  ('infosys', 'Infosys', 'INF', 'IT Services', 'Delivers consulting, technology and outsourcing services to clients across industries.', 'Bengaluru, India', 'https://www.infosys.com', 'https://www.linkedin.com/company/infosys', 'https://www.infosys.com/careers', true),
  ('tcs', 'TCS', 'TCS', 'IT Services', 'Tata Consultancy Services builds and runs technology platforms for global enterprises.', 'Mumbai, India', 'https://www.tcs.com', 'https://www.linkedin.com/company/tata-consultancy-services', 'https://www.tcs.com/careers', true),
  ('accenture', 'Accenture', 'ACN', 'Consulting & Technology', 'Global professional services company working in strategy, consulting, technology and operations.', 'Dublin, Ireland', 'https://www.accenture.com', 'https://www.linkedin.com/company/accenture', 'https://www.accenture.com/careers', true),
  ('deloitte', 'Deloitte', 'DEL', 'Consulting & Audit', 'Provides audit, risk, tax, consulting and financial advisory services worldwide.', 'London, United Kingdom', 'https://www.deloitte.com', 'https://www.linkedin.com/company/deloitte', 'https://www2.deloitte.com/careers', true),
  ('wipro', 'Wipro', 'WIP', 'IT Services', 'Technology services and consulting company focused on digital transformation programmes.', 'Bengaluru, India', 'https://www.wipro.com', 'https://www.linkedin.com/company/wipro', 'https://careers.wipro.com', true)
ON CONFLICT (id) DO NOTHING;

-- Demo jobs
INSERT INTO public.jobs (id, company_id, title, location, country, experience, job_type, work_mode, domain, skills, description, responsibilities, requirements, benefits, salary, posted_at, opening_date, application_deadline, source_url, status, last_checked_at, is_demo) VALUES
  ('job-1001', 'microsoft', 'Junior Data Analyst', 'Hyderabad', 'India', 'Fresher', 'Full-time', 'Hybrid', 'Data Analytics', ARRAY['Python', 'SQL', 'Power BI', 'Excel']::text[], 'Join a reporting and insights team that supports product and business decisions with clear, reliable analysis. You will work with large datasets, build dashboards and help stakeholders understand what the numbers mean.', ARRAY['Build and maintain dashboards used by product and business teams', 'Write SQL queries to extract and validate data from internal warehouses', 'Turn recurring questions into automated reports', 'Document data definitions and metric logic']::text[], ARRAY['Bachelor''s degree in engineering, statistics, mathematics or a related field', 'Working knowledge of SQL and Python', 'Familiarity with a BI tool such as Power BI or Tableau', 'Clear written communication']::text[], ARRAY['Health insurance', 'Learning budget', 'Hybrid working']::text[], NULL, now() - interval '7200 seconds', now() - interval '7200 seconds', now() + interval '1814400 seconds', 'https://careers.microsoft.com/job/job-1001', 'active', now() - interval '10800 seconds', true),
  ('job-1002', 'google', 'Software Engineer', 'Bangalore', 'India', '0-1 years', 'Full-time', 'On-site', 'Software Development', ARRAY['Python', 'Java', 'Data Structures', 'Algorithms']::text[], 'Work on backend services that operate at very large scale. You will design, build and ship features alongside experienced engineers, with code review and mentoring built into the process.', ARRAY['Design and implement backend services and APIs', 'Write automated tests and participate in code reviews', 'Debug production issues and improve reliability', 'Collaborate with product managers on scope and trade-offs']::text[], ARRAY['Strong fundamentals in data structures and algorithms', 'Experience with one of Python, Java, Go or C++', 'Understanding of databases and distributed systems basics']::text[], ARRAY['Relocation support', 'Health cover for family', 'On-site meals']::text[], NULL, now() - interval '32400 seconds', now() - interval '32400 seconds', NULL, 'https://careers.google.com/job/job-1002', 'active', now() - interval '10800 seconds', true),
  ('job-1003', 'adobe', 'Frontend Developer Intern', 'Noida', 'India', 'Internship', 'Internship', 'Hybrid', 'Web Development', ARRAY['React', 'JavaScript', 'HTML', 'CSS']::text[], 'A six-month internship on a product team building web interfaces used by millions of creators. You will own small features end to end with guidance from a mentor.', ARRAY['Implement UI components from design specifications', 'Fix interface bugs reported by users and QA', 'Write component tests']::text[], ARRAY['Comfortable with React and modern JavaScript', 'Understanding of semantic HTML and CSS layout', 'Currently pursuing or recently completed a degree']::text[], ARRAY['Monthly stipend', 'Mentorship programme', 'Pre-placement offer possible']::text[], NULL, now() - interval '86400 seconds', now() - interval '86400 seconds', now() + interval '345600 seconds', 'https://careers.adobe.com/job/job-1003', 'closing-soon', now() - interval '10800 seconds', true),
  ('job-1004', 'amazon', 'Cloud Support Associate', 'Remote', 'India', '0-1 years', 'Full-time', 'Remote', 'Cloud', ARRAY['Linux', 'Networking', 'AWS', 'Troubleshooting']::text[], 'Help customers run workloads reliably on cloud infrastructure. You will diagnose technical issues, explain root causes and suggest better architectures.', ARRAY['Resolve customer technical issues across compute, storage and networking', 'Reproduce and document defects for engineering teams', 'Write knowledge base articles']::text[], ARRAY['Basic Linux and networking knowledge', 'Interest in cloud infrastructure', 'Willingness to work in rotational shifts']::text[], ARRAY['Remote setup allowance', 'Certification sponsorship']::text[], NULL, now() - interval '172800 seconds', now() - interval '172800 seconds', now() + interval '2592000 seconds', 'https://www.amazon.jobs/job/job-1004', 'active', now() - interval '10800 seconds', true),
  ('job-1005', 'ibm', 'Data Scientist', 'Pune', 'India', '3-5 years', 'Full-time', 'Hybrid', 'Data Science', ARRAY['Python', 'Machine Learning', 'SQL', 'Statistics']::text[], 'Build predictive models for enterprise clients across manufacturing and financial services. The role mixes hands-on modelling with client-facing explanation of results.', ARRAY['Frame business problems as measurable modelling tasks', 'Build, evaluate and deploy machine learning models', 'Present findings to non-technical stakeholders']::text[], ARRAY['3+ years in an applied data science role', 'Strong Python and SQL', 'Experience deploying models to production']::text[], ARRAY['Flexible hours', 'Certification support']::text[], '₹18,00,000 – ₹26,00,000 per year', now() - interval '259200 seconds', now() - interval '259200 seconds', NULL, 'https://www.ibm.com/careers/job/job-1005', 'active', now() - interval '10800 seconds', true),
  ('job-1006', 'adobe', 'UI/UX Designer', 'Bangalore', 'India', '1-3 years', 'Full-time', 'Hybrid', 'UI/UX', ARRAY['Figma', 'Prototyping', 'Design Systems', 'User Research']::text[], 'Design flows for a creative product used by professional teams. You will work closely with engineers and researchers from problem framing through to shipped interface.', ARRAY['Produce wireframes, prototypes and final interface designs', 'Contribute to and maintain the shared design system', 'Run usability sessions and turn findings into changes']::text[], ARRAY['Portfolio showing shipped product work', 'Fluency with Figma', 'Ability to explain design decisions']::text[], ARRAY['Design conference budget', 'Hardware of your choice']::text[], NULL, now() - interval '345600 seconds', now() - interval '345600 seconds', now() + interval '1555200 seconds', 'https://careers.adobe.com/job/job-1006', 'active', now() - interval '10800 seconds', true),
  ('job-1007', 'infosys', 'DevOps Engineer', 'Hyderabad', 'India', '3-5 years', 'Full-time', 'On-site', 'DevOps', ARRAY['Kubernetes', 'Docker', 'Terraform', 'CI/CD', 'AWS']::text[], 'Own delivery pipelines and infrastructure automation for client engagements. You will reduce release friction and improve environment reliability.', ARRAY['Build and maintain CI/CD pipelines', 'Manage container platforms and infrastructure as code', 'Set up monitoring and alerting']::text[], ARRAY['Hands-on Kubernetes and Docker experience', 'Infrastructure as code with Terraform or similar', 'Scripting in Bash or Python']::text[], ARRAY['Health insurance', 'Annual bonus']::text[], NULL, now() - interval '432000 seconds', now() - interval '432000 seconds', now() + interval '1036800 seconds', 'https://www.infosys.com/careers/job/job-1007', 'active', now() - interval '10800 seconds', true),
  ('job-1008', 'deloitte', 'Business Analyst — Graduate Programme', 'Mumbai', 'India', 'Fresher', 'Full-time', NULL, 'Finance', ARRAY['Excel', 'SQL', 'Communication', 'Problem Solving']::text[], 'A structured graduate entry route into consulting. New joiners rotate across client projects during the first year with formal training throughout.', ARRAY['Support client project teams with research and analysis', 'Prepare client-ready documents and models', 'Track workstream progress and follow up on actions']::text[], ARRAY['Graduating this year or graduated within the last 12 months', 'Comfortable with spreadsheets and structured problem solving', 'Strong verbal and written communication']::text[], ARRAY['Structured training', 'Mentor assigned from day one']::text[], NULL, now() - interval '518400 seconds', now() - interval '518400 seconds', now() + interval '172800 seconds', 'https://www2.deloitte.com/careers/job/job-1008', 'closing-soon', now() - interval '10800 seconds', true),
  ('job-1009', 'accenture', 'Cybersecurity Analyst', 'Gurugram', 'India', '1-3 years', 'Full-time', 'Hybrid', 'Cybersecurity', ARRAY['SIEM', 'Incident Response', 'Networking', 'Python']::text[], 'Monitor and respond to security events across client environments, and help improve detection coverage over time.', ARRAY['Triage alerts and escalate confirmed incidents', 'Tune detection rules to reduce noise', 'Contribute to post-incident reviews']::text[], ARRAY['Experience with a SIEM platform', 'Understanding of common attack techniques', 'Security certification is a plus']::text[], ARRAY['Shift allowance', 'Certification reimbursement']::text[], NULL, now() - interval '604800 seconds', now() - interval '604800 seconds', NULL, 'https://www.accenture.com/careers/job/job-1009', 'active', now() - interval '10800 seconds', true),
  ('job-1010', 'tcs', 'Full Stack Developer', 'Chennai', 'India', '1-3 years', 'Full-time', 'On-site', 'Web Development', ARRAY['React', 'Node.js', 'TypeScript', 'PostgreSQL']::text[], 'Build web applications for enterprise clients, covering both interface and service layers.', ARRAY['Develop features across frontend and backend', 'Write and maintain automated tests', 'Participate in sprint planning and estimation']::text[], ARRAY['Experience with React and Node.js', 'Relational database knowledge', 'Familiarity with Git workflows']::text[], ARRAY['Provident fund', 'Health insurance']::text[], NULL, now() - interval '691200 seconds', now() - interval '691200 seconds', now() + interval '2160000 seconds', 'https://www.tcs.com/careers/job/job-1010', 'active', now() - interval '10800 seconds', true),
  ('job-1011', 'google', 'Machine Learning Engineer', 'Remote', 'India', '5-8 years', 'Full-time', 'Remote', 'Data Science', ARRAY['Python', 'TensorFlow', 'MLOps', 'Kubernetes']::text[], 'Take research models into production systems: training pipelines, evaluation harnesses and serving infrastructure.', ARRAY['Own training and serving pipelines for production models', 'Improve model latency and cost', 'Partner with research teams on model handoff']::text[], ARRAY['5+ years building ML systems in production', 'Deep Python experience', 'Comfort with distributed training']::text[], ARRAY['Remote-first team', 'Annual equity refresh']::text[], NULL, now() - interval '777600 seconds', now() - interval '777600 seconds', NULL, 'https://careers.google.com/job/job-1011', 'active', now() - interval '10800 seconds', true),
  ('job-1012', 'microsoft', 'Product Marketing Manager', 'Bangalore', 'India', '5-8 years', 'Full-time', 'Hybrid', 'Marketing', ARRAY['Positioning', 'Content Strategy', 'Analytics', 'Go-to-market']::text[], 'Define positioning and launch plans for a developer-facing product line in the India market.', ARRAY['Own messaging and launch plans', 'Work with sales on enablement material', 'Measure campaign performance and iterate']::text[], ARRAY['5+ years in product marketing for technical products', 'Strong writing skills', 'Comfort with analytics tooling']::text[], ARRAY['Health cover', 'Stock purchase plan']::text[], NULL, now() - interval '864000 seconds', now() - interval '864000 seconds', now() + interval '1728000 seconds', 'https://careers.microsoft.com/job/job-1012', 'active', now() - interval '10800 seconds', true),
  ('job-1013', 'wipro', 'Data Engineer', 'Pune', 'India', '3-5 years', 'Full-time', 'Hybrid', 'Data Analytics', ARRAY['Python', 'Spark', 'SQL', 'Airflow', 'AWS']::text[], 'Build and operate data pipelines that feed analytics and reporting for large client estates.', ARRAY['Design batch and streaming pipelines', 'Model data warehouses for analytics consumption', 'Monitor pipeline health and data quality']::text[], ARRAY['Experience with Spark and Airflow', 'Strong SQL and Python', 'Cloud data platform exposure']::text[], ARRAY['Health insurance', 'Hybrid working']::text[], NULL, now() - interval '950400 seconds', now() - interval '950400 seconds', NULL, 'https://careers.wipro.com/job/job-1013', 'active', now() - interval '10800 seconds', true),
  ('job-1014', 'infosys', 'HR Operations Executive', 'Bengaluru', 'India', '0-1 years', 'Full-time', 'On-site', 'HR', ARRAY['Communication', 'Excel', 'HRIS', 'Coordination']::text[], 'Support employee lifecycle operations from onboarding through to exit formalities.', ARRAY['Maintain accurate employee records', 'Coordinate onboarding logistics', 'Respond to employee queries within agreed timelines']::text[], ARRAY['Graduate in any discipline', 'Attention to detail', 'Comfortable with spreadsheets']::text[], ARRAY['Health insurance', 'Transport facility']::text[], NULL, now() - interval '1036800 seconds', now() - interval '1036800 seconds', now() + interval '1296000 seconds', 'https://www.infosys.com/careers/job/job-1014', 'active', now() - interval '10800 seconds', true),
  ('job-1015', 'amazon', 'Backend Engineer (Contract)', 'Hyderabad', 'India', '3-5 years', 'Contract', 'Hybrid', 'Software Development', ARRAY['Java', 'Spring Boot', 'AWS', 'Microservices']::text[], 'Twelve-month contract supporting a services team through a platform migration.', ARRAY['Extend existing microservices and write migration tooling', 'Improve service test coverage', 'Support cutover activities']::text[], ARRAY['Solid Java and Spring Boot experience', 'Microservices in a cloud environment']::text[], '{}'::text[], NULL, now() - interval '1123200 seconds', now() - interval '1123200 seconds', now() + interval '777600 seconds', 'https://www.amazon.jobs/job/job-1015', 'active', now() - interval '10800 seconds', true),
  ('job-1016', 'tcs', 'QA Automation Engineer', 'Kolkata', 'India', '1-3 years', 'Full-time', NULL, 'Software Development', ARRAY['Selenium', 'Java', 'API Testing', 'CI/CD']::text[], 'Own automated regression coverage for a suite of enterprise web applications.', ARRAY['Write and maintain UI and API test suites', 'Integrate tests into delivery pipelines', 'Report and track defects']::text[], ARRAY['Selenium or Playwright experience', 'Programming in Java or Python']::text[], ARRAY['Health insurance']::text[], NULL, now() - interval '1209600 seconds', now() - interval '1209600 seconds', NULL, 'https://www.tcs.com/careers/job/job-1016', 'active', now() - interval '10800 seconds', true),
  ('job-1017', 'accenture', 'Cloud Solutions Architect', 'Remote', 'India', '8+ years', 'Full-time', 'Remote', 'Cloud', ARRAY['Azure', 'AWS', 'Architecture', 'Security']::text[], 'Lead cloud architecture for large migration programmes and advise client technology leadership.', ARRAY['Define target architectures and migration roadmaps', 'Review designs for cost, security and resilience', 'Mentor engineering teams']::text[], ARRAY['8+ years in infrastructure or platform engineering', 'Deep experience with at least one major cloud']::text[], ARRAY['Remote working', 'Leadership development programme']::text[], '₹40,00,000 – ₹55,00,000 per year', now() - interval '1296000 seconds', now() - interval '1296000 seconds', NULL, 'https://www.accenture.com/careers/job/job-1017', 'active', now() - interval '10800 seconds', true),
  ('job-1018', 'deloitte', 'Financial Analyst', 'Delhi', 'India', '1-3 years', 'Full-time', 'Hybrid', 'Finance', ARRAY['Financial Modelling', 'Excel', 'SQL', 'Reporting']::text[], 'Support valuation and planning work for client engagements across sectors.', ARRAY['Build and maintain financial models', 'Prepare analysis packs for client meetings', 'Validate data inputs from multiple sources']::text[], ARRAY['Finance or accounting background', 'Advanced Excel']::text[], ARRAY['Professional qualification support']::text[], NULL, now() - interval '1382400 seconds', now() - interval '1382400 seconds', now() + interval '2419200 seconds', 'https://www2.deloitte.com/careers/job/job-1018', 'active', now() - interval '10800 seconds', true),
  ('job-1019', 'microsoft', 'Android Developer', 'Noida', 'India', '3-5 years', 'Full-time', 'Hybrid', 'Software Development', ARRAY['Kotlin', 'Android', 'Jetpack Compose', 'REST APIs']::text[], 'Build mobile experiences for a productivity application used daily by millions of people.', ARRAY['Ship features in a large Kotlin codebase', 'Improve app startup and rendering performance', 'Work with designers on interaction detail']::text[], ARRAY['3+ years Android development', 'Kotlin and Compose experience']::text[], ARRAY['Health cover', 'Device allowance']::text[], NULL, now() - interval '1468800 seconds', now() - interval '1468800 seconds', NULL, 'https://careers.microsoft.com/job/job-1019', 'active', now() - interval '10800 seconds', true),
  ('job-1020', 'ibm', 'Technical Writer (Part-time)', 'Remote', 'India', '1-3 years', 'Part-time', 'Remote', 'Software Development', ARRAY['Documentation', 'Markdown', 'APIs', 'Editing']::text[], 'Write and maintain developer documentation for enterprise platform APIs, twenty hours a week.', ARRAY['Produce API reference and how-to guides', 'Review engineering-authored drafts', 'Keep documentation aligned with releases']::text[], ARRAY['Portfolio of technical documentation', 'Ability to read code samples']::text[], ARRAY['Flexible schedule']::text[], NULL, now() - interval '1555200 seconds', now() - interval '1555200 seconds', now() + interval '518400 seconds', 'https://www.ibm.com/careers/job/job-1020', 'active', now() - interval '10800 seconds', true),
  ('job-1021', 'wipro', 'Data Analyst Intern', 'Hyderabad', 'India', 'Internship', 'Internship', 'On-site', 'Data Analytics', ARRAY['SQL', 'Python', 'Power BI']::text[], 'Three-month internship supporting an internal analytics team with reporting and data checks.', ARRAY['Prepare recurring reports', 'Validate data quality issues raised by business teams']::text[], ARRAY['Basic SQL', 'Interest in analytics']::text[], ARRAY['Stipend', 'Certificate on completion']::text[], NULL, now() - interval '1641600 seconds', now() - interval '1641600 seconds', now() + interval '259200 seconds', 'https://careers.wipro.com/job/job-1021', 'closing-soon', now() - interval '10800 seconds', true),
  ('job-1022', 'google', 'Site Reliability Engineer', 'Hyderabad', 'India', '5-8 years', 'Full-time', 'On-site', 'DevOps', ARRAY['Go', 'Kubernetes', 'Observability', 'Linux']::text[], 'Keep large production systems reliable through automation, capacity planning and incident response.', ARRAY['Automate operational work', 'Lead incident response and write postmortems', 'Define service level objectives with product teams']::text[], ARRAY['Strong Linux internals', 'Programming in Go or Python']::text[], ARRAY['On-call compensation', 'Health cover for family']::text[], NULL, now() - interval '1814400 seconds', now() - interval '1814400 seconds', NULL, 'https://careers.google.com/job/job-1022', 'active', now() - interval '10800 seconds', true),
  ('job-1023', 'accenture', 'Digital Marketing Executive', 'Mumbai', 'India', 'Fresher', 'Full-time', 'On-site', 'Marketing', ARRAY['SEO', 'Content Writing', 'Analytics', 'Social Media']::text[], 'Entry-level marketing role supporting campaign execution and performance reporting.', ARRAY['Publish and optimise campaign content', 'Track channel performance and report weekly']::text[], ARRAY['Graduate in marketing, communication or related field']::text[], ARRAY['Structured onboarding']::text[], NULL, now() - interval '1987200 seconds', now() - interval '1987200 seconds', now() + interval '1209600 seconds', 'https://www.accenture.com/careers/job/job-1023', 'active', now() - interval '10800 seconds', true),
  ('job-1024', 'amazon', 'Senior Product Designer', 'Bangalore', 'India', '5-8 years', 'Full-time', 'Hybrid', 'UI/UX', ARRAY['Figma', 'Interaction Design', 'Research', 'Design Systems']::text[], 'Lead design for a customer-facing surface, from problem definition through to launch measurement.', ARRAY['Own end-to-end design for a product area', 'Coach designers earlier in their career']::text[], ARRAY['5+ years product design experience', 'Strong systems thinking']::text[], ARRAY['Health cover', 'Learning budget']::text[], NULL, now() - interval '2246400 seconds', now() - interval '2246400 seconds', NULL, 'https://www.amazon.jobs/job/job-1024', 'active', now() - interval '10800 seconds', true),
  ('job-1025', 'ibm', 'Junior Network Engineer', 'Chennai', 'India', '0-1 years', 'Full-time', 'On-site', 'Cloud', ARRAY['Networking', 'TCP/IP', 'Linux', 'Troubleshooting']::text[], 'Support enterprise network operations and escalations under senior engineer supervision.', ARRAY['Monitor network health', 'Resolve first-line network incidents']::text[], ARRAY['Networking fundamentals', 'Rotational shift availability']::text[], ARRAY['Certification support']::text[], NULL, now() - interval '2678400 seconds', now() - interval '2678400 seconds', now() - interval '172800 seconds', 'https://www.ibm.com/careers/job/job-1025', 'expired', now() - interval '10800 seconds', true),
  ('job-1026', 'infosys', 'Salesforce Developer', 'Remote', 'India', '3-5 years', 'Full-time', 'Remote', 'Software Development', ARRAY['Salesforce', 'Apex', 'JavaScript', 'Integration']::text[], 'Customise and extend Salesforce implementations for enterprise clients.', ARRAY['Build Apex and Lightning components', 'Integrate with external systems']::text[], ARRAY['Salesforce platform experience', 'Certification preferred']::text[], ARRAY['Remote working']::text[], NULL, now() - interval '1728000 seconds', now() - interval '1728000 seconds', NULL, 'https://www.infosys.com/careers/job/job-1026', 'active', now() - interval '10800 seconds', true)
ON CONFLICT (id) DO NOTHING;

-- Check: should show 10 companies and 26 jobs
SELECT (SELECT count(*) FROM public.companies) AS companies, (SELECT count(*) FROM public.jobs) AS jobs;

-- JobScope database foundation. No seed data or public/client access.

CREATE TYPE company_status AS ENUM ('active', 'acquired', 'inactive', 'needs_review');
CREATE TYPE source_type AS ENUM ('company_careers', 'ats', 'linkedin', 'other');
CREATE TYPE ats_provider AS ENUM ('workday', 'greenhouse', 'lever', 'ashby', 'workable', 'bamboohr', 'recruitee', 'custom', 'unknown');
CREATE TYPE work_mode AS ENUM ('remote', 'hybrid', 'onsite', 'flexible', 'not_specified');
CREATE TYPE employment_type AS ENUM ('full_time', 'part_time', 'contract', 'internship', 'temporary', 'freelance', 'other', 'not_specified');
CREATE TYPE experience_level AS ENUM ('internship', 'fresher', 'entry', 'mid', 'senior', 'lead', 'manager', 'not_specified');
CREATE TYPE job_status AS ENUM ('active', 'expired', 'closed', 'removed');
CREATE TYPE crawl_status AS ENUM ('running', 'completed', 'partial', 'failed');
CREATE TABLE companies (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	name VARCHAR(255) NOT NULL, 
	slug VARCHAR(255) NOT NULL, 
	website_url TEXT NOT NULL, 
	career_url TEXT, 
	linkedin_url TEXT, 
	logo_url TEXT, 
	description TEXT, 
	tagline TEXT, 
	industry VARCHAR(255), 
	company_size VARCHAR(100), 
	country VARCHAR(100), 
	status company_status DEFAULT 'active' NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	CONSTRAINT pk_companies PRIMARY KEY (id), 
	CONSTRAINT uq_companies_slug UNIQUE (slug)
);
GRANT ALL ON TABLE companies TO service_role;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages companies" ON companies
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ix_companies_name ON companies (name);
CREATE INDEX ix_companies_status ON companies (status);
CREATE TABLE skills (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	name VARCHAR(255) NOT NULL, 
	slug VARCHAR(255) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	CONSTRAINT pk_skills PRIMARY KEY (id), 
	CONSTRAINT uq_skills_slug UNIQUE (slug)
);
GRANT ALL ON TABLE skills TO service_role;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages skills" ON skills
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE TABLE locations (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	city VARCHAR(150), 
	state VARCHAR(150), 
	country VARCHAR(100), 
	country_code VARCHAR(2), 
	latitude NUMERIC(9, 6), 
	longitude NUMERIC(9, 6), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	CONSTRAINT pk_locations PRIMARY KEY (id), 
	CONSTRAINT ck_locations_latitude_range CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90), 
	CONSTRAINT ck_locations_longitude_range CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);
GRANT ALL ON TABLE locations TO service_role;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages locations" ON locations
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ix_locations_country_city ON locations (country, city);
CREATE TABLE crawl_runs (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	started_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	finished_at TIMESTAMP WITH TIME ZONE, 
	status crawl_status NOT NULL, 
	companies_targeted INTEGER DEFAULT '0' NOT NULL, 
	companies_successful INTEGER DEFAULT '0' NOT NULL, 
	companies_failed INTEGER DEFAULT '0' NOT NULL, 
	jobs_found INTEGER DEFAULT '0' NOT NULL, 
	jobs_added INTEGER DEFAULT '0' NOT NULL, 
	jobs_updated INTEGER DEFAULT '0' NOT NULL, 
	jobs_removed INTEGER DEFAULT '0' NOT NULL, 
	error_count INTEGER DEFAULT '0' NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	CONSTRAINT pk_crawl_runs PRIMARY KEY (id), 
	CONSTRAINT ck_crawl_runs_counts_nonnegative CHECK (companies_targeted >= 0 AND companies_successful >= 0 AND companies_failed >= 0 AND jobs_found >= 0 AND jobs_added >= 0 AND jobs_updated >= 0 AND jobs_removed >= 0 AND error_count >= 0), 
	CONSTRAINT ck_crawl_runs_finished_at_order CHECK (finished_at IS NULL OR finished_at >= started_at)
);
GRANT ALL ON TABLE crawl_runs TO service_role;
ALTER TABLE crawl_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages crawl_runs" ON crawl_runs
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ix_crawl_runs_status_started_at ON crawl_runs (status, started_at DESC);
CREATE TABLE career_sources (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	company_id UUID NOT NULL, 
	url TEXT NOT NULL, 
	source_type source_type NOT NULL, 
	ats_provider ats_provider, 
	is_primary BOOLEAN DEFAULT false NOT NULL, 
	is_active BOOLEAN DEFAULT true NOT NULL, 
	last_checked_at TIMESTAMP WITH TIME ZONE, 
	last_success_at TIMESTAMP WITH TIME ZONE, 
	last_error_at TIMESTAMP WITH TIME ZONE, 
	last_error TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	CONSTRAINT pk_career_sources PRIMARY KEY (id), 
	CONSTRAINT uq_career_sources_company_id_url UNIQUE (company_id, url), 
	CONSTRAINT uq_career_sources_company_id_id UNIQUE (company_id, id), 
	CONSTRAINT ck_career_sources_linkedin_not_primary CHECK (NOT (source_type = 'linkedin' AND is_primary)), 
	CONSTRAINT fk_career_sources_company_id_companies FOREIGN KEY(company_id) REFERENCES companies (id) ON DELETE RESTRICT
);
GRANT ALL ON TABLE career_sources TO service_role;
ALTER TABLE career_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages career_sources" ON career_sources
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ix_career_sources_ats_provider ON career_sources (ats_provider);
CREATE UNIQUE INDEX uq_career_sources_primary_per_company ON career_sources (company_id) WHERE is_primary;
CREATE INDEX ix_career_sources_is_active ON career_sources (is_active);
CREATE INDEX ix_career_sources_company_id ON career_sources (company_id);
CREATE TABLE jobs (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	company_id UUID NOT NULL, 
	source_id UUID NOT NULL, 
	external_job_id VARCHAR(255), 
	source_fingerprint VARCHAR(128), 
	title VARCHAR(500) NOT NULL, 
	slug VARCHAR(500), 
	description TEXT, 
	location_text TEXT, 
	country VARCHAR(100), 
	city VARCHAR(150), 
	state VARCHAR(150), 
	work_mode work_mode DEFAULT 'not_specified' NOT NULL, 
	employment_type employment_type DEFAULT 'not_specified' NOT NULL, 
	experience_level experience_level DEFAULT 'not_specified' NOT NULL, 
	domain VARCHAR(255), 
	salary_min NUMERIC(14, 2), 
	salary_max NUMERIC(14, 2), 
	salary_currency VARCHAR(3), 
	opening_date DATE, 
	application_deadline DATE, 
	source_url TEXT NOT NULL, 
	apply_url TEXT NOT NULL, 
	first_seen_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	last_seen_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	last_updated_at TIMESTAMP WITH TIME ZONE, 
	status job_status NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	CONSTRAINT pk_jobs PRIMARY KEY (id), 
	CONSTRAINT fk_jobs_company_id_source_id_career_sources FOREIGN KEY(company_id, source_id) REFERENCES career_sources (company_id, id) ON DELETE RESTRICT, 
	CONSTRAINT ck_jobs_salary_range CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max), 
	CONSTRAINT ck_jobs_salary_min_nonnegative CHECK (salary_min IS NULL OR salary_min >= 0), 
	CONSTRAINT ck_jobs_salary_max_nonnegative CHECK (salary_max IS NULL OR salary_max >= 0), 
	CONSTRAINT ck_jobs_seen_at_order CHECK (last_seen_at >= first_seen_at), 
	CONSTRAINT uq_jobs_id_source_id UNIQUE (id, source_id), 
	CONSTRAINT fk_jobs_company_id_companies FOREIGN KEY(company_id) REFERENCES companies (id) ON DELETE RESTRICT
);
GRANT ALL ON TABLE jobs TO service_role;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages jobs" ON jobs
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ix_jobs_application_deadline ON jobs (application_deadline);
CREATE INDEX ix_jobs_status_last_seen_at ON jobs (status, last_seen_at DESC);
CREATE INDEX ix_jobs_work_mode ON jobs (work_mode);
CREATE INDEX ix_jobs_source_id ON jobs (source_id);
CREATE INDEX ix_jobs_last_seen_at ON jobs (last_seen_at);
CREATE INDEX ix_jobs_experience_level ON jobs (experience_level);
CREATE INDEX ix_jobs_city ON jobs (city);
CREATE INDEX ix_jobs_company_id ON jobs (company_id);
CREATE INDEX ix_jobs_status ON jobs (status);
CREATE INDEX ix_jobs_country ON jobs (country);
CREATE INDEX ix_jobs_opening_date ON jobs (opening_date);
CREATE INDEX ix_jobs_external_job_id ON jobs (external_job_id);
CREATE UNIQUE INDEX uq_jobs_source_fingerprint ON jobs (company_id, source_id, source_fingerprint) WHERE external_job_id IS NULL AND source_fingerprint IS NOT NULL;
CREATE INDEX ix_jobs_domain ON jobs (domain);
CREATE INDEX ix_jobs_employment_type ON jobs (employment_type);
CREATE UNIQUE INDEX uq_jobs_source_external_job_id ON jobs (company_id, source_id, external_job_id) WHERE external_job_id IS NOT NULL;
CREATE TABLE crawl_logs (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	crawl_run_id UUID NOT NULL, 
	company_id UUID NOT NULL, 
	source_id UUID NOT NULL, 
	started_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	finished_at TIMESTAMP WITH TIME ZONE, 
	status crawl_status NOT NULL, 
	http_status INTEGER, 
	jobs_found INTEGER DEFAULT '0' NOT NULL, 
	jobs_added INTEGER DEFAULT '0' NOT NULL, 
	jobs_updated INTEGER DEFAULT '0' NOT NULL, 
	jobs_removed INTEGER DEFAULT '0' NOT NULL, 
	error_type VARCHAR(255), 
	error_message TEXT, 
	retry_count INTEGER DEFAULT '0' NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	CONSTRAINT pk_crawl_logs PRIMARY KEY (id), 
	CONSTRAINT fk_crawl_logs_company_id_source_id_career_sources FOREIGN KEY(company_id, source_id) REFERENCES career_sources (company_id, id) ON DELETE RESTRICT, 
	CONSTRAINT ck_crawl_logs_counts_nonnegative CHECK (jobs_found >= 0 AND jobs_added >= 0 AND jobs_updated >= 0 AND jobs_removed >= 0 AND retry_count >= 0), 
	CONSTRAINT ck_crawl_logs_finished_at_order CHECK (finished_at IS NULL OR finished_at >= started_at), 
	CONSTRAINT fk_crawl_logs_crawl_run_id_crawl_runs FOREIGN KEY(crawl_run_id) REFERENCES crawl_runs (id) ON DELETE CASCADE, 
	CONSTRAINT fk_crawl_logs_company_id_companies FOREIGN KEY(company_id) REFERENCES companies (id) ON DELETE RESTRICT
);
GRANT ALL ON TABLE crawl_logs TO service_role;
ALTER TABLE crawl_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages crawl_logs" ON crawl_logs
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ix_crawl_logs_crawl_run_id ON crawl_logs (crawl_run_id);
CREATE INDEX ix_crawl_logs_company_id ON crawl_logs (company_id);
CREATE INDEX ix_crawl_logs_source_id ON crawl_logs (source_id);
CREATE INDEX ix_crawl_logs_status ON crawl_logs (status);
CREATE TABLE job_skills (
	job_id UUID NOT NULL, 
	skill_id UUID NOT NULL, 
	CONSTRAINT pk_job_skills PRIMARY KEY (job_id, skill_id), 
	CONSTRAINT fk_job_skills_job_id_jobs FOREIGN KEY(job_id) REFERENCES jobs (id) ON DELETE CASCADE, 
	CONSTRAINT fk_job_skills_skill_id_skills FOREIGN KEY(skill_id) REFERENCES skills (id) ON DELETE CASCADE
);
GRANT ALL ON TABLE job_skills TO service_role;
ALTER TABLE job_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages job_skills" ON job_skills
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE TABLE job_source_snapshots (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	job_id UUID NOT NULL, 
	source_id UUID NOT NULL, 
	crawled_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	source_hash VARCHAR(128) NOT NULL, 
	title_hash VARCHAR(128), 
	description_hash VARCHAR(128), 
	location_hash VARCHAR(128), 
	content_hash VARCHAR(128), 
	CONSTRAINT pk_job_source_snapshots PRIMARY KEY (id), 
	CONSTRAINT fk_job_source_snapshots_job_id_source_id_jobs FOREIGN KEY(job_id, source_id) REFERENCES jobs (id, source_id) ON DELETE CASCADE, 
	CONSTRAINT fk_job_source_snapshots_source_id_career_sources FOREIGN KEY(source_id) REFERENCES career_sources (id) ON DELETE RESTRICT
);
GRANT ALL ON TABLE job_source_snapshots TO service_role;
ALTER TABLE job_source_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages job_source_snapshots" ON job_source_snapshots
FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX ix_job_source_snapshots_source_id ON job_source_snapshots (source_id);
CREATE INDEX ix_job_source_snapshots_source_crawled_at ON job_source_snapshots (source_id, crawled_at DESC);
CREATE INDEX ix_job_source_snapshots_job_id ON job_source_snapshots (job_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_companies_updated_at
BEFORE UPDATE ON companies
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_career_sources_updated_at
BEFORE UPDATE ON career_sources
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_jobs_updated_at
BEFORE UPDATE ON jobs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

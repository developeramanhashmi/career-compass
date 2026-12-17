-- =====================================================================
-- JobsScope - Phase 8: own website analytics (no Google Analytics)
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing that already exists.
--
-- What it stores: page visits and clicks (Apply, WhatsApp, other sites).
-- What it does NOT store: names, emails, phone numbers or IP addresses.
-- Each browser gets a random ID, so we can count unique visitors.
-- Visitors can only ADD rows; only admins can read them.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.site_events (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     timestamptz NOT NULL DEFAULT now(),
  event          text NOT NULL CHECK (event IN ('page_view','apply_click','whatsapp_click','outbound_click','save_job')),
  path           text NOT NULL CHECK (char_length(path) BETWEEN 1 AND 300),
  search_query   text CHECK (char_length(search_query) <= 120),
  referrer_host  text CHECK (char_length(referrer_host) <= 120),
  source         text CHECK (char_length(source) <= 60),
  medium         text CHECK (char_length(medium) <= 60),
  campaign       text CHECK (char_length(campaign) <= 80),
  job_id         text CHECK (char_length(job_id) <= 120),
  target_host    text CHECK (char_length(target_host) <= 120),
  visitor_id     text NOT NULL CHECK (char_length(visitor_id) BETWEEN 8 AND 40),
  session_id     text NOT NULL CHECK (char_length(session_id) BETWEEN 8 AND 40),
  is_new_session boolean NOT NULL DEFAULT false,
  device         text CHECK (device IN ('mobile','tablet','desktop')),
  browser        text CHECK (char_length(browser) <= 30),
  os             text CHECK (char_length(os) <= 30),
  language       text CHECK (char_length(language) <= 20),
  timezone       text CHECK (char_length(timezone) <= 60)
);

CREATE INDEX IF NOT EXISTS site_events_created_idx ON public.site_events (created_at DESC);
CREATE INDEX IF NOT EXISTS site_events_event_created_idx ON public.site_events (event, created_at DESC);

ALTER TABLE public.site_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.site_events FROM anon, authenticated;
GRANT INSERT ON public.site_events TO anon, authenticated;
GRANT SELECT, DELETE ON public.site_events TO authenticated;

DROP POLICY IF EXISTS "site_events: anyone can add" ON public.site_events;
CREATE POLICY "site_events: anyone can add" ON public.site_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (created_at > now() - interval '5 minutes' AND created_at < now() + interval '5 minutes');

DROP POLICY IF EXISTS "site_events: admins read" ON public.site_events;
CREATE POLICY "site_events: admins read" ON public.site_events
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "site_events: admins delete" ON public.site_events;
CREATE POLICY "site_events: admins delete" ON public.site_events
  FOR DELETE TO authenticated USING (public.is_admin());

-- ---------------------------------------------------------------------
-- One call that returns everything the admin Analytics tab shows.
-- p_days = 1 means "today" (India time). Only admins get data.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.analytics_summary(p_days int DEFAULT 7)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  d        int := greatest(1, least(coalesce(p_days, 7), 365));
  tz       text := 'Asia/Kolkata';
  t_start  timestamptz := (date_trunc('day', now() AT TIME ZONE tz) - make_interval(days => d - 1)) AT TIME ZONE tz;
  p_start  timestamptz := t_start - make_interval(days => d);
  result   jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can read analytics' USING ERRCODE = '42501';
  END IF;

  WITH cur AS (SELECT * FROM site_events WHERE created_at >= t_start),
       prev AS (SELECT * FROM site_events WHERE created_at >= p_start AND created_at < t_start),
       views AS (SELECT * FROM cur WHERE event = 'page_view'),
       firsts AS (
         SELECT DISTINCT ON (session_id) session_id, visitor_id, source, referrer_host, path, device
         FROM views ORDER BY session_id, created_at
       )
  SELECT jsonb_build_object(
    'days', d,
    'since', t_start,
    'totals', (SELECT jsonb_build_object(
        'visitors',  count(DISTINCT visitor_id) FILTER (WHERE event = 'page_view'),
        'sessions',  count(DISTINCT session_id) FILTER (WHERE event = 'page_view'),
        'pageviews', count(*) FILTER (WHERE event = 'page_view'),
        'applies',   count(*) FILTER (WHERE event = 'apply_click'),
        'whatsapp',  count(*) FILTER (WHERE event = 'whatsapp_click'),
        'saves',     count(*) FILTER (WHERE event = 'save_job'),
        'outbound',  count(*) FILTER (WHERE event = 'outbound_click')
      ) FROM cur),
    'previous', (SELECT jsonb_build_object(
        'visitors',  count(DISTINCT visitor_id) FILTER (WHERE event = 'page_view'),
        'sessions',  count(DISTINCT session_id) FILTER (WHERE event = 'page_view'),
        'pageviews', count(*) FILTER (WHERE event = 'page_view'),
        'applies',   count(*) FILTER (WHERE event = 'apply_click'),
        'whatsapp',  count(*) FILTER (WHERE event = 'whatsapp_click'),
        'saves',     count(*) FILTER (WHERE event = 'save_job')
      ) FROM prev),
    'live_now', (SELECT count(DISTINCT visitor_id) FROM site_events WHERE created_at > now() - interval '5 minutes'),
    'single_page_sessions', (SELECT count(*) FROM (SELECT session_id FROM views GROUP BY session_id HAVING count(*) = 1) s),
    'daily', (SELECT coalesce(jsonb_agg(row_to_json(x) ORDER BY x.day), '[]'::jsonb) FROM (
        SELECT g.day::date AS day,
               count(DISTINCT c.visitor_id) FILTER (WHERE c.event = 'page_view') AS visitors,
               count(c.*) FILTER (WHERE c.event = 'page_view') AS pageviews,
               count(c.*) FILTER (WHERE c.event = 'apply_click') AS applies
        FROM generate_series((t_start AT TIME ZONE tz)::date, (now() AT TIME ZONE tz)::date, interval '1 day') g(day)
        LEFT JOIN cur c ON (c.created_at AT TIME ZONE tz)::date = g.day::date
        GROUP BY g.day) x),
    'hourly', (SELECT coalesce(jsonb_agg(row_to_json(x) ORDER BY x.hour), '[]'::jsonb) FROM (
        SELECT h AS hour, count(v.*) AS pageviews
        FROM generate_series(0, 23) h
        LEFT JOIN views v ON extract(hour FROM v.created_at AT TIME ZONE tz) = h
        GROUP BY h) x),
    'top_pages', (SELECT coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) FROM (
        SELECT path, count(*) AS views, count(DISTINCT visitor_id) AS visitors
        FROM views GROUP BY path ORDER BY views DESC LIMIT 12) x),
    'entry_pages', (SELECT coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) FROM (
        SELECT path, count(*) AS sessions FROM firsts GROUP BY path ORDER BY sessions DESC LIMIT 8) x),
    'sources', (SELECT coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) FROM (
        SELECT coalesce(nullif(lower(source), ''), nullif(lower(referrer_host), ''), 'direct') AS source,
               count(*) AS sessions, count(DISTINCT visitor_id) AS visitors
        FROM firsts GROUP BY 1 ORDER BY sessions DESC LIMIT 12) x),
    'devices', (SELECT coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) FROM (
        SELECT coalesce(device, 'desktop') AS device, count(DISTINCT visitor_id) AS visitors
        FROM views GROUP BY 1 ORDER BY visitors DESC) x),
    'browsers', (SELECT coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) FROM (
        SELECT coalesce(browser, 'Other') AS browser, count(DISTINCT visitor_id) AS visitors
        FROM views GROUP BY 1 ORDER BY visitors DESC LIMIT 6) x),
    'searches', (SELECT coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) FROM (
        SELECT lower(trim(search_query)) AS query, count(*) AS searches
        FROM views WHERE coalesce(trim(search_query), '') <> ''
        GROUP BY 1 ORDER BY searches DESC LIMIT 12) x),
    'top_jobs', (SELECT coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) FROM (
        SELECT e.job_id, j.title, co.name AS company, count(*) AS applies
        FROM cur e
        LEFT JOIN jobs j ON j.id = e.job_id
        LEFT JOIN companies co ON co.id = j.company_id
        WHERE e.event = 'apply_click' AND e.job_id IS NOT NULL
        GROUP BY e.job_id, j.title, co.name ORDER BY applies DESC LIMIT 10) x)
  ) INTO result;

  RETURN result;
END $$;

REVOKE ALL ON FUNCTION public.analytics_summary(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.analytics_summary(int) TO authenticated;

-- Optional clean-up you can run any time later (keeps the last 12 months):
-- DELETE FROM public.site_events WHERE created_at < now() - interval '365 days';

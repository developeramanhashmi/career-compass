-- =====================================================================
-- JobsScope - Phase 12: Campus Ambassador programme
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing that already exists.
--
-- What it adds:
--   * campus_ambassadors table (applications). Only admins can read it.
--   * apply_campus_ambassador(...)  - public: apply and get a personal link
--   * ambassador_stats(code)        - public: an ambassador sees own numbers
--   * ambassador_leaderboard(days)  - public: top 10 (first name + college)
--   * ambassador_admin_list(days)   - admin: everyone with visitors/applies
--
-- Visitors are counted from the existing site_events table: a visit counts
-- for an ambassador when it arrived on a link with ?ref=ca-<code>.
-- Each browser is counted once, so repeat clicks do not add up.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.campus_ambassadors (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  timestamptz NOT NULL DEFAULT now(),
  code        text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9]{4,16}$'),
  full_name   text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 80),
  email       text NOT NULL CHECK (char_length(email) BETWEEN 5 AND 120),
  phone       text NOT NULL CHECK (char_length(phone) BETWEEN 8 AND 20),
  college     text NOT NULL CHECK (char_length(college) BETWEEN 2 AND 140),
  city        text NOT NULL CHECK (char_length(city) BETWEEN 2 AND 60),
  course      text CHECK (char_length(course) <= 80),
  grad_year   text CHECK (char_length(grad_year) <= 10),
  linkedin    text CHECK (char_length(linkedin) <= 200),
  motivation  text CHECK (char_length(motivation) <= 600),
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note  text CHECK (char_length(admin_note) <= 400)
);

CREATE UNIQUE INDEX IF NOT EXISTS campus_ambassadors_email_key ON public.campus_ambassadors (lower(email));
CREATE INDEX IF NOT EXISTS campus_ambassadors_created_idx ON public.campus_ambassadors (created_at DESC);
-- Makes ambassador counting fast on site_events.
CREATE INDEX IF NOT EXISTS site_events_source_idx ON public.site_events (lower(source)) WHERE source IS NOT NULL;

ALTER TABLE public.campus_ambassadors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.campus_ambassadors FROM anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.campus_ambassadors TO authenticated;

DROP POLICY IF EXISTS "ambassadors: admins read" ON public.campus_ambassadors;
CREATE POLICY "ambassadors: admins read" ON public.campus_ambassadors
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "ambassadors: admins update" ON public.campus_ambassadors;
CREATE POLICY "ambassadors: admins update" ON public.campus_ambassadors
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "ambassadors: admins delete" ON public.campus_ambassadors;
CREATE POLICY "ambassadors: admins delete" ON public.campus_ambassadors
  FOR DELETE TO authenticated USING (public.is_admin());

-- ---------------------------------------------------------------------
-- Apply. Returns the personal code. Same email + same phone again
-- returns the existing code (so a student who lost the link gets it back).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.apply_campus_ambassador(
  p_full_name text, p_email text, p_phone text, p_college text, p_city text,
  p_course text DEFAULT NULL, p_grad_year text DEFAULT NULL,
  p_linkedin text DEFAULT NULL, p_motivation text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  v_name  text := trim(coalesce(p_full_name, ''));
  v_base  text;
  v_code  text;
  v_row   campus_ambassadors%ROWTYPE;
  i       int := 0;
BEGIN
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Please enter a valid email' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_phone) < 10 THEN
    RAISE EXCEPTION 'Please enter a valid WhatsApp number' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_row FROM campus_ambassadors WHERE lower(email) = v_email;
  IF FOUND THEN
    IF right(regexp_replace(v_row.phone, '[^0-9]', '', 'g'), 10) = right(regexp_replace(v_phone, '[^0-9]', '', 'g'), 10) THEN
      RETURN jsonb_build_object('code', v_row.code, 'status', v_row.status, 'existing', true);
    END IF;
    RAISE EXCEPTION 'This email has already applied' USING ERRCODE = '23505';
  END IF;

  -- Simple flood guard: at most 30 new applications in 10 minutes site-wide.
  IF (SELECT count(*) FROM campus_ambassadors WHERE created_at > now() - interval '10 minutes') >= 30 THEN
    RAISE EXCEPTION 'Too many applications right now, please try again in a few minutes' USING ERRCODE = '53400';
  END IF;

  v_base := left(regexp_replace(lower(split_part(v_name, ' ', 1)), '[^a-z0-9]', '', 'g'), 8);
  IF char_length(v_base) < 2 THEN v_base := 'ca'; END IF;
  LOOP
    v_code := v_base || substr(md5(random()::text || clock_timestamp()::text), 1, 4);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM campus_ambassadors WHERE code = v_code);
    i := i + 1;
    IF i > 20 THEN RAISE EXCEPTION 'Please try again'; END IF;
  END LOOP;

  INSERT INTO campus_ambassadors (code, full_name, email, phone, college, city, course, grad_year, linkedin, motivation)
  VALUES (v_code, left(v_name, 80), v_email, left(v_phone, 20), left(trim(p_college), 140), left(trim(p_city), 60),
          nullif(left(trim(coalesce(p_course, '')), 80), ''), nullif(left(trim(coalesce(p_grad_year, '')), 10), ''),
          nullif(left(trim(coalesce(p_linkedin, '')), 200), ''), nullif(left(trim(coalesce(p_motivation, '')), 600), ''));

  RETURN jsonb_build_object('code', v_code, 'status', 'pending', 'existing', false);
END $$;

REVOKE ALL ON FUNCTION public.apply_campus_ambassador(text,text,text,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_campus_ambassador(text,text,text,text,text,text,text,text,text) TO anon, authenticated;

-- ---------------------------------------------------------------------
-- An ambassador checks own numbers with their code.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ambassador_stats(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text := lower(trim(coalesce(p_code, '')));
  v_row  campus_ambassadors%ROWTYPE;
  v_ref  text;
  tz     text := 'Asia/Kolkata';
  m_start timestamptz := date_trunc('month', now() AT TIME ZONE tz) AT TIME ZONE tz;
BEGIN
  v_code := regexp_replace(v_code, '^ca-', '');
  SELECT * INTO v_row FROM campus_ambassadors WHERE code = v_code;
  IF NOT FOUND THEN RETURN NULL; END IF;
  v_ref := 'ca-' || v_code;
  RETURN (
    SELECT jsonb_build_object(
      'code', v_row.code,
      'first_name', split_part(v_row.full_name, ' ', 1),
      'college', v_row.college,
      'status', v_row.status,
      'visitors_total', count(DISTINCT visitor_id) FILTER (WHERE event = 'page_view'),
      'visitors_month', count(DISTINCT visitor_id) FILTER (WHERE event = 'page_view' AND created_at >= m_start),
      'applies_total',  count(*) FILTER (WHERE event = 'apply_click'),
      'applies_month',  count(*) FILTER (WHERE event = 'apply_click' AND created_at >= m_start)
    )
    FROM site_events WHERE lower(source) = v_ref
  );
END $$;

REVOKE ALL ON FUNCTION public.ambassador_stats(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ambassador_stats(text) TO anon, authenticated;

-- ---------------------------------------------------------------------
-- Public top 10 (approved only). Shows first name + college, nothing else.
-- p_days = 0 means "this month" (India time).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ambassador_leaderboard(p_days int DEFAULT 0)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH since AS (
    SELECT CASE WHEN coalesce(p_days, 0) <= 0
      THEN date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'
      ELSE now() - make_interval(days => least(p_days, 365)) END AS t
  ), counts AS (
    SELECT a.code, split_part(a.full_name, ' ', 1) AS first_name, a.college,
           count(DISTINCT e.visitor_id) AS visitors
    FROM campus_ambassadors a
    JOIN site_events e ON lower(e.source) = 'ca-' || a.code AND e.event = 'page_view'
    WHERE a.status = 'approved' AND e.created_at >= (SELECT t FROM since)
    GROUP BY a.code, a.full_name, a.college
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('first_name', first_name, 'college', college, 'visitors', visitors)
                            ORDER BY visitors DESC), '[]'::jsonb)
  FROM (SELECT * FROM counts ORDER BY visitors DESC LIMIT 10) x;
$$;

REVOKE ALL ON FUNCTION public.ambassador_leaderboard(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ambassador_leaderboard(int) TO anon, authenticated;

-- ---------------------------------------------------------------------
-- Admin list: every application with visitors / applies in the period.
-- p_days = 0 means all time.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ambassador_admin_list(p_days int DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  t_start timestamptz := CASE WHEN coalesce(p_days, 0) <= 0 THEN '-infinity'::timestamptz
                              ELSE now() - make_interval(days => least(p_days, 365)) END;
  result jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can read ambassadors' USING ERRCODE = '42501';
  END IF;
  WITH ev AS (
    SELECT substr(lower(source), 4) AS code, event, visitor_id
    FROM site_events
    WHERE source IS NOT NULL AND lower(source) LIKE 'ca-%' AND created_at >= t_start
  ), agg AS (
    SELECT code,
           count(DISTINCT visitor_id) FILTER (WHERE event = 'page_view') AS visitors,
           count(*) FILTER (WHERE event = 'apply_click') AS applies
    FROM ev GROUP BY code
  )
  SELECT coalesce(jsonb_agg(row_to_json(x) ORDER BY x.visitors DESC, x.created_at DESC), '[]'::jsonb) INTO result
  FROM (
    SELECT a.id, a.created_at, a.code, a.full_name, a.email, a.phone, a.college, a.city,
           a.course, a.grad_year, a.linkedin, a.motivation, a.status, a.admin_note,
           coalesce(g.visitors, 0) AS visitors, coalesce(g.applies, 0) AS applies
    FROM campus_ambassadors a LEFT JOIN agg g ON g.code = a.code
  ) x;
  RETURN result;
END $$;

REVOKE ALL ON FUNCTION public.ambassador_admin_list(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ambassador_admin_list(int) TO authenticated;

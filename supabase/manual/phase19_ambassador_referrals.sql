-- =====================================================================
-- JobsScope - Phase 19: Ambassador invites ambassadors (referrals)
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes no data.
--
-- What it adds:
--   * campus_ambassadors.referred_by  - code of the ambassador who invited
--   * apply_campus_ambassador(...) now accepts p_referred_by (optional)
--   * ambassador_stats(code) now also returns "recruits" (team size)
--   * ambassador_admin_list(days) now also returns referred_by + recruits
-- Rejected applications never count in anyone's team.
-- =====================================================================

ALTER TABLE public.campus_ambassadors
  ADD COLUMN IF NOT EXISTS referred_by text CHECK (referred_by IS NULL OR referred_by ~ '^[a-z0-9]{4,16}$');
CREATE INDEX IF NOT EXISTS campus_ambassadors_referred_by_idx
  ON public.campus_ambassadors (referred_by) WHERE referred_by IS NOT NULL;

-- The old 9-argument version is replaced by one with an optional 10th argument.
-- Old website code that sends 9 arguments keeps working (p_referred_by defaults to NULL).
DROP FUNCTION IF EXISTS public.apply_campus_ambassador(text,text,text,text,text,text,text,text,text);

CREATE OR REPLACE FUNCTION public.apply_campus_ambassador(
  p_full_name text, p_email text, p_phone text, p_college text, p_city text,
  p_course text DEFAULT NULL, p_grad_year text DEFAULT NULL,
  p_linkedin text DEFAULT NULL, p_motivation text DEFAULT NULL,
  p_referred_by text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  v_name  text := trim(coalesce(p_full_name, ''));
  v_ref   text := regexp_replace(regexp_replace(lower(trim(coalesce(p_referred_by, ''))), '^ca-', ''), '[^a-z0-9]', '', 'g');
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

  -- Only keep the inviter if that ambassador really exists and is not rejected.
  IF v_ref = '' OR NOT EXISTS (SELECT 1 FROM campus_ambassadors WHERE code = v_ref AND status <> 'rejected') THEN
    v_ref := NULL;
  END IF;

  v_base := left(regexp_replace(lower(split_part(v_name, ' ', 1)), '[^a-z0-9]', '', 'g'), 8);
  IF char_length(v_base) < 2 THEN v_base := 'ca'; END IF;
  LOOP
    v_code := v_base || substr(md5(random()::text || clock_timestamp()::text), 1, 4);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM campus_ambassadors WHERE code = v_code);
    i := i + 1;
    IF i > 20 THEN RAISE EXCEPTION 'Please try again'; END IF;
  END LOOP;

  INSERT INTO campus_ambassadors (code, full_name, email, phone, college, city, course, grad_year, linkedin, motivation, referred_by)
  VALUES (v_code, left(v_name, 80), v_email, left(v_phone, 20), left(trim(p_college), 140), left(trim(p_city), 60),
          nullif(left(trim(coalesce(p_course, '')), 80), ''), nullif(left(trim(coalesce(p_grad_year, '')), 10), ''),
          nullif(left(trim(coalesce(p_linkedin, '')), 200), ''), nullif(left(trim(coalesce(p_motivation, '')), 600), ''),
          v_ref);

  RETURN jsonb_build_object('code', v_code, 'status', 'pending', 'existing', false);
END $$;

REVOKE ALL ON FUNCTION public.apply_campus_ambassador(text,text,text,text,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_campus_ambassador(text,text,text,text,text,text,text,text,text,text) TO anon, authenticated;

-- ---------------------------------------------------------------------
-- Ambassador's own numbers, now with team size ("recruits").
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
      'applies_month',  count(*) FILTER (WHERE event = 'apply_click' AND created_at >= m_start),
      'recruits', (SELECT count(*) FROM campus_ambassadors r
                   WHERE r.referred_by = v_row.code AND r.status <> 'rejected')
    )
    FROM site_events WHERE lower(source) = v_ref
  );
END $$;

REVOKE ALL ON FUNCTION public.ambassador_stats(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ambassador_stats(text) TO anon, authenticated;

-- ---------------------------------------------------------------------
-- Admin list, now with referred_by and recruits.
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
  ), team AS (
    SELECT referred_by AS code, count(*) AS recruits
    FROM campus_ambassadors
    WHERE referred_by IS NOT NULL AND status <> 'rejected'
    GROUP BY referred_by
  )
  SELECT coalesce(jsonb_agg(row_to_json(x) ORDER BY x.visitors DESC, x.created_at DESC), '[]'::jsonb) INTO result
  FROM (
    SELECT a.id, a.created_at, a.code, a.full_name, a.email, a.phone, a.college, a.city,
           a.course, a.grad_year, a.linkedin, a.motivation, a.status, a.admin_note,
           a.referred_by,
           coalesce(g.visitors, 0) AS visitors, coalesce(g.applies, 0) AS applies,
           coalesce(t.recruits, 0) AS recruits
    FROM campus_ambassadors a
    LEFT JOIN agg g ON g.code = a.code
    LEFT JOIN team t ON t.code = a.code
  ) x;
  RETURN result;
END $$;

REVOKE ALL ON FUNCTION public.ambassador_admin_list(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ambassador_admin_list(int) TO authenticated;

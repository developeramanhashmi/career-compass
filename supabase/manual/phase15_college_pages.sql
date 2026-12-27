-- =====================================================================
-- JobsScope - Phase 15: College pages (jobsscope.in/colleges/<name>)
-- Run ONCE:  Supabase -> SQL Editor -> New query -> paste everything -> Run
-- Safe to run again. Deletes nothing that already exists.
--
-- What it adds:
--   * college_pages table. Only admins can read it directly
--     (it holds the contact person's email and phone).
--   * request_college_page(...)  - public: a college asks for its page
--   * list_college_pages()       - public: approved colleges only, no contact details
--   * college_admin_list(days)   - admin: every request + visitors from
--                                  that college's widget and links
--
-- A college page goes live only after an admin approves it.
-- Visitors are counted from site_events: a visit counts for a college
-- when it arrived on a link with ?ref=widget-<slug> (the widget and the
-- admin "Link" button use this) or opened /colleges/<slug> directly.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.college_pages (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     timestamptz NOT NULL DEFAULT now(),
  slug           text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  name           text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 140),
  city           text NOT NULL CHECK (char_length(city) BETWEEN 2 AND 60),
  website        text CHECK (char_length(website) <= 200),
  contact_name   text CHECK (char_length(contact_name) <= 80),
  contact_role   text CHECK (char_length(contact_role) <= 60),
  contact_email  text CHECK (char_length(contact_email) <= 120),
  contact_phone  text CHECK (char_length(contact_phone) <= 20),
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  approved_at    timestamptz,
  admin_note     text CHECK (char_length(admin_note) <= 400)
);

CREATE INDEX IF NOT EXISTS college_pages_status_idx ON public.college_pages (status, approved_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS college_pages_name_city_key ON public.college_pages (lower(name), lower(city));
CREATE INDEX IF NOT EXISTS site_events_source_idx ON public.site_events (lower(source)) WHERE source IS NOT NULL;

ALTER TABLE public.college_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.college_pages FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.college_pages TO authenticated;

DROP POLICY IF EXISTS "college_pages: admins read" ON public.college_pages;
CREATE POLICY "college_pages: admins read" ON public.college_pages
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "college_pages: admins add" ON public.college_pages;
CREATE POLICY "college_pages: admins add" ON public.college_pages
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "college_pages: admins update" ON public.college_pages;
CREATE POLICY "college_pages: admins update" ON public.college_pages
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "college_pages: admins delete" ON public.college_pages;
CREATE POLICY "college_pages: admins delete" ON public.college_pages
  FOR DELETE TO authenticated USING (public.is_admin());

-- Approving sets approved_at; going back to pending/rejected clears it.
CREATE OR REPLACE FUNCTION public.college_pages_set_approved()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
    NEW.approved_at := now();
  ELSIF NEW.status <> 'approved' THEN
    NEW.approved_at := NULL;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS college_pages_approved ON public.college_pages;
CREATE TRIGGER college_pages_approved BEFORE INSERT OR UPDATE OF status ON public.college_pages
  FOR EACH ROW EXECUTE FUNCTION public.college_pages_set_approved();

-- ---------------------------------------------------------------------
-- Make a short address from the name: "ABC Institute of Technology" -> "abc-institute-of-technology"
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.college_slug(p_name text, p_city text)
RETURNS text LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE
  base text;
  cand text;
  i    int := 1;
BEGIN
  base := trim(both '-' from left(regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]+', '-', 'g'), 40));
  IF char_length(base) < 3 THEN base := 'college'; END IF;
  cand := base;
  IF EXISTS (SELECT 1 FROM college_pages WHERE slug = cand) THEN
    cand := trim(both '-' from left(base, 39 - char_length(regexp_replace(lower(p_city), '[^a-z0-9]+', '', 'g')))) || '-' ||
            left(regexp_replace(lower(coalesce(p_city, '')), '[^a-z0-9]+', '', 'g'), 20);
  END IF;
  WHILE EXISTS (SELECT 1 FROM college_pages WHERE slug = cand) OR cand !~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' LOOP
    i := i + 1;
    cand := trim(both '-' from left(base, 36)) || '-' || i;
    IF i > 50 THEN RAISE EXCEPTION 'Please try again'; END IF;
  END LOOP;
  RETURN cand;
END $$;

REVOKE ALL ON FUNCTION public.college_slug(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.college_slug(text, text) TO authenticated;

-- ---------------------------------------------------------------------
-- A college (placement cell, faculty or student) asks for its page.
-- Same college + city again returns the existing address.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_college_page(
  p_name text, p_city text, p_website text DEFAULT NULL,
  p_contact_name text DEFAULT NULL, p_contact_role text DEFAULT NULL,
  p_contact_email text DEFAULT NULL, p_contact_phone text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name  text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_city  text := regexp_replace(trim(coalesce(p_city, '')), '\s+', ' ', 'g');
  v_email text := lower(trim(coalesce(p_contact_email, '')));
  v_site  text := trim(coalesce(p_website, ''));
  v_row   college_pages%ROWTYPE;
  v_slug  text;
BEGIN
  IF char_length(v_name) < 3 THEN
    RAISE EXCEPTION 'Please enter the full college name' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_city) < 2 THEN
    RAISE EXCEPTION 'Please enter the city' USING ERRCODE = '22023';
  END IF;
  -- Admins can add a college without a contact email.
  IF NOT (v_email = '' AND coalesce(public.is_admin(), false))
     AND v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Please enter a valid email' USING ERRCODE = '22023';
  END IF;
  IF v_site <> '' AND v_site !~* '^https?://' THEN v_site := 'https://' || v_site; END IF;

  SELECT * INTO v_row FROM college_pages WHERE lower(name) = lower(v_name) AND lower(city) = lower(v_city);
  IF FOUND THEN
    RETURN jsonb_build_object('slug', v_row.slug, 'status', v_row.status, 'existing', true);
  END IF;

  -- Simple flood guard: at most 20 new requests in 10 minutes site-wide.
  IF (SELECT count(*) FROM college_pages WHERE created_at > now() - interval '10 minutes') >= 20 THEN
    RAISE EXCEPTION 'Too many requests right now, please try again in a few minutes' USING ERRCODE = '53400';
  END IF;

  v_slug := public.college_slug(v_name, v_city);
  INSERT INTO college_pages (slug, name, city, website, contact_name, contact_role, contact_email, contact_phone)
  VALUES (v_slug, left(v_name, 140), left(v_city, 60), nullif(left(v_site, 200), ''),
          nullif(left(trim(coalesce(p_contact_name, '')), 80), ''),
          nullif(left(trim(coalesce(p_contact_role, '')), 60), ''),
          nullif(left(v_email, 120), ''),
          nullif(left(regexp_replace(coalesce(p_contact_phone, ''), '[^0-9+]', '', 'g'), 20), ''));

  RETURN jsonb_build_object('slug', v_slug, 'status', 'pending', 'existing', false);
END $$;

REVOKE ALL ON FUNCTION public.request_college_page(text,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_college_page(text,text,text,text,text,text,text) TO anon, authenticated;

-- ---------------------------------------------------------------------
-- Public list of approved college pages. No contact details.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_college_pages()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'slug', slug, 'name', name, 'city', city, 'website', website,
           'approved_at', approved_at) ORDER BY approved_at DESC), '[]'::jsonb)
  FROM college_pages WHERE status = 'approved';
$$;

REVOKE ALL ON FUNCTION public.list_college_pages() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_college_pages() TO anon, authenticated;

-- ---------------------------------------------------------------------
-- Admin list with visitors and apply clicks from each college's links.
-- p_days = 0 means all time.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.college_admin_list(p_days int DEFAULT 30)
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
    RAISE EXCEPTION 'Only admins can read college pages' USING ERRCODE = '42501';
  END IF;
  WITH ev AS (
    -- A visit belongs to a college when it came from its widget/links (?ref=widget-<slug>)
    -- or opened its page directly (/colleges/<slug>, e.g. from Google).
    SELECT coalesce(
             CASE WHEN lower(source) LIKE 'widget-%' THEN substr(lower(source), 8) END,
             CASE WHEN path LIKE '/colleges/%' THEN split_part(substr(path, 11), '?', 1) END
           ) AS slug, event, visitor_id
    FROM site_events
    WHERE created_at >= t_start
      AND ((source IS NOT NULL AND lower(source) LIKE 'widget-%') OR path LIKE '/colleges/%')
  ), agg AS (
    SELECT slug,
           count(DISTINCT visitor_id) FILTER (WHERE event = 'page_view') AS visitors,
           count(*) FILTER (WHERE event = 'apply_click') AS applies
    FROM ev GROUP BY slug
  )
  SELECT coalesce(jsonb_agg(row_to_json(x) ORDER BY x.created_at DESC), '[]'::jsonb) INTO result
  FROM (
    SELECT c.*, coalesce(g.visitors, 0) AS visitors, coalesce(g.applies, 0) AS applies
    FROM college_pages c LEFT JOIN agg g ON g.slug = c.slug
  ) x;
  RETURN result;
END $$;

REVOKE ALL ON FUNCTION public.college_admin_list(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.college_admin_list(int) TO authenticated;

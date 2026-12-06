-- Backward-compatible Community Services migration.
-- Apply to the active PostgreSQL database before deploying the application changes.

ALTER TABLE public.community_profiles
  ADD COLUMN IF NOT EXISTS background TEXT;

-- Existing applicants remain private unless they explicitly opt in.
ALTER TABLE public.community_profiles
  ADD COLUMN IF NOT EXISTS submitter_email_public BOOLEAN NOT NULL DEFAULT FALSE;

-- Affiliation is granted by admins only; historical profiles default to false.
ALTER TABLE public.community_profiles
  ADD COLUMN IF NOT EXISTS is_booklu_affiliated BOOLEAN NOT NULL DEFAULT FALSE;

-- Add restrictive guards alongside the existing approval/admin policies so
-- other permissive profile policies cannot let applicants assign affiliation.
ALTER TABLE public.community_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only admins may assign Booklu affiliation on insert"
  ON public.community_profiles;
CREATE POLICY "Only admins may assign Booklu affiliation on insert"
  ON public.community_profiles
  AS RESTRICTIVE
  FOR INSERT
  TO PUBLIC
  WITH CHECK (
    NOT is_booklu_affiliated
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
        AND users.role = 'admin'::user_role
    )
  );

DROP POLICY IF EXISTS "Only admins may change Booklu affiliation"
  ON public.community_profiles;
CREATE POLICY "Only admins may change Booklu affiliation"
  ON public.community_profiles
  AS RESTRICTIVE
  FOR UPDATE
  TO PUBLIC
  USING (
    NOT is_booklu_affiliated
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
        AND users.role = 'admin'::user_role
    )
  )
  WITH CHECK (
    NOT is_booklu_affiliated
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
        AND users.role = 'admin'::user_role
    )
  );

-- The admin save RPC runs as authenticated and writes this field. RLS above
-- still limits a successful true value or change to a verified admin.
GRANT INSERT (is_booklu_affiliated), UPDATE (is_booklu_affiliated)
  ON TABLE public.community_profiles TO authenticated;

CREATE TABLE IF NOT EXISTS public.community_profile_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.community_profiles(id) ON DELETE CASCADE,
  role_label TEXT NOT NULL,
  service_name TEXT NOT NULL,
  description TEXT NOT NULL,
  pricing TEXT,
  pricing_type TEXT CHECK (pricing_type IS NULL OR pricing_type IN ('fixed', 'starting_from', 'hourly', 'custom_quote')),
  turnaround_time TEXT,
  requirements TEXT,
  deliverables TEXT,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS community_profile_services_profile_order_idx
  ON public.community_profile_services (profile_id, sort_order, created_at);

ALTER TABLE public.community_profile_services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view approved community services" ON public.community_profile_services;
CREATE POLICY "Public can view approved community services"
  ON public.community_profile_services
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.id = profile_id
        AND (
          cp.status = 'approved'
          OR EXISTS (
            SELECT 1 FROM public.users
            WHERE users.id = auth.uid()
              AND users.role = 'admin'::user_role
          )
        )
    )
  );

DROP POLICY IF EXISTS "Allow service submission for pending profiles" ON public.community_profile_services;
CREATE POLICY "Allow service submission for pending profiles"
  ON public.community_profile_services
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.id = profile_id
        AND cp.status = 'pending'
    )
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
        AND users.role = 'admin'::user_role
    )
  );

DROP POLICY IF EXISTS "Admins can update community services" ON public.community_profile_services;
CREATE POLICY "Admins can update community services"
  ON public.community_profile_services
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
        AND users.role = 'admin'::user_role
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
        AND users.role = 'admin'::user_role
    )
  );

DROP POLICY IF EXISTS "Admins can delete community services" ON public.community_profile_services;
CREATE POLICY "Admins can delete community services"
  ON public.community_profile_services
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
        AND users.role = 'admin'::user_role
    )
  );

GRANT SELECT ON public.community_profile_services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.community_profile_services TO authenticated;

-- Public profile consumers receive a masked email value. Admin pages continue
-- to read the underlying table and can manage both the address and opt-in.
CREATE OR REPLACE VIEW public.community_public_profiles
  WITH (security_barrier = TRUE)
AS
SELECT
  id,
  name,
  role_labels,
  bio,
  background,
  photo_url,
  instagram_url,
  youtube_url,
  twitter_url,
  facebook_url,
  website_url,
  mentioned_books,
  pricing,
  completion_time,
  revision_policy,
  final_deliverables,
  customer_requirements,
  CASE WHEN submitter_email_public THEN submitter_email ELSE NULL END AS submitter_email,
  status,
  display_order,
  created_at,
  is_booklu_affiliated
FROM public.community_profiles
WHERE status = 'approved';

GRANT SELECT ON public.community_public_profiles TO anon, authenticated;

-- Prevent direct PostgREST reads of the stored email address. Public and
-- authenticated clients receive only non-sensitive columns; public profile
-- pages use the masked view above. Admins read the full row via the RPC below.
REVOKE SELECT ON TABLE public.community_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id,
  name,
  role_labels,
  bio,
  background,
  photo_url,
  instagram_url,
  youtube_url,
  twitter_url,
  facebook_url,
  website_url,
  mentioned_books,
  pricing,
  completion_time,
  revision_policy,
  final_deliverables,
  customer_requirements,
  status,
  display_order,
  created_at
) ON TABLE public.community_profiles TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_community_profiles_for_admin(
  p_profile_id UUID DEFAULT NULL
)
RETURNS SETOF public.community_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.users AS u
    WHERE u.id = auth.uid() AND u.role = 'admin'::user_role
  ) THEN
    RAISE EXCEPTION 'Only admins can view private community profile details.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT cp.* FROM public.community_profiles AS cp
    WHERE p_profile_id IS NULL OR cp.id = p_profile_id
    ORDER BY cp.display_order ASC NULLS LAST, cp.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_community_profiles_for_admin(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_community_profiles_for_admin(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_community_profiles_for_admin(UUID) TO authenticated;

-- The public application submission route uses DATABASE_URL through pg.Pool.
-- booklu_app is the app database role used by the existing PostgreSQL setup.
-- It needs only the columns written by that route; UUID/timestamp defaults
-- require no sequence privileges.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') THEN
    -- The application role submits pending applications, but affiliation is
    -- exclusively admin controlled. Replace any table-level insert grant
    -- with the exact application columns (excluding is_booklu_affiliated).
    REVOKE INSERT ON TABLE public.community_profiles FROM booklu_app;
    GRANT INSERT (
      name, role_labels, bio, background, photo_url, instagram_url,
      youtube_url, twitter_url, facebook_url, website_url, mentioned_books,
      pricing, completion_time, revision_policy, final_deliverables,
      customer_requirements, submitter_email, submitter_email_public,
      submitter_user_id, status
    ) ON TABLE public.community_profiles TO booklu_app;
    GRANT SELECT (id, status)
      ON TABLE public.community_profiles TO booklu_app;
    GRANT INSERT (
      profile_id,
      role_label,
      service_name,
      description,
      pricing,
      pricing_type,
      turnaround_time,
      requirements,
      deliverables,
      notes,
      sort_order
    ) ON TABLE public.community_profile_services TO booklu_app;

    DROP POLICY IF EXISTS "Application role can read pending community profiles"
      ON public.community_profiles;
    CREATE POLICY "Application role can read pending community profiles"
      ON public.community_profiles
      FOR SELECT TO booklu_app
      USING (status = 'pending');

    DROP POLICY IF EXISTS "Application role can submit pending community profiles"
      ON public.community_profiles;
    CREATE POLICY "Application role can submit pending community profiles"
      ON public.community_profiles
      FOR INSERT TO booklu_app
      WITH CHECK (status = 'pending');

    DROP POLICY IF EXISTS "Application role can submit pending community books"
      ON public.community_profile_books;
    CREATE POLICY "Application role can submit pending community books"
      ON public.community_profile_books
      FOR INSERT TO booklu_app
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.community_profiles AS cp
          WHERE cp.id = profile_id AND cp.status = 'pending'
        )
      );
  END IF;
END
$$;

-- The direct DATABASE_URL submission route connects as booklu_app, not as a
-- PostgREST anon/authenticated role. Keep its RLS access limited to services
-- attached to pending applications.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') THEN
    DROP POLICY IF EXISTS "Application role can submit pending community services"
      ON public.community_profile_services;
    CREATE POLICY "Application role can submit pending community services"
      ON public.community_profile_services
      FOR INSERT
      TO booklu_app
      WITH CHECK (
        EXISTS (
          SELECT 1
            FROM public.community_profiles AS cp
           WHERE cp.id = profile_id
             AND cp.status = 'pending'
        )
      );
  END IF;
END
$$;

-- Save the profile, linked books, and services through one PostgREST request.
-- SECURITY INVOKER preserves the caller's authenticated grants and RLS. Any
-- exception rolls back all profile, book-link, and service changes together.
DROP FUNCTION IF EXISTS public.replace_community_profile_services(UUID, JSONB);

CREATE OR REPLACE FUNCTION public.save_community_profile(
  p_profile_id UUID,
  p_profile JSONB,
  p_book_ids UUID[],
  p_services JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_profile_id UUID;
  v_name TEXT;
  v_role_labels TEXT[];
  v_status TEXT;
  v_email TEXT;
  v_email_public BOOLEAN;
  v_allowed_roles TEXT[];
  v_service JSONB;
  v_role_label TEXT;
  v_service_name TEXT;
  v_description TEXT;
  v_pricing TEXT;
  v_pricing_type TEXT;
  v_turnaround_time TEXT;
  v_requirements TEXT;
  v_deliverables TEXT;
  v_notes TEXT;
  v_sort_order INTEGER;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.users AS u
    WHERE u.id = auth.uid() AND u.role = 'admin'::user_role
  ) THEN
    RAISE EXCEPTION 'Only admins can save community profiles.'
      USING ERRCODE = '42501';
  END IF;

  IF p_profile IS NULL OR jsonb_typeof(p_profile) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Profile details must be supplied as an object.'
      USING ERRCODE = '22023';
  END IF;

  v_name := NULLIF(BTRIM(p_profile ->> 'name'), '');
  v_status := COALESCE(NULLIF(p_profile ->> 'status', ''), 'approved');
  v_email := NULLIF(BTRIM(p_profile ->> 'submitter_email'), '');
  v_email_public := COALESCE((p_profile ->> 'submitter_email_public')::BOOLEAN, FALSE)
    AND v_email IS NOT NULL;

  IF v_name IS NULL OR CHAR_LENGTH(v_name) > 200 THEN
    RAISE EXCEPTION 'A profile name is required and must be at most 200 characters.'
      USING ERRCODE = '22023';
  END IF;

  IF v_status NOT IN ('pending', 'approved', 'rejected') THEN
    RAISE EXCEPTION 'Profile status must be pending, approved, or rejected.'
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_profile -> 'role_labels') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Profile roles must be supplied as an array.'
      USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(array_agg(value), ARRAY[]::TEXT[])
    INTO v_role_labels
    FROM jsonb_array_elements_text(p_profile -> 'role_labels') AS labels(value);

  IF cardinality(v_role_labels) = 0
     OR cardinality(v_role_labels) > 11
     OR cardinality(v_role_labels) <> (SELECT COUNT(DISTINCT value) FROM unnest(v_role_labels) AS roles(value))
     OR EXISTS (
       SELECT 1 FROM unnest(v_role_labels) AS roles(value)
       WHERE value IS NULL OR value NOT IN (
         'Editor', 'Proofreader', 'Book Layout', 'Illustrator', 'Cover Designer',
         'Reviewer', 'Promoter', 'Reseller', 'Printer', 'Translator', 'Consultant'
       )
     ) THEN
    RAISE EXCEPTION 'Select one or more valid community roles.'
      USING ERRCODE = '22023';
  END IF;
  v_allowed_roles := v_role_labels;

  IF p_book_ids IS NULL THEN
    p_book_ids := ARRAY[]::UUID[];
  END IF;
  IF cardinality(p_book_ids) > 100 THEN
    RAISE EXCEPTION 'A profile cannot link more than 100 books.'
      USING ERRCODE = '22023';
  END IF;

  IF p_services IS NULL OR jsonb_typeof(p_services) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Services must be supplied as an array.'
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_array_length(p_services) > 12 THEN
    RAISE EXCEPTION 'A profile cannot have more than 12 services.'
      USING ERRCODE = '22023';
  END IF;

  -- Validate all services before making any profile or relationship changes.
  FOR v_service IN SELECT value FROM jsonb_array_elements(p_services) AS item(value)
  LOOP
    IF jsonb_typeof(v_service) IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'Each service must be an object.'
        USING ERRCODE = '22023';
    END IF;

    v_role_label := NULLIF(BTRIM(v_service ->> 'role_label'), '');
    v_service_name := NULLIF(BTRIM(v_service ->> 'service_name'), '');
    v_description := NULLIF(BTRIM(v_service ->> 'description'), '');
    v_pricing := NULLIF(BTRIM(v_service ->> 'pricing'), '');
    v_pricing_type := NULLIF(BTRIM(v_service ->> 'pricing_type'), '');
    v_turnaround_time := NULLIF(BTRIM(v_service ->> 'turnaround_time'), '');
    v_requirements := NULLIF(BTRIM(v_service ->> 'requirements'), '');
    v_deliverables := NULLIF(BTRIM(v_service ->> 'deliverables'), '');
    v_notes := NULLIF(BTRIM(v_service ->> 'notes'), '');

    IF v_role_label IS NULL
       OR NOT (v_role_label = ANY(COALESCE(v_allowed_roles, ARRAY[]::TEXT[]))) THEN
      RAISE EXCEPTION 'Each service role must be selected on the profile.'
        USING ERRCODE = '22023';
    END IF;

    IF v_service_name IS NULL OR CHAR_LENGTH(v_service_name) > 120
       OR v_description IS NULL OR CHAR_LENGTH(v_description) > 1000 THEN
      RAISE EXCEPTION 'Each service requires a name (up to 120 characters) and description (up to 1000 characters).'
        USING ERRCODE = '22023';
    END IF;

    IF (v_pricing_type IS NOT NULL AND v_pricing_type NOT IN ('fixed', 'starting_from', 'hourly', 'custom_quote'))
       OR CHAR_LENGTH(COALESCE(v_pricing, '')) > 160
       OR CHAR_LENGTH(COALESCE(v_turnaround_time, '')) > 160
       OR CHAR_LENGTH(COALESCE(v_requirements, '')) > 500
       OR CHAR_LENGTH(COALESCE(v_deliverables, '')) > 500
       OR CHAR_LENGTH(COALESCE(v_notes, '')) > 1000 THEN
      RAISE EXCEPTION 'A service field is invalid or exceeds its maximum length.'
        USING ERRCODE = '22023';
    END IF;
  END LOOP;

  IF p_profile_id IS NULL THEN
    INSERT INTO public.community_profiles (
      name, role_labels, bio, background, photo_url, instagram_url, youtube_url,
      twitter_url, facebook_url, website_url, mentioned_books, pricing,
      completion_time, revision_policy, final_deliverables, customer_requirements,
      submitter_email, submitter_email_public, submitter_user_id, status,
      display_order, is_booklu_affiliated
    ) VALUES (
      v_name, v_role_labels,
      NULLIF(BTRIM(p_profile ->> 'bio'), ''),
      NULLIF(BTRIM(p_profile ->> 'background'), ''),
      NULLIF(BTRIM(p_profile ->> 'photo_url'), ''),
      NULLIF(BTRIM(p_profile ->> 'instagram_url'), ''),
      NULLIF(BTRIM(p_profile ->> 'youtube_url'), ''),
      NULLIF(BTRIM(p_profile ->> 'twitter_url'), ''),
      NULLIF(BTRIM(p_profile ->> 'facebook_url'), ''),
      NULLIF(BTRIM(p_profile ->> 'website_url'), ''),
      NULLIF(BTRIM(p_profile ->> 'mentioned_books'), ''),
      NULLIF(BTRIM(p_profile ->> 'pricing'), ''),
      NULLIF(BTRIM(p_profile ->> 'completion_time'), ''),
      NULLIF(BTRIM(p_profile ->> 'revision_policy'), ''),
      NULLIF(BTRIM(p_profile ->> 'final_deliverables'), ''),
      NULLIF(BTRIM(p_profile ->> 'customer_requirements'), ''),
      v_email, v_email_public, NULL, v_status,
      NULLIF(p_profile ->> 'display_order', '')::INTEGER,
      COALESCE((p_profile ->> 'is_booklu_affiliated')::BOOLEAN, FALSE)
    ) RETURNING id INTO v_profile_id;
  ELSE
    UPDATE public.community_profiles AS cp
       SET name = v_name,
           role_labels = v_role_labels,
           bio = NULLIF(BTRIM(p_profile ->> 'bio'), ''),
           background = NULLIF(BTRIM(p_profile ->> 'background'), ''),
           photo_url = NULLIF(BTRIM(p_profile ->> 'photo_url'), ''),
           instagram_url = NULLIF(BTRIM(p_profile ->> 'instagram_url'), ''),
           youtube_url = NULLIF(BTRIM(p_profile ->> 'youtube_url'), ''),
           twitter_url = NULLIF(BTRIM(p_profile ->> 'twitter_url'), ''),
           facebook_url = NULLIF(BTRIM(p_profile ->> 'facebook_url'), ''),
           website_url = NULLIF(BTRIM(p_profile ->> 'website_url'), ''),
           mentioned_books = NULLIF(BTRIM(p_profile ->> 'mentioned_books'), ''),
           pricing = NULLIF(BTRIM(p_profile ->> 'pricing'), ''),
           completion_time = NULLIF(BTRIM(p_profile ->> 'completion_time'), ''),
           revision_policy = NULLIF(BTRIM(p_profile ->> 'revision_policy'), ''),
           final_deliverables = NULLIF(BTRIM(p_profile ->> 'final_deliverables'), ''),
           customer_requirements = NULLIF(BTRIM(p_profile ->> 'customer_requirements'), ''),
           submitter_email = v_email,
           submitter_email_public = v_email_public,
           is_booklu_affiliated = COALESCE((p_profile ->> 'is_booklu_affiliated')::BOOLEAN, FALSE),
           status = v_status,
           display_order = NULLIF(p_profile ->> 'display_order', '')::INTEGER
     WHERE cp.id = p_profile_id
     RETURNING cp.id INTO v_profile_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'The community profile no longer exists.'
        USING ERRCODE = 'P0002';
    END IF;
  END IF;

  DELETE FROM public.community_profile_books WHERE profile_id = v_profile_id;
  INSERT INTO public.community_profile_books (profile_id, book_id)
    SELECT v_profile_id, linked.book_id
      FROM (SELECT DISTINCT unnest(p_book_ids) AS book_id) AS linked;

  DELETE FROM public.community_profile_services
   WHERE profile_id = v_profile_id;

  FOR v_service, v_sort_order IN
    SELECT value, (ordinality - 1)::INTEGER
      FROM jsonb_array_elements(p_services) WITH ORDINALITY AS item(value, ordinality)
  LOOP
    INSERT INTO public.community_profile_services (
      profile_id,
      role_label,
      service_name,
      description,
      pricing,
      pricing_type,
      turnaround_time,
      requirements,
      deliverables,
      notes,
      sort_order
    ) VALUES (
      v_profile_id,
      NULLIF(BTRIM(v_service ->> 'role_label'), ''),
      NULLIF(BTRIM(v_service ->> 'service_name'), ''),
      NULLIF(BTRIM(v_service ->> 'description'), ''),
      NULLIF(BTRIM(v_service ->> 'pricing'), ''),
      NULLIF(BTRIM(v_service ->> 'pricing_type'), ''),
      NULLIF(BTRIM(v_service ->> 'turnaround_time'), ''),
      NULLIF(BTRIM(v_service ->> 'requirements'), ''),
      NULLIF(BTRIM(v_service ->> 'deliverables'), ''),
      NULLIF(BTRIM(v_service ->> 'notes'), ''),
      v_sort_order
    );
  END LOOP;

  RETURN v_profile_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_community_profile(UUID, JSONB, UUID[], JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_community_profile(UUID, JSONB, UUID[], JSONB) FROM anon;
GRANT EXECUTE ON FUNCTION public.save_community_profile(UUID, JSONB, UUID[], JSONB) TO authenticated;

NOTIFY pgrst, 'reload schema';

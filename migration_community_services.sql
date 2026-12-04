-- Backward-compatible Community Services migration.
-- Apply to the active PostgreSQL database before deploying the application changes.

ALTER TABLE public.community_profiles
  ADD COLUMN IF NOT EXISTS background TEXT;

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

-- The public application submission route uses DATABASE_URL through pg.Pool.
-- booklu_app is the app database role used by the existing PostgreSQL setup.
-- It needs only the columns written by that route; UUID/timestamp defaults
-- require no sequence privileges.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') THEN
    GRANT INSERT (background)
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

-- Replace a profile's complete service list in one PostgREST request. Because
-- this is SECURITY INVOKER, the caller's authenticated role, grants, and RLS
-- policies remain in force. Any exception rolls back the DELETE and inserts.
CREATE OR REPLACE FUNCTION public.replace_community_profile_services(
  p_profile_id UUID,
  p_services JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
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
  SELECT cp.role_labels
    INTO v_allowed_roles
    FROM public.community_profiles AS cp
   WHERE cp.id = p_profile_id
     AND EXISTS (
       SELECT 1
         FROM public.users AS u
        WHERE u.id = auth.uid()
          AND u.role = 'admin'::user_role
     )
   FOR UPDATE OF cp;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only admins can edit services for an existing community profile.'
      USING ERRCODE = '42501';
  END IF;

  IF p_services IS NULL OR jsonb_typeof(p_services) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Services must be supplied as an array.'
      USING ERRCODE = '22023';
  END IF;

  IF jsonb_array_length(p_services) > 12 THEN
    RAISE EXCEPTION 'A profile cannot have more than 12 services.'
      USING ERRCODE = '22023';
  END IF;

  -- Validate the complete replacement before removing any current rows.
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

  DELETE FROM public.community_profile_services
   WHERE profile_id = p_profile_id;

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
      p_profile_id,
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
END;
$$;

REVOKE ALL ON FUNCTION public.replace_community_profile_services(UUID, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.replace_community_profile_services(UUID, JSONB) FROM anon;
GRANT EXECUTE ON FUNCTION public.replace_community_profile_services(UUID, JSONB) TO authenticated;

NOTIFY pgrst, 'reload schema';

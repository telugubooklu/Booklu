-- PostgreSQL integration check for a disposable database after applying
-- migration_community_services.sql. It does not apply the migration itself.
-- All fixture rows and the temporary failure constraint are rolled back.
\set ON_ERROR_STOP on

BEGIN;

SELECT id AS test_admin_id
  FROM public.users
 WHERE role = 'admin'::user_role
 LIMIT 1
\gset

SELECT id AS test_nonadmin_id
  FROM public.users
 WHERE role <> 'admin'::user_role
 LIMIT 1
\gset

SELECT id AS test_book_id FROM public.books LIMIT 1
\gset

SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') AS booklu_app_exists
\gset

DO $$
BEGIN
  IF NOT (
    SELECT c.relrowsecurity
      FROM pg_class AS c
      JOIN pg_namespace AS n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'community_profiles'
  ) THEN
    RAISE EXCEPTION 'community profile affiliation requires row-level security';
  END IF;

  IF NOT has_column_privilege(
    'authenticated', 'public.community_profile_services', 'profile_id', 'INSERT'
  ) THEN
    RAISE EXCEPTION 'authenticated is missing service insert permission';
  END IF;

  IF NOT has_column_privilege(
    'authenticated', 'public.community_profiles', 'is_booklu_affiliated', 'INSERT'
  ) OR NOT has_column_privilege(
    'authenticated', 'public.community_profiles', 'is_booklu_affiliated', 'UPDATE'
  ) THEN
    RAISE EXCEPTION 'authenticated admin RPC is missing affiliation column permissions';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') THEN
    IF NOT has_column_privilege(
      'booklu_app', 'public.community_profile_services', 'profile_id', 'INSERT'
    ) THEN
      RAISE EXCEPTION 'booklu_app is missing service insert permission';
    END IF;

    IF NOT has_column_privilege(
      'booklu_app', 'public.community_profiles', 'submitter_email_public', 'INSERT'
    ) THEN
      RAISE EXCEPTION 'booklu_app is missing the email opt-in insert permission';
    END IF;

    IF has_column_privilege(
      'booklu_app', 'public.community_profiles', 'is_booklu_affiliated', 'INSERT'
    ) THEN
      RAISE EXCEPTION 'booklu_app must not assign admin-controlled affiliation';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.community_profiles
    WHERE submitter_email_public IS NULL
  ) THEN
    RAISE EXCEPTION 'email visibility must be non-null for existing profiles';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.community_profiles
    WHERE is_booklu_affiliated IS NULL
  ) THEN
    RAISE EXCEPTION 'affiliation must default to false for every existing profile';
  END IF;

  IF has_column_privilege('anon', 'public.community_profiles', 'submitter_email', 'SELECT')
     OR has_column_privilege('authenticated', 'public.community_profiles', 'submitter_email', 'SELECT') THEN
    RAISE EXCEPTION 'non-admin PostgREST roles can read private applicant email columns';
  END IF;

END
$$;

-- anon has no EXECUTE grant.
SET LOCAL ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM public.save_community_profile(NULL, '{"is_booklu_affiliated":true}'::JSONB, ARRAY[]::UUID[], '[]'::JSONB);
    RAISE EXCEPTION 'anon unexpectedly executed the admin save RPC';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM * FROM public.get_community_profiles_for_admin(NULL);
    RAISE EXCEPTION 'anon unexpectedly read private admin profile details';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END
$$;
RESET ROLE;

-- authenticated non-admins have EXECUTE but fail the RPC's admin check.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :'test_nonadmin_id', TRUE);
SELECT set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'test_nonadmin_id', 'role', 'authenticated')::TEXT,
  TRUE
);
DO $$
BEGIN
  BEGIN
    PERFORM public.save_community_profile(NULL, '{"is_booklu_affiliated":true}'::JSONB, ARRAY[]::UUID[], '[]'::JSONB);
    RAISE EXCEPTION 'non-admin unexpectedly executed the admin save RPC';
  EXCEPTION WHEN SQLSTATE '42501' THEN NULL;
  END;
  BEGIN
    PERFORM * FROM public.get_community_profiles_for_admin(NULL);
    RAISE EXCEPTION 'non-admin unexpectedly read private admin profile details';
  EXCEPTION WHEN SQLSTATE '42501' THEN NULL;
  END;
END
$$;

-- A successful call saves profile, book, and service rows together. Omitting
-- the opt-in verifies that a newly submitted legacy email remains private.
SELECT set_config('request.jwt.claim.sub', :'test_admin_id', TRUE);
SELECT set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'test_admin_id', 'role', 'authenticated')::TEXT,
  TRUE
);
SELECT public.save_community_profile(
  NULL,
  '{
    "name":"Community services atomicity test",
    "role_labels":["Editor","Translator"],
    "submitter_email":"private-test@example.test",
    "status":"approved"
  }'::JSONB,
  ARRAY[:'test_book_id'::UUID],
  '[{"role_label":"Editor","service_name":"Initial service","description":"Initial details"},{"role_label":"Translator","service_name":"Initial translation","description":"Translation details"}]'::JSONB
) AS test_profile_id
\gset

SELECT set_config('booklu.test_profile_id', :'test_profile_id', TRUE);
SELECT set_config('booklu.test_book_id', :'test_book_id', TRUE);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.community_profiles
    WHERE id = current_setting('booklu.test_profile_id')::UUID
      AND submitter_email = 'private-test@example.test'
      AND submitter_email_public = FALSE
      AND is_booklu_affiliated = FALSE
  ) THEN
    RAISE EXCEPTION 'the applicant email was not preserved as private by default';
  END IF;

  IF (SELECT COUNT(*) FROM public.community_profile_services
      WHERE profile_id = current_setting('booklu.test_profile_id')::UUID) <> 2 THEN
    RAISE EXCEPTION 'one application profile did not retain both selected services';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.get_community_profiles_for_admin(NULL) AS admin_profile
    WHERE admin_profile.id = current_setting('booklu.test_profile_id')::UUID
      AND admin_profile.submitter_email = 'private-test@example.test'
  ) THEN
    RAISE EXCEPTION 'the authorized admin read RPC did not return the applicant email';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.community_public_profiles
    WHERE id = current_setting('booklu.test_profile_id')::UUID
      AND submitter_email IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'the public view exposed a private applicant email';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.community_profile_books
    WHERE profile_id = current_setting('booklu.test_profile_id')::UUID
      AND book_id = current_setting('booklu.test_book_id')::UUID
  ) THEN
    RAISE EXCEPTION 'the successful RPC did not save the linked book';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.community_profile_services
    WHERE profile_id = current_setting('booklu.test_profile_id')::UUID
      AND service_name = 'Initial service'
  ) THEN
    RAISE EXCEPTION 'the successful RPC did not save the service';
  END IF;
END
$$;

-- Even if another permissive policy allows profile updates, a non-admin may
-- not set the affiliation field directly through PostgREST.
SELECT set_config('request.jwt.claim.sub', :'test_nonadmin_id', TRUE);
SELECT set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'test_nonadmin_id', 'role', 'authenticated')::TEXT,
  TRUE
);
DO $$
DECLARE
  affected_rows INTEGER;
BEGIN
  BEGIN
    UPDATE public.community_profiles
       SET is_booklu_affiliated = TRUE
     WHERE id = current_setting('booklu.test_profile_id')::UUID;
    GET DIAGNOSTICS affected_rows = ROW_COUNT;
    IF affected_rows > 0 THEN
      RAISE EXCEPTION 'a non-admin directly assigned Booklu affiliation';
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END
$$;
SELECT set_config('request.jwt.claim.sub', :'test_admin_id', TRUE);
SELECT set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'test_admin_id', 'role', 'authenticated')::TEXT,
  TRUE
);

-- Explicit opt-in surfaces the preserved address through the public view.
SELECT public.save_community_profile(
  current_setting('booklu.test_profile_id')::UUID,
  '{
    "name":"Community services atomicity baseline",
    "role_labels":["Editor","Translator"],
    "submitter_email":"private-test@example.test",
    "submitter_email_public":true,
    "is_booklu_affiliated":true,
    "status":"approved"
  }'::JSONB,
  ARRAY[:'test_book_id'::UUID],
  '[{"role_label":"Editor","service_name":"Baseline service","description":"Baseline details"},{"role_label":"Translator","service_name":"Baseline translation","description":"Baseline translation details"}]'::JSONB
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.community_public_profiles
    WHERE id = current_setting('booklu.test_profile_id')::UUID
      AND submitter_email = 'private-test@example.test'
      AND is_booklu_affiliated = TRUE
  ) THEN
    RAISE EXCEPTION 'the opted-in email was not displayed by the public view';
  END IF;
END
$$;

-- A late service constraint violation happens after the function has changed
-- the profile and books. The failed RPC must roll back all three data groups.
RESET ROLE;
\if :booklu_app_exists
SET LOCAL ROLE booklu_app;
INSERT INTO public.community_profiles (
  name, role_labels, submitter_email, submitter_email_public, status
)
VALUES (
  'Community application role permission test', ARRAY['Editor'],
  'application-test@example.test', FALSE, 'pending'
)
RETURNING id AS application_test_profile_id
\gset
INSERT INTO public.community_profile_services (
  profile_id, role_label, service_name, description, sort_order
)
VALUES (
  :'application_test_profile_id', 'Editor', 'Application role service',
  'Inserted through the active DATABASE_URL role', 0
);
RESET ROLE;
\endif

ALTER TABLE public.community_profile_services
  ADD CONSTRAINT community_services_test_reject_sentinel
  CHECK (service_name <> '__community_services_test_failure__');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :'test_admin_id', TRUE);
SELECT set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'test_admin_id', 'role', 'authenticated')::TEXT,
  TRUE
);
DO $$
BEGIN
  BEGIN
    PERFORM public.save_community_profile(
      current_setting('booklu.test_profile_id')::UUID,
      '{
        "name":"This update must roll back",
        "role_labels":["Editor"],
        "submitter_email":"private-test@example.test",
        "submitter_email_public":true,
        "is_booklu_affiliated":false,
        "status":"approved"
      }'::JSONB,
      ARRAY[]::UUID[],
      '[
        {"role_label":"Editor","service_name":"Would be first","description":"Insert before failure"},
        {"role_label":"Editor","service_name":"__community_services_test_failure__","description":"Force a constraint violation"}
      ]'::JSONB
    );
    RAISE EXCEPTION 'the forced service failure unexpectedly succeeded';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  IF NOT EXISTS (
    SELECT 1 FROM public.community_profiles
    WHERE id = current_setting('booklu.test_profile_id')::UUID
      AND name = 'Community services atomicity baseline'
  ) THEN
    RAISE EXCEPTION 'profile details were not rolled back';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.community_profiles
    WHERE id = current_setting('booklu.test_profile_id')::UUID
      AND is_booklu_affiliated = TRUE
  ) THEN
    RAISE EXCEPTION 'failed save did not roll back the affiliation change';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.community_profile_books
    WHERE profile_id = current_setting('booklu.test_profile_id')::UUID
      AND book_id = current_setting('booklu.test_book_id')::UUID
  ) THEN
    RAISE EXCEPTION 'book links were not rolled back';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.community_profile_services
    WHERE profile_id = current_setting('booklu.test_profile_id')::UUID
      AND service_name = 'Baseline translation'
  ) THEN
    RAISE EXCEPTION 'failed save did not restore every previous service';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.community_profile_services
    WHERE profile_id = current_setting('booklu.test_profile_id')::UUID
      AND service_name = 'Baseline service'
  ) THEN
    RAISE EXCEPTION 'service entries were not rolled back';
  END IF;
END
$$;

ROLLBACK;

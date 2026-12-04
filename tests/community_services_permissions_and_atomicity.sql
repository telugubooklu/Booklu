-- Manual PostgreSQL integration check for a disposable, migrated test database.
-- Run with psql as a database owner/superuser. All test data and the temporary
-- constraint are rolled back. This script does not apply the migration.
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

SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') AS booklu_app_exists
\gset

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') THEN
    IF NOT has_column_privilege(
      'booklu_app',
      'public.community_profile_services',
      'profile_id',
      'INSERT'
    ) THEN
      RAISE EXCEPTION 'booklu_app lacks the required service insert privilege';
    END IF;
  END IF;
END
$$;

-- Force a late INSERT failure after the function has deleted and inserted an
-- earlier row. The function call must roll back to the previous service list.
ALTER TABLE public.community_profile_services
  ADD CONSTRAINT community_services_test_reject_sentinel
  CHECK (service_name <> '__community_services_test_failure__');

SET LOCAL ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM public.replace_community_profile_services(
      '00000000-0000-0000-0000-000000000000',
      '[]'::JSONB
    );
    RAISE EXCEPTION 'anon unexpectedly executed the admin RPC';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;
END
$$;
RESET ROLE;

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
    PERFORM public.replace_community_profile_services(
      '00000000-0000-0000-0000-000000000000',
      '[]'::JSONB
    );
    RAISE EXCEPTION 'non-admin unexpectedly replaced community services';
  EXCEPTION
    WHEN SQLSTATE '42501' THEN NULL;
  END;
END
$$;

SELECT set_config('request.jwt.claim.sub', :'test_admin_id', TRUE);
SELECT set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'test_admin_id', 'role', 'authenticated')::TEXT,
  TRUE
);

INSERT INTO public.community_profiles (name, role_labels, status)
VALUES ('Community services transaction test', ARRAY['Editor'], 'pending')
RETURNING id AS test_profile_id
\gset

SELECT set_config('booklu.test_profile_id', :'test_profile_id', TRUE);

INSERT INTO public.community_profile_services (
  profile_id, role_label, service_name, description, sort_order
)
VALUES (
  :'test_profile_id', 'Editor', 'Original service', 'Must survive a failed replacement', 0
);

RESET ROLE;
\if :booklu_app_exists
SET LOCAL ROLE booklu_app;
INSERT INTO public.community_profile_services (
  profile_id, role_label, service_name, description, sort_order
)
VALUES (
  :'test_profile_id', 'Editor', 'Application submission', 'Inserted through the app role', 1
);
RESET ROLE;
\endif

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
    PERFORM public.replace_community_profile_services(
      current_setting('booklu.test_profile_id')::UUID,
      '[
        {"role_label":"Editor","service_name":"Replacement","description":"Inserted before failure"},
        {"role_label":"Editor","service_name":"__community_services_test_failure__","description":"Forces a database constraint error"}
      ]'::JSONB
    );
    RAISE EXCEPTION 'service replacement unexpectedly succeeded';
  EXCEPTION
    WHEN check_violation THEN NULL;
  END;

  IF NOT EXISTS (
    SELECT 1
      FROM public.community_profile_services
     WHERE profile_id = current_setting('booklu.test_profile_id')::UUID
       AND service_name = 'Original service'
  ) THEN
    RAISE EXCEPTION 'the original service was lost after a failed replacement';
  END IF;
END
$$;

ROLLBACK;

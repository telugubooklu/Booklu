-- Community Profiles (Editors, Proofreaders, Illustrators, Translators, etc.)
-- Run in Postgres / Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.community_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role_labels TEXT[] NOT NULL DEFAULT '{}'::text[],
  bio TEXT,
  photo_url TEXT,
  instagram_url TEXT,
  youtube_url TEXT,
  twitter_url TEXT,
  facebook_url TEXT,
  website_url TEXT,
  mentioned_books TEXT,
  pricing TEXT,
  completion_time TEXT,
  revision_policy TEXT,
  final_deliverables TEXT,
  customer_requirements TEXT,
  submitter_email TEXT,
  submitter_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  display_order INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS community_profiles_status_idx ON public.community_profiles (status);
CREATE INDEX IF NOT EXISTS community_profiles_display_order_idx ON public.community_profiles (display_order ASC NULLS LAST, created_at DESC);
CREATE INDEX IF NOT EXISTS community_profiles_role_labels_idx ON public.community_profiles USING GIN (role_labels);

CREATE TABLE IF NOT EXISTS public.community_profile_books (
  profile_id UUID REFERENCES public.community_profiles(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (profile_id, book_id)
);

ALTER TABLE public.community_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_profile_books ENABLE ROW LEVEL SECURITY;

-- Public can view approved community profiles; admins can view all
DROP POLICY IF EXISTS "Public can view approved community profiles" ON public.community_profiles;
CREATE POLICY "Public can view approved community profiles"
  ON public.community_profiles
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'approved'
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'::user_role
    )
  );

-- Anyone can submit a pending community profile
DROP POLICY IF EXISTS "Allow public community profile submissions" ON public.community_profiles;
CREATE POLICY "Allow public community profile submissions"
  ON public.community_profiles
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    (
      status = 'pending'
      AND (submitter_user_id IS NULL OR submitter_user_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'::user_role
    )
  );

-- Admins can update/delete community profiles
DROP POLICY IF EXISTS "Admins can update community profiles" ON public.community_profiles;
CREATE POLICY "Admins can update community profiles"
  ON public.community_profiles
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

DROP POLICY IF EXISTS "Admins can delete community profiles" ON public.community_profiles;
CREATE POLICY "Admins can delete community profiles"
  ON public.community_profiles
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'::user_role
    )
  );

-- Junction table policies
DROP POLICY IF EXISTS "Public can view community profile books" ON public.community_profile_books;
CREATE POLICY "Public can view community profile books"
  ON public.community_profile_books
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

DROP POLICY IF EXISTS "Allow inserting community profile books on submission" ON public.community_profile_books;
CREATE POLICY "Allow inserting community profile books on submission"
  ON public.community_profile_books
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.id = profile_id
      AND (
        cp.status = 'pending'
        OR EXISTS (
          SELECT 1 FROM public.users
          WHERE users.id = auth.uid()
          AND users.role = 'admin'::user_role
        )
      )
    )
  );

DROP POLICY IF EXISTS "Admins can delete community profile books" ON public.community_profile_books;
CREATE POLICY "Admins can delete community profile books"
  ON public.community_profile_books
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'::user_role
    )
  );

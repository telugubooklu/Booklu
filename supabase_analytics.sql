-- Self-hosted website analytics table
CREATE TABLE IF NOT EXISTS public.page_views (
  id BIGSERIAL PRIMARY KEY,
  path TEXT NOT NULL,
  referrer TEXT,
  session_id TEXT,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  device_type TEXT,
  country TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON public.page_views (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_path ON public.page_views (path);
CREATE INDEX IF NOT EXISTS idx_page_views_session_id ON public.page_views (session_id);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'booklu_app') THEN
    GRANT ALL ON TABLE public.page_views TO booklu_app;
    GRANT USAGE, SELECT ON SEQUENCE public.page_views_id_seq TO booklu_app;
  END IF;
END
$$;

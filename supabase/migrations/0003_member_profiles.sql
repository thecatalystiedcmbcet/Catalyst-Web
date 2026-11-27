-- Public member profile pages: /2026/{username}

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS website text,
  -- [{ "year": "2023-24", "title": "DAVINCI'S COLLECTIVE - TRIBE" }, ...] oldest first
  ADD COLUMN IF NOT EXISTS history jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Usernames are URL segments: lowercase letters, digits, dot, dash, underscore
ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_username_format;
ALTER TABLE public.members
  ADD CONSTRAINT members_username_format CHECK (username IS NULL OR username ~ '^[a-z0-9._-]+$');

CREATE UNIQUE INDEX IF NOT EXISTS members_username_key
  ON public.members (lower(username)) WHERE username IS NOT NULL;

-- Profile pages live at /{profile_year}/{username}; each new execom gets its own year.

ALTER TABLE public.members ADD COLUMN IF NOT EXISTS profile_year integer;

-- Existing profiles were all published under /2026
UPDATE public.members SET profile_year = 2026
WHERE username IS NOT NULL AND profile_year IS NULL;

ALTER TABLE public.members DROP CONSTRAINT IF EXISTS members_profile_year_range;
ALTER TABLE public.members
  ADD CONSTRAINT members_profile_year_range CHECK (profile_year IS NULL OR profile_year BETWEEN 2000 AND 2100);

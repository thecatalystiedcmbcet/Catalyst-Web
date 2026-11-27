-- site_settings had RLS enabled with no policies, so neither the public footer
-- nor signed-in admins could read it, and admin saves were silently rejected.

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public can read site settings" ON public.site_settings;
CREATE POLICY "public can read site settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

-- Authenticated admins (signed in via /admin/login) can create/update settings.
DROP POLICY IF EXISTS "admins can manage site settings" ON public.site_settings;
CREATE POLICY "admins can manage site settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Placeholder "#" values were seeded originally; clear them so the footer
-- falls back to its defaults instead of rendering dead links.
UPDATE public.site_settings
SET instagram_url = NULLIF(instagram_url, '#'),
    linkedin_url  = NULLIF(linkedin_url, '#'),
    discord_url   = NULLIF(discord_url, '#'),
    youtube_url   = NULLIF(youtube_url, '#')
WHERE id = 'social_links';

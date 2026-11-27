-- Human-readable URLs for events: /events/{slug}

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS slug text;

-- Generate a unique slug from a title (appends -2, -3, ... on collision)
CREATE OR REPLACE FUNCTION public.generate_event_slug(p_title text, p_id uuid)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  base text;
  candidate text;
  n int := 1;
BEGIN
  base := trim(both '-' from regexp_replace(lower(coalesce(p_title, '')), '[^a-z0-9]+', '-', 'g'));
  IF base = '' THEN
    base := 'event';
  END IF;
  candidate := base;
  WHILE EXISTS (SELECT 1 FROM public.events WHERE slug = candidate AND id <> p_id) LOOP
    n := n + 1;
    candidate := base || '-' || n;
  END LOOP;
  RETURN candidate;
END;
$$;

-- Backfill existing events
UPDATE public.events
SET slug = public.generate_event_slug(title, id)
WHERE slug IS NULL;

ALTER TABLE public.events ALTER COLUMN slug SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS events_slug_key ON public.events (slug);

-- Auto-fill slug on insert when not provided (so the admin code needs no changes).
-- Slugs stay stable when the title is edited, so shared links don't break.
CREATE OR REPLACE FUNCTION public.set_event_slug()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := public.generate_event_slug(NEW.title, NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS events_set_slug ON public.events;
CREATE TRIGGER events_set_slug
BEFORE INSERT ON public.events
FOR EACH ROW EXECUTE FUNCTION public.set_event_slug();

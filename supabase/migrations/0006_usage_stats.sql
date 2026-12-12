-- Lets the admin dashboard show how much of the database quota is used.
-- Only the service role (the server-side /api/admin/usage route) may call it;
-- it is not exposed to anon or signed-in browser clients.

CREATE OR REPLACE FUNCTION public.get_db_size()
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pg_database_size(current_database());
$$;

REVOKE ALL ON FUNCTION public.get_db_size() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_db_size() TO service_role;

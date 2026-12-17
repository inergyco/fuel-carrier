-- Any change to an internal admin password ends every existing login for
-- that account, including a raw SQL update and the super-admin seed.
CREATE OR REPLACE FUNCTION bump_user_auth_session_version()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  UPDATE public.users
  SET auth_session_version = public.users.auth_session_version + 1
  WHERE id = NEW.user_id;

  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER admins_password_ends_sessions
AFTER UPDATE OF password_hash ON admins
FOR EACH ROW
WHEN (OLD.password_hash IS DISTINCT FROM NEW.password_hash)
EXECUTE FUNCTION bump_user_auth_session_version();

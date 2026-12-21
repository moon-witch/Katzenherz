-- Never carry a session across a staff role change, including reactivation.
-- The session foreign keys cascade to challenges, enrolments and elevations.
CREATE FUNCTION invalidate_staff_sessions() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.active = OLD.active AND NEW."userId" = OLD."userId" THEN
    RETURN NULL;
  END IF;
  IF TG_OP <> 'INSERT' THEN
    DELETE FROM sessions WHERE "userId" = OLD."userId";
  END IF;
  IF TG_OP <> 'DELETE' THEN
    DELETE FROM sessions WHERE "userId" = NEW."userId";
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER staff_session_boundary
AFTER INSERT OR DELETE OR UPDATE OF active, "userId" ON staff
FOR EACH ROW EXECUTE FUNCTION invalidate_staff_sessions();
--> statement-breakpoint
DELETE FROM sessions WHERE "userId" IN (SELECT "userId" FROM staff WHERE NOT active);

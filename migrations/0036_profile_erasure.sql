-- Ordinary revision deletes and all edits remain forbidden. Only the nested
-- trigger for an audited whole-animal deletion can remove its publications.
CREATE OR REPLACE FUNCTION protect_profile_publication() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' AND pg_trigger_depth()=2 AND EXISTS (
   SELECT FROM profiles WHERE id=OLD.revision AND "animalId"::text=current_setting('kh.erasing',true)
 ) THEN RETURN OLD; END IF;
 RAISE EXCEPTION 'Immutable profile publication';
END $$;
--> statement-breakpoint
CREATE FUNCTION erase_animal_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT FROM audit WHERE target=OLD.id::text AND action='profile-deleted'
     AND id::text=current_setting('kh.erasure_audit',true) AND xmin=pg_current_xact_id()::text::xid)
 THEN RETURN OLD; END IF;
 IF OLD.memorial OR EXISTS (SELECT FROM payment_orders WHERE animal=OLD.id)
 THEN RAISE EXCEPTION 'Protected animal'; END IF;
 PERFORM set_config('kh.erasing',OLD.id::text,true);
 INSERT INTO jobs(kind,operation)
 SELECT 'erase-photo','public:'||p.id::text||CASE WHEN n=0 THEN '' ELSE '/'||n END
 FROM profiles p JOIN profile_publications r ON r.revision=p.id
 CROSS JOIN LATERAL generate_series(0,coalesce(jsonb_array_length(r.content->'gallery'),0)) n
 WHERE p."animalId"=OLD.id;
 INSERT INTO jobs(kind,operation)
 SELECT 'erase-photo','asset:'||id::text FROM profile_assets WHERE animal=OLD.id;
 DELETE FROM profile_publications WHERE revision IN (SELECT id FROM profiles WHERE "animalId"=OLD.id);
 DELETE FROM profiles WHERE "animalId"=OLD.id;
 DELETE FROM profile_assets WHERE animal=OLD.id;
 PERFORM set_config('kh.erasing','',true);
 RETURN OLD;
END $$;
--> statement-breakpoint
CREATE TRIGGER erase_animal_history BEFORE DELETE ON animals
 FOR EACH ROW EXECUTE FUNCTION erase_animal_history();

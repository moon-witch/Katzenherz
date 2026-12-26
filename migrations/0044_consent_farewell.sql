ALTER TABLE sponsor_names ADD COLUMN checkout_origin uuid REFERENCES payment_orders(id);
--> statement-breakpoint
UPDATE sponsor_names n SET checkout_origin=n.pending FROM payment_orders o WHERE o.id=n.pending AND o.rappen>=5000;
--> statement-breakpoint
-- Keep only a version marker after withdrawal, never an old public name.
CREATE TABLE recognition_versions (
 person uuid NOT NULL REFERENCES users(id), animal uuid NOT NULL REFERENCES animals(id),
 version uuid NOT NULL DEFAULT gen_random_uuid(), changed timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(person,animal)
);
--> statement-breakpoint
INSERT INTO recognition_versions(person,animal,changed) SELECT person,animal,consented FROM sponsor_names;
--> statement-breakpoint
CREATE FUNCTION advance_recognition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO recognition_versions(person,animal) VALUES(coalesce(NEW.person,OLD.person),coalesce(NEW.animal,OLD.animal))
 ON CONFLICT(person,animal) DO UPDATE SET version=gen_random_uuid(),changed=clock_timestamp();
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER name_revision AFTER INSERT OR UPDATE OR DELETE ON sponsor_names FOR EACH ROW EXECUTE FUNCTION advance_recognition();
--> statement-breakpoint
-- Retain an outreach snapshot if an unclaimed invitation is subsequently withdrawn.
ALTER TABLE followups ALTER COLUMN contract DROP NOT NULL, ADD COLUMN direct_relationship uuid UNIQUE,
 ADD CHECK ((kind='direct' AND direct_relationship IS NOT NULL AND contract IS NULL)
 OR (kind<>'direct' AND contract IS NOT NULL AND direct_relationship IS NULL));
--> statement-breakpoint
CREATE VIEW direct_outreach AS
 SELECT f.animal,s.relationship,d.email FROM farewells f JOIN direct_sponsorships s ON f.animal=s.animal
 JOIN direct_donors d ON d.id=s.donor
 WHERE d.delivery IN ('accepted','sent','sending') AND s.switched IS NULL
 AND s.starts<= (f.recorded AT TIME ZONE 'Europe/Zurich')::date AND (s.ends IS NULL OR s.ends>=f.died);
--> statement-breakpoint
INSERT INTO followups(animal,direct_relationship,kind,contact)
 SELECT animal,relationship,'direct',email FROM direct_outreach;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION direct_access(uuid,uuid,timestamptz,timestamptz) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT EXISTS (SELECT FROM direct_terms t LEFT JOIN farewells f ON f.animal=t.animal
 WHERE t.person=$1 AND t.animal=$2 AND t.starts <= ($4 AT TIME ZONE 'Europe/Zurich')::date
 AND ((t.switched IS NULL AND (f.recorded IS NULL OR $4<f.recorded)
 AND (t.ends IS NULL OR t.ends >= ($4 AT TIME ZONE 'Europe/Zurich')::date))
 OR ($3 <= $4 AND (f.recorded IS NULL OR $3<f.recorded) AND (t.switched IS NULL OR $3 < t.switched)
 AND ($3 AT TIME ZONE 'Europe/Zurich')::date >= t.starts
 AND (t.ends IS NULL OR ($3 AT TIME ZONE 'Europe/Zurich')::date<=t.ends))))
$$;

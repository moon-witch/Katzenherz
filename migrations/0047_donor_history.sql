CREATE TABLE direct_past_terms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), donor uuid NOT NULL REFERENCES direct_donors(id),
 animal uuid NOT NULL REFERENCES animals(id), relationship uuid NOT NULL,
 starts date NOT NULL, ends date NOT NULL CHECK(ends>=starts), amount int NOT NULL CHECK(amount>0),
 actor uuid NOT NULL REFERENCES users(id), recorded timestamptz NOT NULL DEFAULT now(),
 UNIQUE(donor,animal,starts)
);
--> statement-breakpoint
CREATE OR REPLACE VIEW direct_terms AS
 SELECT d.member AS person, s.animal, s.starts, least(s.ends, (s.switched AT TIME ZONE 'Europe/Zurich')::date) as ends, s.switched
 FROM direct_donors d JOIN direct_sponsorships s ON s.donor=d.id WHERE d.member IS NOT NULL
 UNION ALL SELECT d.member,p.animal,p.starts,p.ends,NULL::timestamptz FROM direct_past_terms p JOIN direct_donors d ON d.id=p.donor;
--> statement-breakpoint
CREATE TABLE transfer_evidence(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),donor uuid NOT NULL REFERENCES direct_donors(id),
 reference text NOT NULL CHECK(length(trim(reference)) BETWEEN 1 AND 120), paid date NOT NULL,
 amount int NOT NULL CHECK(amount>=0), purpose text NOT NULL, actor uuid REFERENCES users(id),
 replaces uuid UNIQUE REFERENCES transfer_evidence(id), recorded timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX original_bank_reference ON transfer_evidence(lower(reference)) WHERE replaces IS NULL;
--> statement-breakpoint
CREATE VIEW current_transfers AS SELECT t.* FROM transfer_evidence t WHERE NOT EXISTS(SELECT FROM transfer_evidence n WHERE n.replaces=t.id);
--> statement-breakpoint
CREATE FUNCTION normalize_transfers() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.member IS NOT NULL THEN
 INSERT INTO transfer_evidence(donor,reference,paid,amount,purpose)
 SELECT NEW.id,'legacy-'||NEW.id||'-'||i,(item->>'date')::date,(item->>'amount')::integer,coalesce(item->>'purpose','')
 FROM jsonb_array_elements(NEW.history) WITH ORDINALITY AS h(item,i) ON CONFLICT DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER normalize_bank_history AFTER INSERT OR UPDATE OF member ON direct_donors FOR EACH ROW EXECUTE FUNCTION normalize_transfers();
--> statement-breakpoint
UPDATE direct_donors SET member=member WHERE member IS NOT NULL;
--> statement-breakpoint
CREATE FUNCTION donor_history(uuid) RETURNS jsonb LANGUAGE sql STABLE AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('date',paid,'purpose',purpose,'amount',amount) ORDER BY paid,id),'[]') FROM current_transfers WHERE donor=$1 AND amount>0
$$;

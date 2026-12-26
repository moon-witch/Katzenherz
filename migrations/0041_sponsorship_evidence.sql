-- Fail the upgrade rather than reinterpret inconsistent historical payments.
DO $$ BEGIN
 IF EXISTS (SELECT FROM coverage c JOIN ledger l ON l.id=c.entry
 WHERE (l.intent,l.period) IS DISTINCT FROM (c.contract,c.period)
 OR NOT l.accepted OR l.amount<=0 OR l.currency<>'CHF') THEN
 RAISE EXCEPTION 'Reconcile invalid historical coverage before upgrading'; END IF;
END $$;
--> statement-breakpoint
ALTER TABLE ledger ADD UNIQUE(id,intent,period);
--> statement-breakpoint
ALTER TABLE coverage ADD UNIQUE(entry), ADD FOREIGN KEY(entry,contract,period)
 REFERENCES ledger(id,intent,period);
--> statement-breakpoint
CREATE FUNCTION paid_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM ledger WHERE id=NEW.entry AND accepted AND amount>0 AND currency='CHF') THEN
 RAISE EXCEPTION 'Expected an accepted positive CHF entry' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER validate_evidence BEFORE INSERT OR UPDATE ON coverage FOR EACH ROW EXECUTE FUNCTION paid_evidence();
--> statement-breakpoint
CREATE FUNCTION guard_paid_entry() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT FROM coverage WHERE entry=OLD.id) THEN RAISE EXCEPTION 'Use compensating entries for paid periods'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER keep_paid_entry BEFORE UPDATE ON ledger FOR EACH ROW EXECUTE FUNCTION guard_paid_entry();
--> statement-breakpoint
ALTER TABLE direct_sponsorships ADD COLUMN relationship uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
 ADD CHECK(switched IS NULL OR online IS NOT NULL);
--> statement-breakpoint
CREATE FUNCTION check_direct_switch() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.online IS NOT NULL AND NOT EXISTS(
 SELECT FROM direct_donors d JOIN payment_orders o ON o.payer=d.member
 WHERE d.id=NEW.donor AND o.id=NEW.online AND o.animal=NEW.animal
 AND NOT EXISTS(SELECT FROM gifts WHERE contract=o.id)
 AND (NEW.switched IS NULL OR EXISTS(SELECT FROM coverage WHERE contract=o.id AND period=0))
 ) THEN RAISE EXCEPTION 'Direct switch requires matching monthly evidence' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER validate_direct_switch BEFORE INSERT OR UPDATE ON direct_sponsorships FOR EACH ROW EXECUTE FUNCTION check_direct_switch();
--> statement-breakpoint
UPDATE direct_sponsorships SET online=online WHERE online IS NOT NULL;
--> statement-breakpoint
-- Retain agreement choices separately from received money, including edits within one period.
CREATE TABLE contribution_terms(
 version bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 contract uuid NOT NULL REFERENCES payment_orders(id),
 effective_period integer NOT NULL CHECK(effective_period>=0),
 amount integer NOT NULL CHECK(amount>=1500),
 policy text NOT NULL DEFAULT 'monthly-v1',
 recorded timestamptz NOT NULL DEFAULT clock_timestamp()
);
--> statement-breakpoint
CREATE INDEX term_lookup ON contribution_terms(contract,effective_period DESC,version DESC);
--> statement-breakpoint
INSERT INTO contribution_terms(contract,effective_period,amount,recorded)
 SELECT c.contract,c.period,l.amount,l.booked FROM coverage c JOIN ledger l ON l.id=c.entry;
--> statement-breakpoint
INSERT INTO contribution_terms(contract,effective_period,amount)
 SELECT contract,period+1,"nextAmount" FROM mandates WHERE "nextAmount" IS NOT NULL;
--> statement-breakpoint
CREATE FUNCTION record_terms() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' OR OLD."nextAmount" IS DISTINCT FROM NEW."nextAmount" THEN
 INSERT INTO contribution_terms(contract,effective_period,amount)
 SELECT NEW.contract,CASE WHEN TG_OP='INSERT' THEN 0 ELSE NEW.period+1 END,coalesce(NEW."nextAmount",rappen)
 FROM payment_orders WHERE id=NEW.contract;
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER mandate_terms AFTER INSERT OR UPDATE OF "nextAmount" ON mandates FOR EACH ROW EXECUTE FUNCTION record_terms();
--> statement-breakpoint
CREATE VIEW sponsorship_records AS
 SELECT coalesce(s.relationship,o.id) relationship,o.id AS contract,o.payer AS person,o.animal,
 'monthly'::text AS kind,m.state,c.ends AS paid_until
 FROM mandates m JOIN payment_orders o ON o.id=m.contract
 JOIN coverage c ON c.contract=m.contract AND c.period=m.period
 LEFT JOIN direct_sponsorships s ON s.online=o.id AND s.switched IS NOT NULL
 UNION ALL
 SELECT s.relationship,NULL,d.member,s.animal,'direct',d.delivery,
 (s.ends+1)::timestamp AT TIME ZONE 'Europe/Zurich'
 FROM direct_sponsorships s JOIN direct_donors d ON d.id=s.donor WHERE s.switched IS NULL
 UNION ALL
 SELECT o.id,o.id,g.beneficiary,o.animal,'gift',o.status,g."endDay"::timestamp AT TIME ZONE 'Europe/Zurich'
 FROM gifts g JOIN payment_orders o ON o.id=g.contract;

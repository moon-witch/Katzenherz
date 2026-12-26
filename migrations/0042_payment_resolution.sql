-- Adapter boundary. Preserve the existing journal and its foreign keys during rollout.
CREATE VIEW payment_events AS SELECT *, (account='kh-local') AS recognized_account FROM local_provider_events;
--> statement-breakpoint
CREATE INDEX events_by_order ON local_provider_events(intent,occurred,id);
--> statement-breakpoint
ALTER TABLE ledger ADD COLUMN provider text;
--> statement-breakpoint
-- Permit backfilling only the new provider column while protecting the original financial evidence.
DROP TRIGGER keep_paid_entry ON ledger;
--> statement-breakpoint
CREATE TRIGGER keep_paid_entry BEFORE UPDATE OF id,event,intent,reference,period,amount,currency,accepted,booked ON ledger FOR EACH ROW EXECUTE FUNCTION guard_paid_entry();
--> statement-breakpoint
UPDATE ledger l SET provider=e.method FROM local_provider_events e WHERE e.id=l.event;
--> statement-breakpoint
DROP TRIGGER keep_paid_entry ON ledger;
--> statement-breakpoint
CREATE TRIGGER keep_paid_entry BEFORE UPDATE ON ledger FOR EACH ROW EXECUTE FUNCTION guard_paid_entry();
--> statement-breakpoint
ALTER TABLE ledger ALTER COLUMN provider SET NOT NULL, DROP CONSTRAINT ledger_reference_unique,
 ADD UNIQUE(provider,reference);
--> statement-breakpoint
CREATE FUNCTION entry_provider() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 SELECT method INTO NEW.provider FROM local_provider_events WHERE id=NEW.event;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER bind_provider BEFORE INSERT ON ledger FOR EACH ROW EXECUTE FUNCTION entry_provider();
--> statement-breakpoint
CREATE TABLE payment_resolutions(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), contract uuid NOT NULL REFERENCES payment_orders(id),
 actor uuid NOT NULL REFERENCES users(id), reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 5 AND 500),
 outcome text NOT NULL CHECK(outcome IN ('release','resume','reviewed')),
 evidence text NOT NULL, created timestamptz NOT NULL DEFAULT now(),
 UNIQUE(contract,evidence)
);
--> statement-breakpoint
ALTER TABLE payment_cases ADD COLUMN resolution uuid REFERENCES payment_resolutions(id);
--> statement-breakpoint
CREATE VIEW collection_holds AS
 SELECT DISTINCT e.intent AS contract FROM payment_cases c JOIN payment_events e ON e.id=c.event
 JOIN mandates m ON m.contract=e.intent
 WHERE c.resolution IS NULL AND (c.reason IN ('refund','dispute','ambiguous','late-period','on-hold'));
--> statement-breakpoint
CREATE VIEW payment_summary AS
 SELECT o.id,o.rappen original, l.amount current_paid,
 CASE WHEN m.state='active' THEN coalesce(m."nextAmount",o.rappen) END upcoming,
 m.period,h.contract IS NOT NULL paused,
 (o.status IN ('pending','review') AND m.contract IS NULL) AS releasable,
 EXISTS(SELECT FROM payment_cases pc JOIN payment_events e ON e.id=pc.event WHERE e.intent=o.id AND pc.resolution IS NULL) unresolved,
 coalesce((SELECT string_agg(e.id::text,',' ORDER BY e.id) FROM payment_events e WHERE e.intent=o.id),'none') evidence
 FROM payment_orders o LEFT JOIN mandates m ON m.contract=o.id LEFT JOIN coverage c ON c.contract=m.contract AND c.period=m.period
 LEFT JOIN ledger l ON l.id=c.entry LEFT JOIN collection_holds h ON h.contract=o.id;

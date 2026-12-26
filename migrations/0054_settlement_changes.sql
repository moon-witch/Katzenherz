-- Historical receipt times are unknown. Do not substitute occurrence or migration time.
ALTER TABLE local_provider_events ADD COLUMN received timestamptz, ADD COLUMN external_id text;
--> statement-breakpoint
ALTER TABLE local_provider_events ALTER COLUMN received SET DEFAULT clock_timestamp();
--> statement-breakpoint
CREATE UNIQUE INDEX provider_identity ON local_provider_events(method,account,external_id);
--> statement-breakpoint
CREATE OR REPLACE VIEW payment_events AS
 SELECT id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result,
 account='kh-local' AS recognized_account,method AS provider,received,external_id FROM local_provider_events;
--> statement-breakpoint
CREATE INDEX settlement_occurrence ON local_provider_events(((occurred AT TIME ZONE 'Europe/Zurich')::date));
--> statement-breakpoint
CREATE TABLE settlement_changes(day date NOT NULL);
--> statement-breakpoint
CREATE TABLE settlement_verification(singleton boolean PRIMARY KEY CHECK(singleton), checked timestamptz NOT NULL);
--> statement-breakpoint
-- Append instead of coalescing on write so concurrent transactions cannot lose a late change.
CREATE FUNCTION mark_settlement() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='local_provider_events' THEN
  IF TG_OP<>'INSERT' THEN INSERT INTO settlement_changes VALUES((OLD.occurred AT TIME ZONE 'Europe/Zurich')::date); END IF;
  IF TG_OP<>'DELETE' THEN INSERT INTO settlement_changes VALUES((NEW.occurred AT TIME ZONE 'Europe/Zurich')::date); END IF;
 ELSE
  INSERT INTO settlement_changes SELECT (occurred AT TIME ZONE 'Europe/Zurich')::date FROM payment_events
   WHERE id IN (CASE WHEN TG_OP<>'INSERT' THEN OLD.event END,CASE WHEN TG_OP<>'DELETE' THEN NEW.event END);
 END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER settlement_event AFTER INSERT OR UPDATE OR DELETE ON local_provider_events FOR EACH ROW EXECUTE FUNCTION mark_settlement();
--> statement-breakpoint
CREATE TRIGGER settlement_ledger AFTER INSERT OR UPDATE OR DELETE ON ledger FOR EACH ROW EXECUTE FUNCTION mark_settlement();
--> statement-breakpoint
CREATE TRIGGER settlement_case AFTER INSERT OR UPDATE OR DELETE ON payment_cases FOR EACH ROW EXECUTE FUNCTION mark_settlement();

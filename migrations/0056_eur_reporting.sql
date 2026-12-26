CREATE TABLE "ecb_rates" (
	"day" date PRIMARY KEY NOT NULL,
	"rate" numeric(10, 6) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ledger" ADD COLUMN "rateDay" date;--> statement-breakpoint
ALTER TABLE "ledger" ADD COLUMN "reportingChf" bigint;--> statement-breakpoint
ALTER TABLE "payment_orders" ADD COLUMN "currency" text DEFAULT 'CHF' NOT NULL;--> statement-breakpoint
ALTER TABLE "settlement_reports" ADD COLUMN "eurProvider" text DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "settlement_reports" ADD COLUMN "eurBooked" text DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "ledger" ADD CONSTRAINT "ledger_rateDay_ecb_rates_day_fk" FOREIGN KEY ("rateDay") REFERENCES "public"."ecb_rates"("day") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE ecb_rates ADD CHECK(rate>0);
--> statement-breakpoint
-- ECB eurofxref-hist-90d.xml, CHF per EUR. Worker appends subsequent business days.
INSERT INTO ecb_rates(day,rate) VALUES
('2026-12-24',0.9249),
('2026-12-23',0.9249),
('2026-12-22',0.9247),
('2026-12-21',0.9277),
('2026-12-18',0.9293),
('2026-12-17',0.9302),
('2026-12-16',0.9326),
('2026-12-15',0.9321),
('2026-12-14',0.9306),
('2026-12-11',0.9297),
('2026-12-10',0.9324),
('2026-12-09',0.9303),
('2026-12-08',0.9278),
('2026-12-07',0.9259),
('2026-12-04',0.9223),
('2026-12-03',0.9187),
('2026-12-02',0.9223),
('2026-12-01',0.9193),
('2026-11-30',0.9153),
('2026-11-27',0.9157),
('2026-11-26',0.9153),
('2026-11-25',0.9085),
('2026-11-24',0.9183),
('2026-11-23',0.9186),
('2026-11-20',0.9223),
('2026-11-19',0.9262),
('2026-11-18',0.9243),
('2026-11-17',0.9233),
('2026-11-16',0.9244),
('2026-11-13',0.9266),
('2026-11-12',0.9232),
('2026-11-11',0.9234),
('2026-11-10',0.9203),
('2026-11-09',0.9164),
('2026-11-06',0.9143),
('2026-11-05',0.918),
('2026-11-04',0.9188),
('2026-11-03',0.9166),
('2026-11-02',0.9193),
('2026-10-30',0.9194),
('2026-10-29',0.9222),
('2026-10-28',0.9247),
('2026-10-27',0.9239),
('2026-10-26',0.9243),
('2026-10-23',0.9227),
('2026-10-22',0.9211),
('2026-10-21',0.9256),
('2026-10-20',0.9237),
('2026-10-19',0.9261),
('2026-10-16',0.9272),
('2026-10-15',0.9305),
('2026-10-14',0.933),
('2026-10-13',0.9312),
('2026-10-12',0.9312),
('2026-10-09',0.9313),
('2026-10-08',0.9326),
('2026-10-07',0.9309),
('2026-10-06',0.9359),
('2026-10-05',0.9311),
('2026-10-02',0.9279),
('2026-10-01',0.9437),
('2026-09-30',0.9478),
('2026-09-29',0.9461),
('2026-09-28',0.9464);
--> statement-breakpoint
ALTER TABLE payment_orders ADD CHECK(currency='CHF' OR (currency='EUR' AND method='PayPal'));
--> statement-breakpoint
CREATE FUNCTION immutable_currency() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Currency evidence is immutable';
END $$;
--> statement-breakpoint
CREATE TRIGGER freeze_currency BEFORE UPDATE OF currency ON payment_orders
 FOR EACH ROW WHEN (OLD.currency IS DISTINCT FROM NEW.currency) EXECUTE FUNCTION immutable_currency();
--> statement-breakpoint
CREATE TRIGGER freeze_rates BEFORE UPDATE OR DELETE ON ecb_rates FOR EACH ROW EXECUTE FUNCTION immutable_currency();
--> statement-breakpoint
ALTER TABLE ledger DISABLE TRIGGER keep_paid_entry;
--> statement-breakpoint
UPDATE ledger SET "reportingChf"=amount WHERE accepted AND currency='CHF';
--> statement-breakpoint
ALTER TABLE ledger ENABLE TRIGGER keep_paid_entry;
--> statement-breakpoint
CREATE FUNCTION settlement_rate(settled timestamptz) RETURNS date LANGUAGE sql STABLE AS $$
 SELECT max(day) FROM ecb_rates WHERE day BETWEEN (settled AT TIME ZONE 'Europe/Zurich')::date-7
 AND (settled AT TIME ZONE 'Europe/Zurich')::date-1
$$;
--> statement-breakpoint
CREATE FUNCTION convert_entry() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE native bigint; reported bigint;
BEGIN
 NEW."rateDay":=NULL;
 NEW."reportingChf":=NULL;
 IF NOT NEW.accepted THEN RETURN NEW; END IF;
 IF NOT EXISTS(SELECT FROM payment_orders WHERE id=NEW.intent AND currency=NEW.currency) THEN
 RAISE EXCEPTION 'Order currency mismatch'; END IF;
 IF NEW.currency='CHF' THEN NEW."reportingChf":=NEW.amount;
 ELSE
   native:=0; reported:=0;
   IF NEW.amount<0 THEN
     -- Round the remaining balance once. Even split refunds reverse the original charge exactly.
     SELECT min("rateDay"),sum(amount),sum("reportingChf") INTO NEW."rateDay",native,reported
     FROM ledger WHERE intent=NEW.intent AND period=NEW.period AND accepted;
   ELSE
     SELECT settlement_rate(occurred) INTO NEW."rateDay" FROM payment_events WHERE id=NEW.event;
   END IF;
   SELECT round((native+NEW.amount)*rate)-reported INTO NEW."reportingChf" FROM ecb_rates WHERE day=NEW."rateDay";
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER convert_entry BEFORE INSERT ON ledger FOR EACH ROW EXECUTE FUNCTION convert_entry();
--> statement-breakpoint
ALTER TABLE ledger ADD CHECK (NOT accepted OR ("reportingChf" IS NOT NULL AND
 ((currency='CHF' AND "reportingChf"=amount AND "rateDay" IS NULL) OR (currency='EUR' AND "rateDay" IS NOT NULL))));
--> statement-breakpoint
CREATE TRIGGER freeze_conversion BEFORE UPDATE OF "rateDay","reportingChf" ON ledger FOR EACH ROW EXECUTE FUNCTION immutable_currency();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION paid_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS(SELECT FROM ledger l JOIN payment_orders o ON o.id=l.intent WHERE l.id=NEW.entry AND l.accepted AND l.amount>0 AND l.currency=o.currency AND l.intent=NEW.contract) THEN
 RAISE EXCEPTION 'Expected an accepted positive entry in order currency' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
DROP VIEW annual_evidence;
--> statement-breakpoint
CREATE VIEW annual_evidence AS
WITH online AS (
 SELECT l.id,l.intent,l.period,l."reportingChf" amount,l.reference,(e.occurred AT TIME ZONE 'Europe/Zurich')::date AS paid,
 o.payer,lower(coalesce(u.email,o."receiptEmail")) AS email,coalesce(u."emailVerified",false) verified,
 coalesce(u.name,'') AS name,CASE WHEN g.contract IS NOT NULL THEN 'Geschenk' WHEN o.animal IS NOT NULL THEN 'Patenschaft'
 WHEN o.campaign IS NOT NULL THEN 'Aktion' ELSE 'Spende' END AS kind,
 EXISTS(SELECT FROM payment_cases c JOIN payment_events p ON p.id=c.event WHERE p.intent=l.intent AND c.resolution IS NULL) AS unresolved
 FROM ledger l JOIN payment_events e ON e.id=l.event JOIN payment_orders o ON o.id=l.intent
 LEFT JOIN users u ON u.id=o.payer LEFT JOIN gifts g ON g.contract=o.id
 WHERE l.accepted AND l.currency=o.currency AND e.recognized_account
)
SELECT id,paid,amount,reference,payer,email,verified,name,kind,unresolved,
 min(extract(year from paid)) OVER w<>max(extract(year from paid)) OVER w AS cross_year
 FROM online WINDOW w AS (PARTITION BY intent,period)
UNION ALL
SELECT t.id,t.paid,t.amount,t.reference,d.member,lower(u.email),u."emailVerified",d.name,'Überweisung',false,false
 FROM current_transfers t JOIN direct_donors d ON d.id=t.donor JOIN users u ON u.id=d.member WHERE t.amount>0;
--> statement-breakpoint
CREATE OR REPLACE VIEW kai_exceptions AS
 SELECT c.id source,'event'::text kind,e.intent,e.period,e.amount,e.method,e.reference,c.reason,c.created,
 o.id IS NOT NULL linked,e.currency
 FROM payment_cases c JOIN local_provider_events e ON e.id=c.event LEFT JOIN payment_orders o ON o.id=e.intent
 WHERE NOT EXISTS(SELECT FROM kai_provider_cases k WHERE k.evidence=e.id AND k.source<>c.id)
 UNION ALL
 SELECT m.contract,'stop',m.contract,m.period,o.rappen,o.method,m.contract::text,
 CASE WHEN m.confirmed IS NULL THEN 'Stopp ausstehend' ELSE 'Stopp bestätigt' END,m.cancelled,true,o.currency
 FROM mandates m JOIN payment_orders o ON o.id=m.contract WHERE m.state IN ('cancelling','cancelled')
 UNION ALL
 SELECT f.id,'gift',o.id,0,o.rappen,o.method,o.id::text,'Geschenkguthaben prüfen',o.created,true,o.currency
 FROM followups f JOIN payment_orders o ON o.id=f.contract JOIN gifts g ON g.contract=o.id WHERE f.kind='balance';

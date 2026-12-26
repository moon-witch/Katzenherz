CREATE VIEW annual_evidence AS
WITH online AS (
 SELECT l.id,l.intent,l.period,l.amount,l.reference,(e.occurred AT TIME ZONE 'Europe/Zurich')::date AS paid,
 o.payer,lower(coalesce(u.email,o."receiptEmail")) AS email,coalesce(u."emailVerified",false) verified,
 coalesce(u.name,'') AS name,CASE WHEN g.contract IS NOT NULL THEN 'Geschenk' WHEN o.animal IS NOT NULL THEN 'Patenschaft'
 WHEN o.campaign IS NOT NULL THEN 'Aktion' ELSE 'Spende' END AS kind,
 EXISTS(SELECT FROM payment_cases c JOIN payment_events p ON p.id=c.event WHERE p.intent=l.intent AND c.resolution IS NULL) AS unresolved
 FROM ledger l JOIN payment_events e ON e.id=l.event JOIN payment_orders o ON o.id=l.intent
 LEFT JOIN users u ON u.id=o.payer LEFT JOIN gifts g ON g.contract=o.id
 WHERE l.accepted AND l.currency='CHF' AND e.recognized_account
)
SELECT id,paid,amount,reference,payer,email,verified,name,kind,unresolved,
 min(extract(year from paid)) OVER w<>max(extract(year from paid)) OVER w AS cross_year
 FROM online WINDOW w AS (PARTITION BY intent,period)
UNION ALL
SELECT t.id,t.paid,t.amount,t.reference,d.member,lower(u.email),u."emailVerified",d.name,'Überweisung',false,false
 FROM current_transfers t JOIN direct_donors d ON d.id=t.donor JOIN users u ON u.id=d.member WHERE t.amount>0;
--> statement-breakpoint
CREATE TABLE annual_statements(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),year integer NOT NULL,recipient text NOT NULL,
 name text NOT NULL, amount bigint NOT NULL CHECK(amount>0),evidence text NOT NULL,
 items uuid[] NOT NULL,actor uuid NOT NULL REFERENCES users(id),created timestamptz NOT NULL DEFAULT now(),
 state text NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','sending','accepted','failed','uncertain','stale')),
 finished timestamptz,corrects uuid UNIQUE REFERENCES annual_statements(id),
 UNIQUE(year,evidence)
);

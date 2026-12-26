ALTER TABLE notices ADD COLUMN sending_at timestamptz, ADD COLUMN sent_at timestamptz, ADD COLUMN quoted_amount integer;
--> statement-breakpoint
-- Start a fresh two-week window for old accepted notices lacking an exact send time.
UPDATE notices SET sent_at=now() WHERE purpose='failure' AND state='accepted';
--> statement-breakpoint
DROP INDEX renewal_once;
--> statement-breakpoint
CREATE UNIQUE INDEX one_queued_renewal ON notices(target,"renewalDue") WHERE purpose='renewal' AND state='queued';
--> statement-breakpoint
CREATE VIEW overdue_notices AS
 SELECT m.contract, m.period, n.id, n.state, n.sent_at,
 CASE WHEN n.state='accepted' THEN n.sent_at+interval '336 hours' END cancel_at
 FROM mandates m JOIN notices n ON n.target=m.contract AND n.purpose='failure'
 AND n.operation='failure:'||m.contract||':'||(m.period+1)
 WHERE m.failure IS NOT NULL AND m.state='active';
--> statement-breakpoint
CREATE OR REPLACE VIEW open_sponsorships AS
 SELECT o.id, o.payer, o.animal, o.status
 FROM payment_orders o LEFT JOIN mandates m ON m.contract=o.id
 WHERE o.animal IS NOT NULL AND NOT EXISTS (SELECT FROM gifts g WHERE g.contract=o.id)
 AND (m.state IN ('active','cancelling') OR o.status IN ('pending','review')
 OR EXISTS(SELECT FROM coverage c WHERE c.contract=o.id AND c.ends>now()));

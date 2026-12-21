-- Navigation includes started paid terms even when no post falls inside them.
-- Post and attachment permissions continue to use may_read_update.
CREATE VIEW account_animals AS
 SELECT o.payer person,o.animal FROM payment_orders o
 JOIN coverage c ON c.contract=o.id WHERE c.starts<=now()
 UNION
 SELECT g.beneficiary,o.animal FROM payment_orders o
 JOIN gifts g ON g.contract=o.id
 WHERE o.status='paid' AND g.claimed<=now()
 AND g."startDay"<=(now() AT TIME ZONE 'Europe/Zurich')::date;

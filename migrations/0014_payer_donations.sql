ALTER TABLE payment_orders DROP CONSTRAINT supported_quote,
 ADD CONSTRAINT supported_quote CHECK (method IN ('PayPal','TWINT') AND
 ((animal IS NOT NULL AND payer IS NOT NULL AND campaign IS NULL AND rappen IN (1500,4500,9000,18000))
 OR (animal IS NULL AND rappen>0)));

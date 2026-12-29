CREATE TABLE payment_bindings (
 intent uuid PRIMARY KEY REFERENCES payment_orders(id),
 method text NOT NULL,
 account text NOT NULL CHECK(account <> 'kh-local'),
 agreement text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX provider_agreement ON payment_bindings(method,account,agreement);
--> statement-breakpoint
CREATE OR REPLACE VIEW payment_events AS
 SELECT id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result,
 CASE WHEN e.account='kh-local' THEN NOT EXISTS (SELECT FROM payment_bindings b WHERE b.intent=e.intent)
 ELSE EXISTS (SELECT FROM payment_bindings b WHERE b.intent=e.intent AND b.method=e.method AND b.account=e.account)
 END AS recognized_account,method AS provider,received,external_id FROM local_provider_events e;

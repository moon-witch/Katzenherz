CREATE TABLE "sponsor_names" (
	"person" uuid NOT NULL,
	"animal" uuid NOT NULL,
	"display" text NOT NULL,
	"pending" uuid,
	"consented" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sponsor_names_person_animal_pk" PRIMARY KEY("person","animal")
);
--> statement-breakpoint
ALTER TABLE "mandates" ADD COLUMN "nextAmount" integer;--> statement-breakpoint
ALTER TABLE "sponsor_names" ADD CONSTRAINT "sponsor_names_person_users_id_fk" FOREIGN KEY ("person") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sponsor_names" ADD CONSTRAINT "sponsor_names_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sponsor_names" ADD CONSTRAINT "sponsor_names_pending_payment_orders_id_fk" FOREIGN KEY ("pending") REFERENCES "public"."payment_orders"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE payment_orders DROP CONSTRAINT supported_quote,
 ADD CONSTRAINT supported_quote CHECK (method IN ('PayPal','TWINT') AND
 ((animal IS NOT NULL AND payer IS NOT NULL AND campaign IS NULL AND rappen>=1500)
 OR (animal IS NULL AND rappen>0)));
--> statement-breakpoint
ALTER TABLE mandates ADD CHECK ("nextAmount" >= 1500);
--> statement-breakpoint
ALTER TABLE sponsor_names ADD CHECK (length(display) BETWEEN 1 AND 48);
--> statement-breakpoint
CREATE INDEX sponsor_names_profile ON sponsor_names(animal) WHERE pending IS NULL;
--> statement-breakpoint
-- Includes checkouts still awaiting a provider response. Gifts have separate beneficiaries.
CREATE VIEW open_sponsorships AS
 SELECT o.id, o.payer, o.animal, o.status
 FROM payment_orders o LEFT JOIN mandates m ON m.contract=o.id
 WHERE o.animal IS NOT NULL AND NOT EXISTS (SELECT FROM gifts g WHERE g.contract=o.id)
 AND (m.state IN ('active','cancelling') OR o.status IN ('pending','review'));
--> statement-breakpoint
-- Eligibility survives a later reduction or cancellation. Only actual paid monthly
-- periods and confirmed direct sponsorships count, never one-off or gift orders.
CREATE VIEW qualified_sponsors AS
 SELECT o.payer AS person,o.animal FROM coverage c JOIN ledger l ON l.id=c.entry
 JOIN payment_orders o ON o.id=c.contract WHERE l.accepted AND l.amount>=5000
 UNION
 SELECT d.member,s.animal FROM direct_sponsorships s JOIN direct_donors d ON d.id=s.donor
 WHERE d.member IS NOT NULL AND s.amount>=5000 AND s.starts <= (now() AT TIME ZONE 'Europe/Zurich')::date;

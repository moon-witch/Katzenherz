CREATE TABLE "gifts" (
	"contract" uuid PRIMARY KEY NOT NULL,
	"startDay" date NOT NULL,
	"endDay" date NOT NULL,
	"months" integer NOT NULL,
	"sender" text NOT NULL,
	"recipient" text NOT NULL,
	"message" text NOT NULL,
	"email" text,
	"issued" timestamp with time zone,
	"generation" uuid DEFAULT gen_random_uuid() NOT NULL,
	"digest" text,
	"delivery" text DEFAULT 'pending' NOT NULL,
	"beneficiary" uuid,
	"claimed" timestamp with time zone,
	CONSTRAINT "gifts_digest_unique" UNIQUE("digest")
);
--> statement-breakpoint
ALTER TABLE "gifts" ADD CONSTRAINT "gifts_contract_payment_orders_id_fk" FOREIGN KEY ("contract") REFERENCES "public"."payment_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gifts" ADD CONSTRAINT "gifts_beneficiary_users_id_fk" FOREIGN KEY ("beneficiary") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE payment_orders DROP CONSTRAINT supported_quote,
 ADD CONSTRAINT supported_quote CHECK (method IN ('PayPal','TWINT') AND
 ((animal IS NOT NULL AND payer IS NOT NULL AND campaign IS NULL AND rappen IN (1500,4500,9000,18000))
 OR (animal IS NULL AND payer IS NULL AND rappen>0)));
--> statement-breakpoint
ALTER TABLE gifts ADD CONSTRAINT term CHECK(months IN (3,6,12) AND "endDay"=("startDay"+make_interval(months=>months))::date AND ((claimed IS NULL)=(beneficiary IS NULL)));
--> statement-breakpoint
CREATE INDEX gift_recipient ON gifts(beneficiary) WHERE beneficiary IS NOT NULL;
--> statement-breakpoint
CREATE VIEW supporters AS
 SELECT o.animal,o.payer AS person FROM payment_orders o JOIN mandates m ON m.contract=o.id
 UNION SELECT o.animal,g.beneficiary FROM payment_orders o JOIN gifts g ON g.contract=o.id
 WHERE g.beneficiary IS NOT NULL AND o.status='paid';
--> statement-breakpoint
ALTER FUNCTION has_access(uuid,uuid,timestamptz,timestamptz) RENAME TO monthly_access;
--> statement-breakpoint
CREATE FUNCTION has_access(person uuid,cat uuid,published timestamptz,instant timestamptz)
RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT monthly_access(person,cat,published,instant) OR EXISTS (
 SELECT FROM gifts g JOIN payment_orders o ON o.id=g.contract
 WHERE g.beneficiary=person AND o.animal=cat AND o.status='paid' AND g.claimed<=instant
 AND g."startDay"<=(instant AT TIME ZONE 'Europe/Zurich')::date
 AND ((instant AT TIME ZONE 'Europe/Zurich')::date<g."endDay"
 OR (published<=instant AND (published AT TIME ZONE 'Europe/Zurich')::date>=g."startDay"
 AND (published AT TIME ZONE 'Europe/Zurich')::date<g."endDay")))
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION may_read_update(person uuid, post supporter_updates)
RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT person IS NOT NULL AND post.published IS NOT NULL AND post.published<=now() AND
 CASE WHEN post.recipient IS NOT NULL THEN person=post.recipient
 ELSE has_access(person,post.animal,post.published,now()) END
$$;

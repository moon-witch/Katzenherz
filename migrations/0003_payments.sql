CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"purpose" text NOT NULL,
	"target" integer NOT NULL,
	"closes" timestamp with time zone NOT NULL,
	"open" boolean DEFAULT false NOT NULL,
	CONSTRAINT "campaigns_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "coverage" (
	"contract" uuid NOT NULL,
	"period" integer NOT NULL,
	"entry" uuid NOT NULL,
	"starts" timestamp with time zone NOT NULL,
	"ends" timestamp with time zone NOT NULL,
	CONSTRAINT "coverage_contract_period_pk" PRIMARY KEY("contract","period")
);
--> statement-breakpoint
CREATE TABLE "ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event" uuid NOT NULL,
	"reference" text NOT NULL,
	"intent" uuid NOT NULL,
	"period" integer NOT NULL,
	"amount" integer NOT NULL,
	"currency" text NOT NULL,
	"booked" timestamp with time zone DEFAULT now() NOT NULL,
	"accepted" boolean NOT NULL,
	CONSTRAINT "ledger_event_unique" UNIQUE("event"),
	CONSTRAINT "ledger_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE TABLE "payment_cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event" uuid NOT NULL,
	"reason" text NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"checked" timestamp with time zone,
	CONSTRAINT "payment_cases_event_unique" UNIQUE("event")
);
--> statement-breakpoint
CREATE TABLE "mandates" (
	"contract" uuid PRIMARY KEY NOT NULL,
	"state" text NOT NULL,
	"anchor" timestamp with time zone NOT NULL,
	"due" timestamp with time zone NOT NULL,
	"period" integer NOT NULL,
	"failure" timestamp with time zone,
	"cancelled" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"operation" text NOT NULL,
	"recipient" uuid NOT NULL,
	"purpose" text NOT NULL,
	"target" uuid NOT NULL,
	"state" text DEFAULT 'queued' NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notices_operation_unique" UNIQUE("operation")
);
--> statement-breakpoint
CREATE TABLE "payment_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request" uuid NOT NULL,
	"payer" uuid,
	"animal" uuid,
	"campaign" uuid,
	"method" text NOT NULL,
	"rappen" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"locale" text NOT NULL,
	CONSTRAINT "payment_orders_request_unique" UNIQUE("request")
);
--> statement-breakpoint
CREATE TABLE "local_provider_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"intent" uuid NOT NULL,
	"method" text NOT NULL,
	"account" text NOT NULL,
	"currency" text NOT NULL,
	"amount" integer NOT NULL,
	"kind" text NOT NULL,
	"period" integer NOT NULL,
	"occurred" timestamp with time zone NOT NULL,
	"processed" timestamp with time zone,
	"result" text
);
--> statement-breakpoint
ALTER TABLE "coverage" ADD CONSTRAINT "coverage_contract_payment_orders_id_fk" FOREIGN KEY ("contract") REFERENCES "public"."payment_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coverage" ADD CONSTRAINT "coverage_entry_ledger_id_fk" FOREIGN KEY ("entry") REFERENCES "public"."ledger"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger" ADD CONSTRAINT "ledger_event_local_provider_events_id_fk" FOREIGN KEY ("event") REFERENCES "public"."local_provider_events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger" ADD CONSTRAINT "ledger_intent_payment_orders_id_fk" FOREIGN KEY ("intent") REFERENCES "public"."payment_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_cases" ADD CONSTRAINT "payment_cases_event_local_provider_events_id_fk" FOREIGN KEY ("event") REFERENCES "public"."local_provider_events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mandates" ADD CONSTRAINT "mandates_contract_payment_orders_id_fk" FOREIGN KEY ("contract") REFERENCES "public"."payment_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notices" ADD CONSTRAINT "notices_recipient_users_id_fk" FOREIGN KEY ("recipient") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_payer_users_id_fk" FOREIGN KEY ("payer") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_campaign_campaigns_id_fk" FOREIGN KEY ("campaign") REFERENCES "public"."campaigns"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE payment_orders ADD CONSTRAINT supported_quote CHECK (
 method IN ('PayPal','TWINT') AND
 ((animal IS NOT NULL AND payer IS NOT NULL AND campaign IS NULL AND rappen=1500)
 OR (animal IS NULL AND payer IS NULL AND rappen>0))
);
--> statement-breakpoint
ALTER TABLE coverage ADD CONSTRAINT paid_window CHECK (ends>starts AND period>=0);
--> statement-breakpoint
CREATE INDEX payer_animal ON payment_orders(payer,animal);
--> statement-breakpoint
CREATE UNIQUE INDEX one_accepted_charge ON ledger(intent,period) WHERE accepted AND amount>0;
--> statement-breakpoint
CREATE INDEX pending_events ON local_provider_events(occurred) WHERE processed IS NULL;
--> statement-breakpoint
CREATE FUNCTION has_access(person uuid, cat uuid, published timestamptz, instant timestamptz)
RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT EXISTS(
 SELECT FROM payment_orders o JOIN mandates m ON m.contract=o.id JOIN coverage c ON c.contract=o.id
 WHERE o.payer=person AND o.animal=cat AND
 ((c.starts<=instant AND instant<c.ends)
 OR (m.failure IS NOT NULL AND m.failure<=instant AND instant<m.failure+interval '168 hours' AND m.state='active')
 OR (c.starts<=published AND published<c.ends AND published<=instant))
 )
$$;

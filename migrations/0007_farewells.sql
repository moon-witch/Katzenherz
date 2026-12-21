CREATE TABLE "farewells" (
	"animal" uuid PRIMARY KEY NOT NULL,
	"actor" uuid NOT NULL,
	"recorded" timestamp with time zone DEFAULT now() NOT NULL,
	"died" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "followups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal" uuid NOT NULL,
	"contract" uuid NOT NULL,
	"kind" text NOT NULL,
	"contact" text,
	"resolution" text,
	"actor" uuid,
	"completed" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "farewells" ADD CONSTRAINT "farewells_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farewells" ADD CONSTRAINT "farewells_actor_users_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followups" ADD CONSTRAINT "followups_animal_farewells_animal_fk" FOREIGN KEY ("animal") REFERENCES "public"."farewells"("animal") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followups" ADD CONSTRAINT "followups_contract_payment_orders_id_fk" FOREIGN KEY ("contract") REFERENCES "public"."payment_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followups" ADD CONSTRAINT "followups_actor_users_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "followup_once" ON "followups" USING btree ("contract","kind");
--> statement-breakpoint
ALTER TABLE followups ADD CONSTRAINT recorded_resolution CHECK (
 (completed IS NULL AND actor IS NULL AND resolution IS NULL)
 OR (completed IS NOT NULL AND actor IS NOT NULL AND resolution IS NOT NULL AND length(trim(resolution)) BETWEEN 1 AND 500)
);
--> statement-breakpoint
CREATE FUNCTION farewell_ready(cat uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT EXISTS(SELECT FROM farewells WHERE animal=cat)
 AND NOT EXISTS(SELECT FROM followups WHERE animal=cat AND completed IS NULL)
 AND NOT EXISTS(SELECT FROM mandates m JOIN payment_orders o ON o.id=m.contract WHERE o.animal=cat AND m.state<>'cancelled')
 AND NOT EXISTS(SELECT FROM local_provider_events e JOIN payment_orders o ON e.intent=o.id WHERE o.animal=cat AND e.processed IS NULL)
$$;

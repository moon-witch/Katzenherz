CREATE TABLE "editorial_suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor" uuid NOT NULL,
	"target" text NOT NULL,
	"version" uuid,
	"language" text NOT NULL,
	"model" text NOT NULL,
	"inputTokens" integer,
	"outputTokens" integer,
	"state" text NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "editorial_suggestions" ADD CONSTRAINT "editorial_suggestions_actor_users_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
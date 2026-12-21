CREATE TABLE "instagram_account" (
	"handle" text PRIMARY KEY NOT NULL,
	"activated" timestamp with time zone NOT NULL,
	"synced" timestamp with time zone,
	"denied" boolean DEFAULT false NOT NULL,
	"cursor" text
);
--> statement-breakpoint
CREATE TABLE "instagram_aliases" (
	"animal" uuid NOT NULL,
	"alias" text NOT NULL,
	CONSTRAINT "instagram_aliases_animal_alias_pk" PRIMARY KEY("animal","alias")
);
--> statement-breakpoint
CREATE TABLE "instagram_posts" (
	"source" text PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"posted" timestamp with time zone NOT NULL,
	"kind" text NOT NULL,
	"caption" text NOT NULL,
	"media" text[] NOT NULL,
	"closed" timestamp with time zone,
	"reviewer" uuid
);
--> statement-breakpoint
CREATE TABLE "instagram_targets" (
	"draft" uuid PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"animal" uuid NOT NULL,
	"destination" text NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "instagram_aliases" ADD CONSTRAINT "instagram_aliases_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instagram_posts" ADD CONSTRAINT "instagram_posts_handle_instagram_account_handle_fk" FOREIGN KEY ("handle") REFERENCES "public"."instagram_account"("handle") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instagram_posts" ADD CONSTRAINT "instagram_posts_reviewer_users_id_fk" FOREIGN KEY ("reviewer") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instagram_targets" ADD CONSTRAINT "instagram_targets_source_instagram_posts_source_fk" FOREIGN KEY ("source") REFERENCES "public"."instagram_posts"("source") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instagram_targets" ADD CONSTRAINT "instagram_targets_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "instagram_assignment" ON "instagram_targets" USING btree ("source","animal","destination");
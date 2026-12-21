CREATE TABLE "profile_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author" uuid NOT NULL,
	"animal" uuid NOT NULL,
	"checksum" text NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_drafts" (
	"animal" uuid PRIMARY KEY NOT NULL,
	"author" uuid NOT NULL,
	"base" uuid,
	"version" uuid DEFAULT gen_random_uuid() NOT NULL,
	"content" jsonb NOT NULL,
	"asset" uuid,
	"approval" uuid,
	"review" jsonb,
	"updated" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_drafts_approval_unique" UNIQUE("approval")
);
--> statement-breakpoint
CREATE TABLE "profile_publications" (
	"operation" uuid PRIMARY KEY NOT NULL,
	"revision" uuid NOT NULL,
	"previous" uuid,
	"asset" uuid NOT NULL,
	"content" jsonb NOT NULL,
	"review" jsonb NOT NULL,
	"request" uuid NOT NULL,
	CONSTRAINT "profile_publications_revision_unique" UNIQUE("revision")
);
--> statement-breakpoint
ALTER TABLE "profile_assets" ADD CONSTRAINT "profile_assets_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_drafts" ADD CONSTRAINT "profile_drafts_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_drafts" ADD CONSTRAINT "profile_drafts_base_profiles_id_fk" FOREIGN KEY ("base") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_drafts" ADD CONSTRAINT "profile_drafts_asset_profile_assets_id_fk" FOREIGN KEY ("asset") REFERENCES "public"."profile_assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_publications" ADD CONSTRAINT "profile_publications_revision_profiles_id_fk" FOREIGN KEY ("revision") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_publications" ADD CONSTRAINT "profile_publications_previous_profiles_id_fk" FOREIGN KEY ("previous") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_publications" ADD CONSTRAINT "profile_publications_asset_profile_assets_id_fk" FOREIGN KEY ("asset") REFERENCES "public"."profile_assets"("id") ON DELETE no action ON UPDATE no action;
CREATE TABLE "editor_transfers" (
	"client" uuid PRIMARY KEY NOT NULL,
	"author" uuid NOT NULL,
	"device" uuid NOT NULL,
	"manifest" jsonb NOT NULL,
	"parts" jsonb NOT NULL,
	"draft" uuid,
	"updated" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "editor_transfers_draft_unique" UNIQUE("draft")
);
--> statement-breakpoint
ALTER TABLE "editor_transfers" ADD CONSTRAINT "editor_transfers_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editor_transfers" ADD CONSTRAINT "editor_transfers_draft_supporter_updates_id_fk" FOREIGN KEY ("draft") REFERENCES "public"."supporter_updates"("id") ON DELETE no action ON UPDATE no action;
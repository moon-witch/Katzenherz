CREATE TABLE "editor_task_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task" uuid NOT NULL,
	"author" uuid NOT NULL,
	"body" text NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "editor_task_notes" ADD CONSTRAINT "editor_task_notes_task_supporter_updates_id_fk" FOREIGN KEY ("task") REFERENCES "public"."supporter_updates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editor_task_notes" ADD CONSTRAINT "editor_task_notes_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
CREATE TABLE "pending_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" uuid NOT NULL,
	"proof" text NOT NULL,
	"topic" integer NOT NULL,
	"locale" text NOT NULL,
	"body" text NOT NULL,
	"expires" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "animal" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "contactTopic" integer;--> statement-breakpoint
ALTER TABLE "pending_contacts" ADD CONSTRAINT "pending_contacts_owner_users_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "question_origin" CHECK (("questions"."animal" is not null and "questions"."contactTopic" is null) or ("questions"."animal" is null and "questions"."contactTopic" is not null and "questions"."contactTopic" between 3 and 5));
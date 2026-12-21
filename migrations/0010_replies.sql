CREATE TABLE "answer_reviews" (
	"question" uuid PRIMARY KEY NOT NULL,
	"version" uuid NOT NULL,
	"editor" uuid NOT NULL,
	"recipient" uuid NOT NULL,
	"address" text NOT NULL,
	"body" text NOT NULL,
	"approval" uuid DEFAULT gen_random_uuid() NOT NULL,
	CONSTRAINT "answer_reviews_approval_unique" UNIQUE("approval")
);
--> statement-breakpoint
ALTER TABLE "answer_reviews" ADD CONSTRAINT "answer_reviews_question_questions_id_fk" FOREIGN KEY ("question") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer_reviews" ADD CONSTRAINT "answer_reviews_editor_users_id_fk" FOREIGN KEY ("editor") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer_reviews" ADD CONSTRAINT "answer_reviews_recipient_users_id_fk" FOREIGN KEY ("recipient") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
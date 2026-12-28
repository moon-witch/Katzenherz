CREATE TABLE "question_message_edits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message" uuid NOT NULL,
	"previous" text NOT NULL,
	"edited" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "question_message_edits" ADD CONSTRAINT "question_message_edits_message_question_messages_id_fk" FOREIGN KEY ("message") REFERENCES "public"."question_messages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "message_edit_history" ON "question_message_edits" USING btree ("message","edited");
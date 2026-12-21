CREATE TABLE "question_messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"question" uuid NOT NULL,
	"author" uuid NOT NULL,
	"answer" boolean NOT NULL,
	"body" text NOT NULL,
	"sent" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal" uuid NOT NULL,
	"asker" uuid NOT NULL,
	"locale" text NOT NULL,
	"version" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"updated" timestamp with time zone DEFAULT now() NOT NULL,
	"closed" timestamp with time zone,
	"closedBy" uuid
);
--> statement-breakpoint
ALTER TABLE "question_messages" ADD CONSTRAINT "question_messages_question_questions_id_fk" FOREIGN KEY ("question") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_messages" ADD CONSTRAINT "question_messages_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_asker_users_id_fk" FOREIGN KEY ("asker") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_closedBy_users_id_fk" FOREIGN KEY ("closedBy") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE questions ADD CONSTRAINT recorded_close CHECK ((closed IS NULL)=("closedBy" IS NULL));
--> statement-breakpoint
ALTER TABLE question_messages ADD CONSTRAINT message_length CHECK(length(trim(body)) BETWEEN 1 AND 4000);
--> statement-breakpoint
CREATE INDEX own_questions ON questions(asker,animal,updated DESC);
--> statement-breakpoint
CREATE INDEX thread_history ON question_messages(question,sent);
--> statement-breakpoint
CREATE FUNCTION append_question_message() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 NEW.sent := clock_timestamp();
 UPDATE questions SET updated=NEW.sent,version=NEW.id
 WHERE id=NEW.question AND closed IS NULL AND
 ((NOT NEW.answer AND asker=NEW.author) OR (NEW.answer AND EXISTS(SELECT FROM staff WHERE "userId"=NEW.author AND active)));
 IF NOT FOUND THEN RAISE EXCEPTION 'Cannot append message'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER check_question BEFORE INSERT ON question_messages FOR EACH ROW EXECUTE FUNCTION append_question_message();

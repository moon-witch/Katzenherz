CREATE TABLE reply_notes (
 editor uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 question uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
 version uuid NOT NULL, body text NOT NULL CHECK(length(body)<=4000),
 PRIMARY KEY(editor,question)
);
--> statement-breakpoint
CREATE TABLE update_feedback (
 person uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post uuid NOT NULL REFERENCES supporter_updates(id) ON DELETE CASCADE,
 seen timestamptz NOT NULL DEFAULT now(), heart boolean NOT NULL DEFAULT false,
 PRIMARY KEY(person,post)
);
--> statement-breakpoint
CREATE INDEX feedback_post ON update_feedback(post) WHERE heart;
--> statement-breakpoint
CREATE TABLE update_reminders (
 editor uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 animal uuid NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
 until_at timestamptz NOT NULL, PRIMARY KEY(editor,animal)
);

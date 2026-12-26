CREATE TABLE clip_staging(id uuid PRIMARY KEY,due timestamptz NOT NULL DEFAULT now()+interval '24 hours',cleanup uuid);
--> statement-breakpoint
CREATE INDEX abandoned_clips ON clip_staging(due);

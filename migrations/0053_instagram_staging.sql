ALTER TABLE kai_instagram ADD COLUMN claim uuid,ADD COLUMN expires timestamptz;
--> statement-breakpoint
CREATE TABLE instagram_staging(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL, piece text NOT NULL, kind text NOT NULL,
 checksum text,expires timestamptz NOT NULL DEFAULT now()+interval '7 days', cleanup uuid,
 UNIQUE(source,piece)
);
--> statement-breakpoint
CREATE INDEX instagram_expiry ON instagram_staging(expires);

CREATE TABLE "story_revisions" (
	"version" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry" uuid NOT NULL,
	"previous" uuid,
	"author" uuid NOT NULL,
	"content" jsonb NOT NULL,
	"photo" uuid,
	"checksum" text,
	"approval" uuid,
	"review" jsonb,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"published" timestamp with time zone,
	CONSTRAINT "story_revisions_approval_unique" UNIQUE("approval")
);
--> statement-breakpoint
ALTER TABLE "story_revisions" ADD CONSTRAINT "story_revisions_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE story_revisions ADD FOREIGN KEY (previous) REFERENCES story_revisions(version),
 ADD CONSTRAINT checked_story CHECK (published IS NULL OR (approval IS NOT NULL AND review IS NOT NULL));
--> statement-breakpoint
CREATE UNIQUE INDEX story_head ON story_revisions(entry, previous) NULLS NOT DISTINCT;
--> statement-breakpoint
CREATE INDEX story_archive ON story_revisions(entry,published DESC) WHERE published IS NOT NULL;
--> statement-breakpoint
CREATE VIEW published_stories AS
 SELECT DISTINCT ON(entry) entry,version,content,photo IS NOT NULL AS image,published
 FROM story_revisions WHERE published IS NOT NULL ORDER BY entry,published DESC,created DESC;
--> statement-breakpoint
CREATE FUNCTION protect_story() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.published IS NOT NULL OR (to_jsonb(OLD)-'approval'-'review'-'published') IS DISTINCT FROM
 (to_jsonb(NEW)-'approval'-'review'-'published') THEN RAISE EXCEPTION 'Immutable story revision'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER freeze_story BEFORE UPDATE ON story_revisions FOR EACH ROW EXECUTE FUNCTION protect_story();

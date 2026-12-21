CREATE TABLE "page_revisions" (
	"version" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"section" text NOT NULL,
	"author" uuid NOT NULL,
	"previous" uuid,
	"base" uuid,
	"content" jsonb NOT NULL,
	"language" text NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"approval" uuid,
	"published" timestamp with time zone,
	"discarded" timestamp with time zone,
	CONSTRAINT "page_revisions_approval_unique" UNIQUE("approval")
);
--> statement-breakpoint
ALTER TABLE "page_revisions" ADD CONSTRAINT "page_revisions_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE page_revisions ADD UNIQUE(section,version),
 ADD UNIQUE NULLS NOT DISTINCT(section,previous),
 ADD FOREIGN KEY(section,previous) REFERENCES page_revisions(section,version),
 ADD FOREIGN KEY(section,base) REFERENCES page_revisions(section,version),
 ADD CHECK(section IN ('verein','arbeit','helfen','aktuelles','kontakt')),
 ADD CHECK(language IN ('de','de-CH','en','el')),
 ADD CHECK(published IS NULL OR (approval IS NOT NULL AND discarded IS NULL));
--> statement-breakpoint
CREATE VIEW published_pages AS
 SELECT DISTINCT ON(section) section,version,content FROM page_revisions
 WHERE published IS NOT NULL ORDER BY section,published DESC,created DESC;
--> statement-breakpoint
CREATE FUNCTION protect_page_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' OR OLD.published IS NOT NULL OR OLD.discarded IS NOT NULL
 OR (to_jsonb(NEW)-ARRAY['approval','published','discarded']) IS DISTINCT FROM
    (to_jsonb(OLD)-ARRAY['approval','published','discarded'])
 OR (OLD.approval IS NOT NULL AND NEW.approval IS DISTINCT FROM OLD.approval)
 OR (NEW.published IS NOT NULL AND OLD.approval IS NULL)
 THEN RAISE EXCEPTION 'Immutable page revision'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER freeze_page_revision BEFORE UPDATE OR DELETE ON page_revisions
 FOR EACH ROW EXECUTE FUNCTION protect_page_revision();

ALTER TABLE "campaigns" ADD COLUMN "released" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "story_revisions" ADD COLUMN "campaign" uuid;--> statement-breakpoint
ALTER TABLE "story_revisions" ADD CONSTRAINT "story_revisions_campaign_campaigns_id_fk" FOREIGN KEY ("campaign") REFERENCES "public"."campaigns"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
-- Retain results after checkout closes. Never-opened drafts stay private.
UPDATE campaigns c SET released=now() WHERE c.open OR EXISTS (SELECT FROM payment_orders o WHERE o.campaign=c.id);
--> statement-breakpoint
CREATE FUNCTION mark_campaign_release() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' THEN NEW.released:=OLD.released; ELSE NEW.released:=NULL; END IF;
 IF NEW.open AND NEW.released IS NULL THEN NEW.released:=clock_timestamp(); END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER release_campaign BEFORE INSERT OR UPDATE ON campaigns FOR EACH ROW EXECUTE FUNCTION mark_campaign_release();
--> statement-breakpoint
CREATE OR REPLACE VIEW published_stories AS
 SELECT DISTINCT ON(entry) entry,version,content,photo IS NOT NULL AS image,published,campaign
 FROM story_revisions WHERE published IS NOT NULL ORDER BY entry,published DESC,created DESC;
--> statement-breakpoint
CREATE INDEX campaign_orders ON payment_orders(campaign) WHERE campaign IS NOT NULL;

CREATE TABLE "campaign_revisions" (
	"version" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign" uuid NOT NULL,
	"previous" uuid,
	"author" uuid NOT NULL,
	"content" jsonb NOT NULL,
	"target" integer NOT NULL,
	"closes" timestamp with time zone NOT NULL,
	"photo" uuid,
	"checksum" text,
	"approval" uuid,
	"review" jsonb,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"published" timestamp with time zone,
	CONSTRAINT "campaign_revisions_approval_unique" UNIQUE("approval")
);
--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "revision" uuid;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "closedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payment_orders" ADD COLUMN "campaignVersion" uuid;--> statement-breakpoint
ALTER TABLE "campaign_revisions" ADD CONSTRAINT "campaign_revisions_campaign_campaigns_id_fk" FOREIGN KEY ("campaign") REFERENCES "public"."campaigns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_revisions" ADD CONSTRAINT "campaign_revisions_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE campaign_revisions ADD UNIQUE(campaign, version),
 ADD FOREIGN KEY (campaign, previous) REFERENCES campaign_revisions(campaign,version),
 ADD CHECK (target>0 AND (published IS NULL OR (approval IS NOT NULL AND review IS NOT NULL)));
--> statement-breakpoint
CREATE UNIQUE INDEX campaign_head ON campaign_revisions(campaign,previous) NULLS NOT DISTINCT;
--> statement-breakpoint
ALTER TABLE campaigns ADD FOREIGN KEY (id,revision) REFERENCES campaign_revisions(campaign,version);
--> statement-breakpoint
ALTER TABLE payment_orders ADD FOREIGN KEY (campaign,"campaignVersion") REFERENCES campaign_revisions(campaign,version);
--> statement-breakpoint
CREATE FUNCTION protect_campaign_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' OR OLD.published IS NOT NULL OR (to_jsonb(OLD)-'approval'-'review'-'published') IS DISTINCT FROM
 (to_jsonb(NEW)-'approval'-'review'-'published') THEN RAISE EXCEPTION 'Immutable campaign revision'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER freeze_campaign BEFORE UPDATE OR DELETE ON campaign_revisions FOR EACH ROW EXECUTE FUNCTION protect_campaign_revision();

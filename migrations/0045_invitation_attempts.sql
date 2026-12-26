CREATE TABLE "invitation_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"donor" uuid,
	"version" uuid NOT NULL,
	"started" timestamp with time zone DEFAULT now() NOT NULL,
	"outcome" text DEFAULT 'pending' NOT NULL,
	"finished" timestamp with time zone,
	CONSTRAINT "invitation_attempts_version_unique" UNIQUE("version")
);
--> statement-breakpoint
ALTER TABLE "invitation_attempts" ADD CONSTRAINT "invitation_attempts_donor_direct_donors_id_fk" FOREIGN KEY ("donor") REFERENCES "public"."direct_donors"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE invitation_attempts ADD CONSTRAINT invitation_result CHECK (
 outcome IN ('pending','accepted','failed','uncertain') AND (outcome='pending')=(finished IS NULL)
);
--> statement-breakpoint
INSERT INTO invitation_attempts(donor,version,started,outcome,finished)
 SELECT id,version,"updatedAt",'uncertain',now() FROM direct_donors WHERE delivery='sending';

ALTER TABLE "supporter_updates" ADD COLUMN "video" uuid;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD COLUMN "playback" uuid;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD COLUMN "duration" integer;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD COLUMN "bytes" integer;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD COLUMN "rejected" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD CONSTRAINT "supporter_updates_video_unique" UNIQUE("video");
--> statement-breakpoint
ALTER TABLE supporter_updates ADD CONSTRAINT clip_ready CHECK (
 (video IS NULL OR photo IS NULL) AND
 (video IS NULL OR published IS NULL OR playback IS NOT NULL) AND
 (playback IS NULL OR (video IS NOT NULL AND duration IS NOT NULL AND duration BETWEEN 1 AND 60100 AND bytes IS NOT NULL AND bytes>0 AND NOT rejected))
);

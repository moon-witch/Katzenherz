ALTER TABLE "supporter_updates" ADD COLUMN "videoChecksum" text;
--> statement-breakpoint
-- Preserve the worker checksum on pending pre-upgrade videos before a photo is added.
UPDATE supporter_updates SET "videoChecksum"=checksum,checksum=null WHERE video IS NOT NULL AND published IS NULL;
--> statement-breakpoint
ALTER TABLE supporter_updates DROP CONSTRAINT clip_ready,
 ADD CONSTRAINT clip_ready CHECK (
 (video IS NULL OR published IS NULL OR playback IS NOT NULL) AND
 (playback IS NULL OR (video IS NOT NULL AND duration IS NOT NULL AND duration BETWEEN 1 AND 60100 AND bytes IS NOT NULL AND bytes>0 AND NOT rejected))
);

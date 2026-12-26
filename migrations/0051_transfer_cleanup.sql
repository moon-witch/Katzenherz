ALTER TABLE editor_transfers ADD COLUMN cleanup uuid, ADD COLUMN retry_at timestamptz, ADD COLUMN failures integer NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE INDEX transfer_expiry ON editor_transfers(updated) WHERE failures<5 AND (draft IS NULL OR jsonb_array_length(parts)>0);

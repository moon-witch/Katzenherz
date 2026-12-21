ALTER TABLE "mandates" ADD COLUMN "stopKind" text;--> statement-breakpoint
ALTER TABLE "mandates" ADD COLUMN "confirmed" timestamp with time zone;
--> statement-breakpoint
UPDATE mandates SET "stopKind"='cancel' WHERE state IN ('cancelling','cancelled');
--> statement-breakpoint
UPDATE mandates m SET confirmed=(SELECT min(processed) FROM local_provider_events e
 WHERE e.intent=m.contract AND result='cancelled') WHERE state='cancelled';
--> statement-breakpoint
ALTER TABLE mandates ADD CONSTRAINT mandate_stop_kind CHECK ("stopKind" IN ('cancel','revoke'));
--> statement-breakpoint
INSERT INTO jobs(operation,kind)
 SELECT 'stop:'||contract,'stop' FROM mandates WHERE state='cancelling'
 ON CONFLICT(operation) DO NOTHING;

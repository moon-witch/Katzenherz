ALTER TABLE "notices" ALTER COLUMN "recipient" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_orders" ADD COLUMN "receiptEmail" text;
--> statement-breakpoint
ALTER TABLE notices ADD CONSTRAINT notice_destination CHECK (recipient IS NOT NULL OR purpose='receipt');
--> statement-breakpoint
ALTER TABLE payment_orders ADD CONSTRAINT receipt_guest_only CHECK ("receiptEmail" IS NULL OR (animal IS NULL AND payer IS NULL AND length("receiptEmail") BETWEEN 3 AND 254));

ALTER TABLE "notices" ADD COLUMN "renewalDue" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE notices ADD CONSTRAINT renewal_due_required CHECK ((purpose='renewal') = ("renewalDue" IS NOT NULL));
--> statement-breakpoint
CREATE UNIQUE INDEX renewal_once ON notices(target,"renewalDue") WHERE purpose='renewal';
--> statement-breakpoint
CREATE INDEX upcoming_mandates ON mandates(due) WHERE state='active' AND failure IS NULL;

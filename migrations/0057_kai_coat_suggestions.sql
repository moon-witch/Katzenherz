ALTER TABLE "editorial_suggestions" ADD COLUMN "photoSet" text;--> statement-breakpoint
ALTER TABLE "editorial_suggestions" ADD COLUMN "coat" text;--> statement-breakpoint
ALTER TABLE "editorial_suggestions" ADD CONSTRAINT "editorial_suggestions_photoSet_unique" UNIQUE("photoSet");
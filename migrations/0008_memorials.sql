CREATE TABLE "memorials" (
	"version" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal" uuid NOT NULL,
	"author" uuid NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"previous" uuid,
	"content" jsonb NOT NULL,
	"photo" uuid,
	"review" jsonb,
	"approval" uuid,
	"published" timestamp with time zone,
	CONSTRAINT "memorials_approval_unique" UNIQUE("approval")
);
--> statement-breakpoint
ALTER TABLE "memorials" ADD CONSTRAINT "memorials_animal_farewells_animal_fk" FOREIGN KEY ("animal") REFERENCES "public"."farewells"("animal") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memorials" ADD CONSTRAINT "memorials_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_memorial" ON "memorials" USING btree ("animal") WHERE "memorials"."published" is not null;
--> statement-breakpoint
ALTER TABLE memorials ADD CONSTRAINT prior_memorial FOREIGN KEY(previous) REFERENCES memorials(version),
 ADD CONSTRAINT memorial_release CHECK (published IS NULL OR (approval IS NOT NULL AND review IS NOT NULL));
--> statement-breakpoint
CREATE TRIGGER immutable_memorial BEFORE UPDATE ON memorials FOR EACH ROW EXECUTE FUNCTION prevent_published_update_edit();

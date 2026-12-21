CREATE TABLE "preferences" (
	"member" uuid PRIMARY KEY NOT NULL,
	"shared" boolean DEFAULT true NOT NULL,
	"personal" boolean DEFAULT true NOT NULL,
	"locale" text NOT NULL,
	"version" uuid DEFAULT gen_random_uuid() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supporter_updates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal" uuid NOT NULL,
	"author" uuid NOT NULL,
	"recipient" uuid,
	"content" jsonb NOT NULL,
	"photo" uuid,
	"checksum" text,
	"version" uuid DEFAULT gen_random_uuid() NOT NULL,
	"approval" uuid,
	"review" jsonb,
	"published" timestamp with time zone,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "supporter_updates_approval_unique" UNIQUE("approval")
);
--> statement-breakpoint
ALTER TABLE "preferences" ADD CONSTRAINT "preferences_member_users_id_fk" FOREIGN KEY ("member") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD CONSTRAINT "supporter_updates_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD CONSTRAINT "supporter_updates_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supporter_updates" ADD CONSTRAINT "supporter_updates_recipient_users_id_fk" FOREIGN KEY ("recipient") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX update_timeline ON supporter_updates(animal,published DESC) WHERE published IS NOT NULL;
--> statement-breakpoint
CREATE FUNCTION may_read_update(person uuid, post supporter_updates)
RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT person IS NOT NULL AND post.published IS NOT NULL AND post.published<=now() AND
 CASE WHEN post.recipient IS NOT NULL THEN person=post.recipient
 ELSE has_access(person,post.animal,post.published,now()) END
$$;
--> statement-breakpoint
CREATE FUNCTION prevent_published_update_edit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.published IS NOT NULL THEN RAISE EXCEPTION 'Published updates are immutable'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER retain_update BEFORE UPDATE ON supporter_updates FOR EACH ROW EXECUTE FUNCTION prevent_published_update_edit();

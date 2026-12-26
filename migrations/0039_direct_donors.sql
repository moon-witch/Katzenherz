CREATE TABLE "direct_donors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version" uuid DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"language" text NOT NULL,
	"address" text NOT NULL,
	"phone" text NOT NULL,
	"history" jsonb NOT NULL,
	"delivery" text DEFAULT 'draft' NOT NULL,
	"sent" timestamp with time zone,
	"member" uuid,
	"accepted" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "direct_donors_email_unique" UNIQUE("email"),
	CONSTRAINT "direct_donors_member_unique" UNIQUE("member")
);
--> statement-breakpoint
CREATE TABLE "direct_sponsorships" (
	"online" uuid,
	"switched" timestamp with time zone,
	"donor" uuid NOT NULL,
	"animal" uuid NOT NULL,
	"starts" date NOT NULL,
	"ends" date,
	"amount" integer NOT NULL,
	CONSTRAINT "direct_sponsorships_donor_animal_pk" PRIMARY KEY("donor","animal"),
	CONSTRAINT "direct_sponsorships_online_unique" UNIQUE("online")
);
--> statement-breakpoint
ALTER TABLE "direct_donors" ADD CONSTRAINT "direct_donors_member_users_id_fk" FOREIGN KEY ("member") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "direct_sponsorships" ADD CONSTRAINT "direct_sponsorships_online_payment_orders_id_fk" FOREIGN KEY ("online") REFERENCES "public"."payment_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "direct_sponsorships" ADD CONSTRAINT "direct_sponsorships_donor_direct_donors_id_fk" FOREIGN KEY ("donor") REFERENCES "public"."direct_donors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "direct_sponsorships" ADD CONSTRAINT "direct_sponsorships_animal_animals_id_fk" FOREIGN KEY ("animal") REFERENCES "public"."animals"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE direct_donors ADD CHECK (email = lower(trim(email))
 AND delivery IN ('draft','sending','sent','failed','accepted')
 AND (member IS NOT NULL) = (delivery='accepted')
 AND (accepted IS NOT NULL) = (member IS NOT NULL));
--> statement-breakpoint
ALTER TABLE direct_sponsorships ADD CHECK (amount > 0 AND (ends IS NULL OR ends >= starts));
--> statement-breakpoint
CREATE INDEX direct_animal ON direct_sponsorships(animal);
--> statement-breakpoint
-- Only a verified member who accepted the invitation enters the audience.
CREATE VIEW direct_terms AS
 SELECT d.member AS person, s.animal, s.starts, least(s.ends, (s.switched AT TIME ZONE 'Europe/Zurich')::date) as ends, s.switched
 FROM direct_donors d JOIN direct_sponsorships s ON s.donor=d.id
 WHERE d.member IS NOT NULL;
--> statement-breakpoint
ALTER VIEW supporters RENAME TO online_supporters;
--> statement-breakpoint
CREATE VIEW supporters AS
 SELECT * FROM online_supporters UNION SELECT animal,person FROM direct_terms;
--> statement-breakpoint
ALTER VIEW account_animals RENAME TO online_account_animals;
--> statement-breakpoint
CREATE VIEW account_animals AS
 SELECT * FROM online_account_animals UNION SELECT person,animal FROM direct_terms
 WHERE starts <= (now() AT TIME ZONE 'Europe/Zurich')::date;
--> statement-breakpoint
CREATE FUNCTION direct_access(uuid,uuid,timestamptz,timestamptz) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT EXISTS (SELECT FROM direct_terms t WHERE t.person=$1 AND t.animal=$2
 AND t.starts <= ($4 AT TIME ZONE 'Europe/Zurich')::date
 AND ((t.switched IS NULL AND (t.ends IS NULL OR t.ends >= ($4 AT TIME ZONE 'Europe/Zurich')::date))
 OR ($3 <= $4 AND (t.switched IS NULL OR $3 < t.switched) AND ($3 AT TIME ZONE 'Europe/Zurich')::date BETWEEN t.starts AND t.ends)))
$$;
--> statement-breakpoint
ALTER FUNCTION has_access(uuid,uuid,timestamptz,timestamptz) RENAME TO online_access;
--> statement-breakpoint
CREATE FUNCTION has_access(person uuid,cat uuid,published timestamptz,instant timestamptz)
 RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT online_access($1,$2,$3,$4) OR direct_access($1,$2,$3,$4)
$$;

ALTER TABLE "profile_drafts" ADD COLUMN "restoredFrom" uuid;--> statement-breakpoint
ALTER TABLE "profile_publications" ADD COLUMN "restoredFrom" uuid;--> statement-breakpoint
ALTER TABLE "profile_publications" ADD COLUMN "draftVersion" uuid;--> statement-breakpoint
ALTER TABLE "profile_drafts" ADD CONSTRAINT "profile_drafts_restoredFrom_profiles_id_fk" FOREIGN KEY ("restoredFrom") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_publications" ADD CONSTRAINT "profile_publications_restoredFrom_profiles_id_fk" FOREIGN KEY ("restoredFrom") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_publications" ADD CONSTRAINT "profile_publications_draftVersion_unique" UNIQUE("draftVersion");
--> statement-breakpoint
CREATE FUNCTION protect_profile_publication() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Immutable profile publication';
END $$;
--> statement-breakpoint
CREATE TRIGGER freeze_profile_publication BEFORE UPDATE OR DELETE ON profile_publications
 FOR EACH ROW EXECUTE FUNCTION protect_profile_publication();
--> statement-breakpoint
CREATE VIEW profile_history AS
 SELECT 'profile'::text kind,p.id revision,p."animalId" entity,p.author,p."publishedAt" published,
 coalesce(nullif(r.content->>'name',''),'Mitfutter-Katze') || ' · ' || (r.content->>'location') title,
 r.previous,r."restoredFrom" source,r.operation approval,
 CASE WHEN (r.content->>'listed')::boolean THEN 'Öffentlich' ELSE 'Zurückgezogen' END audience,
 live.id base,d.animal IS NOT NULL AS busy,a.memorial blocked,
 row_number() over(partition by p."animalId" order by p."publishedAt",p.id)::int as number
 FROM profile_publications r JOIN profiles p ON p.id=r.revision
 JOIN animals a ON a.id=p."animalId"
 JOIN profiles live ON live."animalId"=p."animalId" AND live.current
 LEFT JOIN profile_drafts d ON d.animal=a.id;

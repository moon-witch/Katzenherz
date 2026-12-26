CREATE TABLE publication_manifest(
 kind text NOT NULL CHECK(kind IN ('profile','story','memorial')),
 entity uuid NOT NULL, revision uuid NOT NULL, approved_by uuid NOT NULL REFERENCES users(id),
 approved_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(kind,entity,revision)
);
--> statement-breakpoint
CREATE TABLE animal_origin(animal uuid PRIMARY KEY REFERENCES animals(id) ON DELETE CASCADE,
 origin text NOT NULL CHECK(origin IN ('fixture','archive','editorial')),source text);
--> statement-breakpoint
INSERT INTO animal_origin
 SELECT DISTINCT ON(a.id) a.id,CASE WHEN p.id BETWEEN '00000000-0000-4000-8000-000000000020' AND '00000000-0000-4000-8000-000000000025' THEN 'fixture'
 WHEN r.review ? 'source' THEN 'archive' ELSE 'editorial' END,r.review->>'source'
 FROM animals a LEFT JOIN profiles p ON p."animalId"=a.id LEFT JOIN profile_publications r ON r.revision=p.id
 ORDER BY a.id,p."publishedAt" NULLS LAST;
--> statement-breakpoint
CREATE FUNCTION approved_publication(k text,e uuid,v uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT current_setting('kh.publication',true) IS DISTINCT FROM 'production' OR EXISTS(
 SELECT FROM publication_manifest WHERE kind=k AND entity=e AND revision=v)
$$;
--> statement-breakpoint
CREATE FUNCTION public_animal(k text,e uuid,v uuid,fixtures boolean) RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT approved_publication(k,e,v) AND ((fixtures AND current_setting('kh.publication',true) IS DISTINCT FROM 'production')
 OR NOT EXISTS(SELECT FROM animal_origin WHERE animal=e AND origin='fixture'))
$$;
--> statement-breakpoint
CREATE TABLE editorial_regions(code text PRIMARY KEY,labels jsonb NOT NULL);
--> statement-breakpoint
INSERT INTO editorial_regions VALUES ('crete','{"de":"Kreta","en":"Crete","el":"Κρήτη"}'),('athens','{"de":"Athen","en":"Athens","el":"Αθήνα"}');
--> statement-breakpoint
CREATE TABLE region_names(name text PRIMARY KEY,region text NOT NULL REFERENCES editorial_regions);
--> statement-breakpoint
INSERT INTO region_names SELECT unnest(ARRAY['chania','kreta','crete','κρήτη','χανιά','rethymno','ρέθυμνο','rethymnon']),'crete'
 UNION ALL SELECT unnest(ARRAY['peristeri','elefsina','elefsia','athen','athens','αθήνα','περιστέρι','ελευσίνα']),'athens';
--> statement-breakpoint
CREATE FUNCTION story_region(place text) RETURNS text LANGUAGE sql STABLE AS $$
 SELECT CASE WHEN count(DISTINCT region)=1 THEN min(region) END FROM region_names WHERE name=ANY(regexp_split_to_array(lower(place),'[ ,/()·-]+'))
$$;
--> statement-breakpoint
CREATE TABLE story_origin(entry uuid PRIMARY KEY,source text,archived boolean NOT NULL DEFAULT false,
 original date,imported timestamptz,region text REFERENCES editorial_regions);
--> statement-breakpoint
INSERT INTO story_origin
 SELECT DISTINCT ON(entry) entry,content->>'source',coalesce(review->>'archive'='regional',false) OR entry='41c9da1f-c9dd-46a0-964b-4931dc180311',
 CASE WHEN entry='41c9da1f-c9dd-46a0-964b-4931dc180311' THEN date '2025-10-21' END,
 CASE WHEN review->>'archive'='regional' OR entry='41c9da1f-c9dd-46a0-964b-4931dc180311' THEN created END,
 story_region(content->>'location') FROM story_revisions ORDER BY entry,published NULLS LAST,created;
--> statement-breakpoint
CREATE FUNCTION record_story_origin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO story_origin(entry,source,region) VALUES(NEW.entry,NEW.content->>'source',story_region(NEW.content->>'location'))
 ON CONFLICT(entry) DO UPDATE SET region=coalesce(story_origin.region,excluded.region);
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER story_provenance AFTER INSERT ON story_revisions FOR EACH ROW EXECUTE FUNCTION record_story_origin();
--> statement-breakpoint
CREATE OR REPLACE VIEW published_stories AS
 SELECT live.*,o.archived,o.original::text AS original,o.region FROM (
 SELECT DISTINCT ON(entry) entry,version,content,photo IS NOT NULL AS image,published,campaign
 FROM story_revisions WHERE published IS NOT NULL ORDER BY entry,published DESC,created DESC) live
 JOIN story_origin o USING(entry)
 WHERE approved_publication('story',entry,live.version)
 AND NOT EXISTS(SELECT FROM kai_withdrawals w WHERE w.kind='story' AND w.version=live.version);

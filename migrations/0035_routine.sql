CREATE TABLE kai_instagram (
 handle text PRIMARY KEY REFERENCES instagram_account(handle),
 remote text NOT NULL, activated timestamptz NOT NULL DEFAULT now(),
 synced timestamptz, cursor text, denied boolean NOT NULL DEFAULT false, started timestamptz
);
--> statement-breakpoint
CREATE TABLE kai_compositions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid NOT NULL REFERENCES users(id),
 previous uuid REFERENCES kai_compositions(id), selection jsonb NOT NULL,
 created timestamptz NOT NULL DEFAULT now(), published timestamptz
);
--> statement-breakpoint
CREATE UNIQUE INDEX kai_home_head ON kai_compositions(previous) NULLS NOT DISTINCT WHERE published IS NOT NULL;
--> statement-breakpoint
CREATE TABLE kai_options (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid NOT NULL REFERENCES users(id),
 field text NOT NULL CHECK(field IN ('location','personality')), key text NOT NULL,
 prior text NOT NULL, replacement text, operation text NOT NULL, affected jsonb NOT NULL,
 created timestamptz NOT NULL DEFAULT now(), UNIQUE(field,prior)
);
--> statement-breakpoint
-- Resolve public placements through current publication pointers only.
CREATE VIEW kai_photos AS
 SELECT 'profile'::text kind,a.id entity,p.id version,asset.checksum,pic.slot,
 coalesce(a.name,'Mitfutter-Katze')||' · '||l.name title,pic.alt,l.name location,
 p."publishedAt" published
 FROM profiles p JOIN animals a ON a.id=p."animalId" JOIN locations l ON l.id=a."locationId"
 JOIN profile_publications r ON r.revision=p.id
 CROSS JOIN LATERAL (
 SELECT r.asset,0 slot,p.alt
 UNION ALL SELECT (g.item->>'asset')::uuid,g.i::int,g.item->>'alt'
 FROM jsonb_array_elements(r.content->'gallery') WITH ORDINALITY AS g(item,i)
 ) pic JOIN profile_assets asset ON asset.id=pic.asset AND asset.animal=a.id
 WHERE a.listed AND NOT a.memorial AND p.current AND p.rights AND p."publishedAt" IS NOT NULL
 UNION ALL
 SELECT 'story',s.entry,s.version,r.checksum,0,s.content->>'title',s.content->>'alt',s.content->>'location',s.published
 FROM published_stories s JOIN story_revisions r USING(version)
 WHERE s.image AND r.checksum IS NOT NULL AND r.approval IS NOT NULL
 UNION ALL
 SELECT 'campaign',c.id,r.version,r.checksum,0,c.title,r.content->>'alt',null,r.published
 FROM campaigns c JOIN campaign_revisions r ON r.version=c.revision
 WHERE r.published IS NOT NULL AND r.photo IS NOT NULL AND r.checksum IS NOT NULL AND r.approval IS NOT NULL;

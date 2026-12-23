ALTER TABLE story_revisions ADD COLUMN discarded timestamptz CHECK (discarded IS NULL OR published IS NULL);
--> statement-breakpoint
DROP INDEX story_head;
--> statement-breakpoint
CREATE UNIQUE INDEX story_head ON story_revisions(entry,previous) NULLS NOT DISTINCT WHERE discarded IS NULL;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION protect_story() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.discarded IS NOT NULL OR OLD.published IS NOT NULL OR (to_jsonb(OLD)-'discarded'-'approval'-'review'-'published') IS DISTINCT FROM
 (to_jsonb(NEW)-'discarded'-'approval'-'review'-'published') THEN RAISE EXCEPTION 'Immutable story revision'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE VIEW kai_stories AS SELECT * FROM story_revisions WHERE discarded IS NULL;
--> statement-breakpoint
ALTER TABLE campaign_revisions ADD COLUMN discarded timestamptz CHECK (discarded IS NULL OR published IS NULL);
--> statement-breakpoint
DROP INDEX campaign_head;
--> statement-breakpoint
CREATE UNIQUE INDEX campaign_head ON campaign_revisions(campaign,previous) NULLS NOT DISTINCT WHERE discarded IS NULL;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION protect_campaign_revision() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='DELETE' OR OLD.discarded IS NOT NULL OR OLD.published IS NOT NULL OR (to_jsonb(OLD)-'discarded'-'approval'-'review'-'published') IS DISTINCT FROM
 (to_jsonb(NEW)-'discarded'-'approval'-'review'-'published') THEN RAISE EXCEPTION 'Immutable campaign revision'; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE VIEW kai_campaigns AS SELECT * FROM campaign_revisions WHERE discarded IS NULL;
--> statement-breakpoint
ALTER TABLE memorials ADD COLUMN discarded timestamptz CHECK(discarded IS NULL OR published IS NULL);
--> statement-breakpoint
ALTER TABLE supporter_updates ADD COLUMN discarded timestamptz CHECK(discarded IS NULL OR published IS NULL),
 ADD COLUMN "correctionOf" uuid UNIQUE REFERENCES supporter_updates(id), ADD COLUMN notify boolean,
 ADD COLUMN edited timestamptz, ADD COLUMN baseline jsonb;
--> statement-breakpoint
CREATE TABLE kai_withdrawals (
 kind text NOT NULL CHECK(kind IN ('story','update')), version uuid PRIMARY KEY,
 actor uuid NOT NULL REFERENCES users(id), reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 withdrawn timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE OR REPLACE VIEW published_stories AS
 SELECT * FROM (SELECT DISTINCT ON(entry) entry,version,content,photo IS NOT NULL AS image,published,campaign
 FROM story_revisions WHERE published IS NOT NULL ORDER BY entry,published DESC,created DESC) live
 WHERE NOT EXISTS(SELECT FROM kai_withdrawals w WHERE w.kind='story' AND w.version=live.version);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION may_read_update(person uuid, post supporter_updates)
RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT NOT EXISTS(SELECT FROM kai_withdrawals w WHERE w.kind='update' AND w.version=post.version)
 AND person IS NOT NULL AND post.published IS NOT NULL AND post.published<=now() AND
 CASE WHEN post.recipient IS NOT NULL THEN person=post.recipient
 ELSE has_access(person,post.animal,post.published,now()) END
$$;

--> statement-breakpoint
CREATE OR REPLACE VIEW release_history AS
 SELECT * FROM editorial_history
 UNION ALL
 SELECT 'story',r.version,r.entry,r.author,r.published,r.content->>'title',
 lag(r.version) over versions,r."restoredFrom",r.approval,'Öffentlich',live.version,
 EXISTS(SELECT FROM kai_stories n WHERE n.entry=r.entry AND n.previous=live.version),
 false,(row_number() over versions)::int,r.content->>'story',r.content->>'alt'
 FROM kai_stories r JOIN published_stories live ON live.entry=r.entry
 WHERE r.published IS NOT NULL
 WINDOW versions AS (PARTITION BY r.entry ORDER BY r.published,r.created,r.version)
 UNION ALL
 SELECT 'campaign',r.version,r.campaign,r.author,r.published,r.content->>'title',
 lag(r.version) over versions,r."restoredFrom",r.approval,'Öffentlich',c.revision,
 EXISTS(SELECT FROM kai_campaigns n WHERE n.campaign=r.campaign AND n.previous=c.revision),
 NOT c.open OR c.closes<=now(),(row_number() over versions)::int,r.content->>'purpose',r.content->>'alt'
 FROM kai_campaigns r JOIN campaigns c ON c.id=r.campaign
 WHERE r.published IS NOT NULL
 WINDOW versions AS (PARTITION BY r.campaign ORDER BY r.published,r.created,r.version);

--> statement-breakpoint
ALTER TABLE answer_reviews ADD COLUMN edited timestamptz;
--> statement-breakpoint
-- One row per current editable head. Published baselines are never discarded.
CREATE VIEW kai_work AS
 SELECT 'story'::text kind,r.entry::text id,r.version,r.author,r.content->>'title' title,r.created changed,
 r.published,r.approval,r.content,old.content baseline,
 CASE WHEN w.version IS NOT NULL THEN 'Zurückgezogen' END status
 FROM kai_stories r LEFT JOIN LATERAL (
 SELECT s.content FROM kai_stories s WHERE s.entry=r.entry AND s.published IS NOT NULL AND (r.published IS NULL OR s.published<r.published) ORDER BY s.published DESC LIMIT 1
 ) old ON true
 LEFT JOIN kai_withdrawals w ON w.version=r.version
 WHERE NOT EXISTS(SELECT FROM kai_stories n WHERE n.previous=r.version)
 UNION ALL
 SELECT 'campaign',r.campaign::text,r.version,r.author,r.content->>'title',r.created,r.published,r.approval,r.content,old.content,
 CASE WHEN c.released IS NOT NULL AND (NOT c.open OR c.closes<=now()) THEN 'Geschlossen' END
 FROM kai_campaigns r JOIN campaigns c ON c.id=r.campaign LEFT JOIN LATERAL (
 SELECT s.content FROM kai_campaigns s WHERE s.campaign=r.campaign AND s.published IS NOT NULL AND (r.published IS NULL OR s.published<r.published) ORDER BY s.published DESC LIMIT 1
 ) old ON true
 WHERE NOT EXISTS(SELECT FROM kai_campaigns n WHERE n.previous=r.version)
 UNION ALL
 SELECT 'campaign',c.id::text,c.id,null,c.title,c.released,c.released,null,
 jsonb_build_object('title',c.title,'purpose',c.purpose),null,CASE WHEN NOT c.open OR c.closes<=now() THEN 'Geschlossen' END
 FROM campaigns c WHERE c.released IS NOT NULL AND NOT EXISTS(SELECT FROM kai_campaigns r WHERE r.campaign=c.id)
 UNION ALL
 SELECT 'profile',d.animal::text,d.version,d.author,coalesce(nullif(d.content->>'name',''),'Mitfutter-Katze')||' · '||(d.content->>'location'),d.updated,null,d.approval,d.content,r.content,null
 FROM profile_drafts d LEFT JOIN profile_publications r ON r.revision=d.base
 UNION ALL
 SELECT 'profile',p."animalId"::text,p.id,p.author,coalesce(a.name,'Mitfutter-Katze')||' · '||l.name,p."publishedAt",p."publishedAt",null,r.content,old.content,null
 FROM profiles p JOIN animals a ON a.id=p."animalId" JOIN locations l ON l.id=a."locationId"
 JOIN profile_publications r ON r.revision=p.id LEFT JOIN profile_publications old ON old.revision=r.previous
 WHERE p.current AND NOT a.memorial AND NOT EXISTS(SELECT FROM profile_drafts d WHERE d.animal=a.id)
 UNION ALL
 SELECT 'update',u.id::text,u.version,u.author,coalesce(a.name,'Mitfutter-Katze')||' · '||l.name,coalesce(u.edited,u.created),u.published,u.approval,u.content,u.baseline,null
 FROM supporter_updates u JOIN animals a ON a.id=u.animal JOIN locations l ON l.id=a."locationId"
 WHERE u.discarded IS NULL AND u.published IS NULL
 UNION ALL
 SELECT 'memorial',m.animal::text,m.version,m.author,coalesce(a.name,'Mitfutter-Katze'),m.created,m.published,m.approval,m.content,old.content,null
 FROM memorials m JOIN animals a ON a.id=m.animal LEFT JOIN memorials old ON old.version=m.previous
 WHERE m.discarded IS NULL AND m.published IS NULL AND NOT EXISTS(SELECT FROM memorials n WHERE n.animal=m.animal AND n.discarded IS NULL AND n.created>m.created)
 UNION ALL
 SELECT 'page',r.section,r.version,r.author,r.section,r.created,r.published,r.approval,r.content,old.content,r.language
 FROM page_revisions r LEFT JOIN page_revisions old ON old.version=r.base
 WHERE r.discarded IS NULL AND (NOT EXISTS(SELECT FROM page_revisions n WHERE n.previous=r.version)
 OR (r.version IN (SELECT version FROM published_pages) AND EXISTS(SELECT FROM page_revisions n WHERE n.section=r.section AND n.discarded IS NOT NULL AND NOT EXISTS(SELECT FROM page_revisions c WHERE c.previous=n.version))))
 UNION ALL
 SELECT 'reply',q.id::text,r.approval,r.editor,'Private Antwort · '||coalesce(a.name,'Mitfutter-Katze'),coalesce(r.edited,q.updated),null,r.approval,null,null,CASE WHEN r.version<>q.version THEN 'Neue Nachricht' END
 FROM answer_reviews r JOIN questions q ON q.id=r.question JOIN animals a ON a.id=q.animal WHERE q.closed IS NULL;
--> statement-breakpoint
CREATE TABLE kai_provider_cases (
 source uuid PRIMARY KEY,
 ticket text NOT NULL UNIQUE,
 expected integer CHECK(expected>0),
 actor uuid NOT NULL REFERENCES users(id),
 opened timestamptz NOT NULL DEFAULT now(),
 outcome text CHECK(outcome IN ('refund','cancelled','matched')),
 evidence uuid UNIQUE REFERENCES local_provider_events(id),
 reviewer uuid REFERENCES users(id),
 settled timestamptz,
 CHECK((outcome IS NULL)=(settled IS NULL) AND (outcome IS NULL)=(reviewer IS NULL) AND (outcome IS NULL)=(evidence IS NULL))
);
--> statement-breakpoint
CREATE VIEW kai_exceptions AS
 SELECT c.id source,'event'::text kind,e.intent,e.period,e.amount,e.method,e.reference,c.reason,c.created,
 o.id IS NOT NULL linked,e.currency
 FROM payment_cases c JOIN local_provider_events e ON e.id=c.event LEFT JOIN payment_orders o ON o.id=e.intent
 WHERE NOT EXISTS(SELECT FROM kai_provider_cases k WHERE k.evidence=e.id AND k.source<>c.id)
 UNION ALL
 SELECT m.contract,'stop',m.contract,m.period,o.rappen,o.method,m.contract::text,
 CASE WHEN m.confirmed IS NULL THEN 'Stopp ausstehend' ELSE 'Stopp bestätigt' END,m.cancelled,true,'CHF'
 FROM mandates m JOIN payment_orders o ON o.id=m.contract WHERE m.state IN ('cancelling','cancelled')
 UNION ALL
 SELECT f.id,'gift',o.id,0,o.rappen,o.method,o.id::text,'Geschenkguthaben prüfen',o.created,true,'CHF'
 FROM followups f JOIN payment_orders o ON o.id=f.contract JOIN gifts g ON g.contract=o.id WHERE f.kind='balance';

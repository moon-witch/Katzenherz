ALTER TABLE "campaign_revisions" ADD COLUMN "restoredFrom" uuid;--> statement-breakpoint
ALTER TABLE "story_revisions" ADD COLUMN "restoredFrom" uuid;
--> statement-breakpoint
ALTER TABLE story_revisions ADD UNIQUE(entry,version),
 ADD FOREIGN KEY (entry,"restoredFrom") REFERENCES story_revisions(entry,version);
--> statement-breakpoint
ALTER TABLE campaign_revisions ADD FOREIGN KEY (campaign,"restoredFrom") REFERENCES campaign_revisions(campaign,version);
--> statement-breakpoint
-- Previous publication differs from the previous draft after a series of edits.
CREATE VIEW release_history AS
 SELECT * FROM editorial_history
 UNION ALL
 SELECT 'story',r.version,r.entry,r.author,r.published,r.content->>'title',
 lag(r.version) over versions,r."restoredFrom",r.approval,'Öffentlich',live.version,
 EXISTS(SELECT FROM story_revisions n WHERE n.entry=r.entry AND n.previous=live.version),
 false,(row_number() over versions)::int,r.content->>'story',r.content->>'alt'
 FROM story_revisions r JOIN published_stories live ON live.entry=r.entry
 WHERE r.published IS NOT NULL
 WINDOW versions AS (PARTITION BY r.entry ORDER BY r.published,r.created,r.version)
 UNION ALL
 SELECT 'campaign',r.version,r.campaign,r.author,r.published,r.content->>'title',
 lag(r.version) over versions,r."restoredFrom",r.approval,'Öffentlich',c.revision,
 EXISTS(SELECT FROM campaign_revisions n WHERE n.campaign=r.campaign AND n.previous=c.revision),
 NOT c.open OR c.closes<=now(),(row_number() over versions)::int,r.content->>'purpose',r.content->>'alt'
 FROM campaign_revisions r JOIN campaigns c ON c.id=r.campaign
 WHERE r.published IS NOT NULL
 WINDOW versions AS (PARTITION BY r.campaign ORDER BY r.published,r.created,r.version);

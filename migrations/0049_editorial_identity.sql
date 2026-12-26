CREATE OR REPLACE VIEW kai_work AS
SELECT work.*,coalesce(status NOT IN ('closed','withdrawn'),true) AS eligible FROM (
 SELECT 'story'::text kind,r.entry::text id,r.version,r.author,r.content->>'title' title,r.created changed,
 r.published,r.approval,r.content,old.content baseline,
 CASE WHEN w.version IS NOT NULL THEN 'withdrawn' END status
 FROM kai_stories r LEFT JOIN LATERAL (
 SELECT s.content FROM kai_stories s WHERE s.entry=r.entry AND s.published IS NOT NULL AND (r.published IS NULL OR s.published<r.published) ORDER BY s.published DESC LIMIT 1
 ) old ON true
 LEFT JOIN kai_withdrawals w ON w.version=r.version
 WHERE NOT EXISTS(SELECT FROM kai_stories n WHERE n.previous=r.version)
 UNION ALL
 SELECT 'campaign',r.campaign::text,r.version,r.author,r.content->>'title',r.created,r.published,r.approval,r.content,old.content,
 CASE WHEN c.released IS NOT NULL AND (NOT c.open OR c.closes<=now()) THEN 'closed' END
 FROM kai_campaigns r JOIN campaigns c ON c.id=r.campaign LEFT JOIN LATERAL (
 SELECT s.content FROM kai_campaigns s WHERE s.campaign=r.campaign AND s.published IS NOT NULL AND (r.published IS NULL OR s.published<r.published) ORDER BY s.published DESC LIMIT 1
 ) old ON true
 WHERE NOT EXISTS(SELECT FROM kai_campaigns n WHERE n.previous=r.version)
 UNION ALL
 SELECT 'campaign',c.id::text,c.id,null,c.title,c.released,c.released,null,
 jsonb_build_object('title',c.title,'purpose',c.purpose),null,CASE WHEN NOT c.open OR c.closes<=now() THEN 'closed' END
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
 SELECT 'reply',q.id::text,r.approval,r.editor,'Private Antwort · '||coalesce(a.name,'Mitfutter-Katze'),coalesce(r.edited,q.updated),null,r.approval,null,null,CASE WHEN r.version<>q.version THEN 'new_message' END
 FROM answer_reviews r JOIN questions q ON q.id=r.question JOIN animals a ON a.id=q.animal WHERE q.closed IS NULL) work;

import type { Sql, TransactionSql } from 'postgres'
import { schedule } from './kaiWork'
export async function pendingTasks(
  sql: Sql | TransactionSql,
  actor: string,
  active?: Awaited<ReturnType<typeof schedule>>,
) {
  const tasks = await sql<{ path: string; title: string; priority: number; at: string }[]>`
 select * from (
 select '/gedenken/'||f.animal path,'Abschied · '||coalesce(a.name,'Mitfutter-Katze')||' · '||l.name title,1 priority,f.recorded at
 from farewells f join animals a on a.id=f.animal join locations l on l.id=a."locationId" where not farewell_ready(f.animal)
 union all select '/beitraege/'||m.contract,'Kündigung prüfen',1,j.due from mandates m join jobs j on j.operation='stop:'||m.contract where m.state='cancelling' and (j.failure is not null or j.attempts>=5 or j.due<now()-interval '5 minutes')
 union all select '/posteingang/'||q.id,coalesce('Spendenbescheinigung · '||q."certificateYear",'Kontaktformular'),2,q.updated from questions q join question_messages m on m.id=q.version where q."contactTopic" is not null and q.closed is null and not m.answer
 union all select '/posteingang/'||q.id,'Private Frage · '||coalesce(a.name,'Mitfutter-Katze')||' · '||l.name,2,q.updated from questions q join question_messages m on m.id=q.version join animals a on a.id=q.animal join locations l on l.id=a."locationId" where q.closed is null and not m.answer
 union all select '?task='||u.id,case when u.rejected then 'Video prüfen' when u.recipient is not null then 'Persönlich' else 'Privates Update' end ||' · '||coalesce(a.name,'Mitfutter-Katze')||' · '||l.name,case when u.rejected then 1 else 4 end,u.created from supporter_updates u join animals a on a.id=u.animal join locations l on l.id=a."locationId" where u.discarded is null and u.author=${actor} and u.published is null and not a.memorial
 union all select '/katzen/'||animal,'Profil fertigstellen · '||coalesce(nullif(content->>'name',''),'Mitfutter-Katze'),4,updated from profile_drafts where author=${actor}
 union all select '/instagram?post='||source,'Instagram prüfen · '||coalesce(nullif(left(trim(regexp_replace(caption,'[[:space:]]+',' ','g')),64),''),kind),3,posted from instagram_posts where closed is null
 union all select '/seiten/'||section||'?lang='||language,'Webseite · '||section,4,created from page_revisions r where author=${actor} and published is null and discarded is null and not exists(select from page_revisions n where n.previous=r.version)
 union all select '/inhalte/'||entry,'Geschichte · '||coalesce(content->>'title','Entwurf'),4,created from kai_stories r where author=${actor} and published is null and not exists(select from kai_stories n where n.previous=r.version)
 union all select '/aktionen/'||campaign,'Aktion · '||coalesce(content->>'title','Entwurf'),4,created from kai_campaigns r where author=${actor} and published is null and not exists(select from kai_campaigns n where n.previous=r.version)
 ) work order by priority,at,path`
  const plan = active ?? (await schedule(sql, actor))
  const items = Array.from(tasks)
  if (plan.length)
    items.push({
      path: '/werkstatt/wochenplan',
      title:
        'Paten-Updates · ' +
        plan[0].title +
        ' wartet seit ' +
        plan[0].days +
        ' Tagen' +
        (plan.length > 1 ? ' · +' + (plan.length - 1) : ''),
      priority: 2,
      at: new Date(Date.now() - plan[0].days * 86400000).toISOString(),
    })
  return items.sort((a, b) => a.priority - b.priority)
}

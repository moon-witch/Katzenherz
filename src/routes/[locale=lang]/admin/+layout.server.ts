import type { LayoutServerLoad } from './$types'
import { env } from '$env/dynamic/private'
import { error } from '@sveltejs/kit'
export const load: LayoutServerLoad = async ({ locals, depends }) => {
  if (!locals.editor) error(403)
  depends('workspace:queue')
  const sql = locals.db.$client,
    actor = locals.editor
  const queue = await sql<{ path: string; title: string; priority: number; at: string }[]>`
 select * from (
 select '/gedenken/'||f.animal path,'Abschied · '||coalesce(a.name,'Mitfutter-Katze')||' · '||l.name title,1 priority,f.recorded at
 from farewells f join animals a on a.id=f.animal join locations l on l.id=a."locationId" where not farewell_ready(f.animal)
 union all select '/beitraege/'||m.contract,'Kündigung prüfen',1,j.due from mandates m join jobs j on j.operation='stop:'||m.contract where m.state='cancelling' and (j.failure is not null or j.attempts>=5 or j.due<now()-interval '5 minutes')
 union all select '/posteingang/'||q.id,'Private Frage · '||coalesce(a.name,'Mitfutter-Katze')||' · '||l.name,2,q.updated from questions q join question_messages m on m.id=q.version join animals a on a.id=q.animal join locations l on l.id=a."locationId" where q.closed is null and not m.answer
 union all select '?task='||u.id,case when u.rejected then 'Video prüfen' when u.recipient is not null then 'Persönlich' else 'Privates Update' end ||' · '||coalesce(a.name,'Mitfutter-Katze')||' · '||l.name,case when u.rejected then 1 else 4 end,u.created from supporter_updates u join animals a on a.id=u.animal join locations l on l.id=a."locationId" where u.author=${actor} and u.published is null and not a.memorial
 union all select '/katzen/'||animal,'Profil · '||coalesce(content->>'name','Mitfutter-Katze'),4,updated from profile_drafts where author=${actor}
 union all select '/instagram?post='||source,'Instagram prüfen',3,posted from instagram_posts where closed is null
 union all select '/seiten/'||section||'?lang='||language,'Webseite · '||section,4,created from page_revisions r where author=${actor} and published is null and discarded is null and not exists(select from page_revisions n where n.previous=r.version)
 union all select '/inhalte/'||entry,'Geschichte · '||coalesce(content->>'title','Entwurf'),4,created from story_revisions r where author=${actor} and published is null and not exists(select from story_revisions n where n.previous=r.version)
 union all select '/aktionen/'||campaign,'Aktion · '||coalesce(content->>'title','Entwurf'),4,created from campaign_revisions r where author=${actor} and published is null and not exists(select from campaign_revisions n where n.previous=r.version)
 ) work order by priority,at,path`
  const roster = await sql<
    { id: string; name: string; location: string; photo: string | null; active: boolean }[]
  >`select a.id,coalesce(a.name,'Mitfutter-Katze') name,l.name location,p.id photo,exists(select from supporters s where s.animal=a.id and has_access(s.person,a.id,null,now())) active from animals a join locations l on l.id=a."locationId" left join profiles p on p."animalId"=a.id and p.current and p.rights and a.listed and p."publishedAt" is not null where not a.memorial order by a.name,l.name,a.id`
  const recent = await sql<
    { id: string; action: string; at: string }[]
  >`select id,action,at from audit where actor=${actor} order by at desc,id limit 5`
  return {
    assistant: false,
    canSuggest: Boolean(env.OPENAI_API_KEY),
    queue: Array.from(queue),
    roster: Array.from(roster),
    recent: Array.from(recent),
  }
}

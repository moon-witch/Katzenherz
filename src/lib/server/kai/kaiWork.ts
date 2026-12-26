import type { Sql, TransactionSql } from 'postgres'
import { error } from '@sveltejs/kit'
import { pageKey } from '../content/pages'
import type { Work } from '../../kai/kaiWork'

export async function archive(tx: TransactionSql, actor: string, version: string) {
  const [row] = await tx<
    Work[]
  >`select kind,id from kai_work where version=${version} and author=${actor} and published is null`
  if (!row) error(409)
  const { id, kind } = row
  if (kind === 'story' || kind === 'campaign' || kind === 'page') {
    const key = kind === 'story' ? 6 : kind === 'campaign' ? 7 : 8
    await tx`select pg_advisory_xact_lock(hashtextextended(${id},${key}))`
  } else if (kind === 'memorial') await tx`select from animals where id=${id} for update`
  const [same] =
    await tx`select from kai_work where kind=${kind} and id=${id} and version=${version} and author=${actor} and published is null`
  if (!same) error(409)
  const changed =
    kind === 'story'
      ? await tx`update story_revisions set discarded=now() where entry=${id} and author=${actor} and published is null and discarded is null returning version`
      : kind === 'campaign'
        ? await tx`update campaign_revisions set discarded=now() where campaign=${id} and author=${actor} and published is null and discarded is null returning version`
        : kind === 'page'
          ? await tx`update page_revisions set discarded=now() where version=${version} and author=${actor} and published is null and discarded is null returning version`
          : kind === 'memorial'
            ? await tx`update memorials set discarded=now() where animal=${id} and author=${actor} and published is null and discarded is null returning version`
            : kind === 'profile'
              ? await tx`delete from profile_drafts where animal=${id} and version=${version} and author=${actor} returning version`
              : kind === 'reply'
                ? await tx`delete from answer_reviews where question=${id} and editor=${actor} and approval=${version} returning approval`
                : await tx`update supporter_updates set discarded=now(),approval=null,review=null,version=gen_random_uuid() where id=${id} and author=${actor} and version=${version} and published is null and discarded is null returning id`
  if (!changed.length) error(409)
  return kind
}
export async function recoverPage(
  tx: TransactionSql,
  actor: string,
  version: string,
  base: string,
) {
  const [old] =
    await tx`select section from page_revisions where version=${version} and published is not null and version<>${base}`
  if (!old) error(409)
  const section = pageKey(old.section)
  await tx`select pg_advisory_xact_lock(hashtextextended(${section},8))`
  const [draft] =
    await tx`insert into page_revisions(section,author,previous,base,content,language,created)
 select h.section,${actor},h.version,l.version,r.content,'de',clock_timestamp()
 from page_revisions h join published_pages l on l.section=h.section join page_revisions r on r.section=h.section
 where h.section=${section} and (h.discarded is not null or h.published is not null)
 and not exists(select from page_revisions n where n.previous=h.version)
 and l.version=${base} and r.version=${version} and r.published is not null returning version`
  if (!draft) error(409)
  return { section, version: draft.version as string }
}
export async function withdraw(
  tx: TransactionSql,
  actor: string,
  version: string,
  reason: string,
  correct: boolean,
) {
  const [story] =
    await tx`select entry from kai_stories where version=${version} and author=${actor} and published is not null`
  if (story) {
    await tx`select pg_advisory_xact_lock(hashtextextended(${story.entry},6))`
    const [live] = await tx`select from published_stories where version=${version}`
    if (!live) error(409)
    // An approval obtained before withdrawal cannot authorise the correction.
    await tx`update story_revisions set approval=null,review=null
      where entry=${story.entry} and published is null and discarded is null and approval is not null`
  }
  const [post] = story
    ? []
    : await tx`select id,animal from supporter_updates where author=${actor} and version=${version} and published is not null for update`
  if (!story && !post) error(409)
  const [written] =
    await tx`insert into kai_withdrawals(kind,version,actor,reason) values(${story ? 'story' : 'update'},${version},${actor},${reason}) on conflict do nothing returning version`
  if (!written) error(409)
  if (story) return correct ? '/inhalte/' + story.entry : null
  await tx`update notices set state='suppressed' where purpose='update' and target=${post.id} and state='queued'`
  if (!correct) return '/entwuerfe?animal=' + post.animal
  // Retain personal scope, but never silently republish withdrawn media.
  const [draft] =
    await tx`insert into supporter_updates(animal,author,recipient,content,"correctionOf")
 select animal,author,recipient,jsonb_build_object('story',content->>'story','alt','','caption','','transcript','','rights',false,'translations','{}'::jsonb),id from supporter_updates where id=${post.id} returning id`
  return '/entwuerfe/' + draft.id
}
export async function schedule(sql: Sql, days: number) {
  return Array.from(
    await sql<
      { id: string; title: string; latest: string | null; waiting: string[]; total: number }[]
    >`
 with terms as (
 select o.animal,o.payer person,min(c.starts) since from payment_orders o join coverage c on c.contract=o.id group by o.animal,o.payer
 union all select o.animal,g.beneficiary,greatest(g.claimed,g."startDay"::timestamp at time zone 'Europe/Zurich') from gifts g join payment_orders o on o.id=g.contract where g.beneficiary is not null and o.status='paid'
 union all select animal,person,starts::timestamp at time zone 'Europe/Zurich' from direct_terms
 where starts<=(now() at time zone 'Europe/Zurich')::date
 ),active as (select s.person,s.animal,u.email,min(s.since) since from terms s join users u on u.id=s.person where has_access(s.person,s.animal,null,now()) group by s.person,s.animal,u.email),
 people as (select s.*,not exists(select from supporter_updates p where p.animal=s.animal and p.published>=s.since and may_read_update(s.person,p)) waiting
 from active s)
 select a.id,coalesce(a.name,'Mitfutter-Katze')||' · '||l.name title,n.latest,
 coalesce(array_agg(s.email order by s.email) filter(where s.waiting),'{}') waiting,count(*)::int total
 from people s join animals a on a.id=s.animal join locations l on l.id=a."locationId"
 left join lateral (select max(p.published) latest from supporter_updates p where p.animal=a.id and p.recipient is null and p.published<=now()
 and not exists(select from kai_withdrawals w where w.version=p.version)) n on true
 where not a.memorial group by a.id,l.name,n.latest
 having bool_or(s.waiting) or n.latest is null or n.latest<now()-make_interval(days=>${days})
 order by n.latest nulls first,title,a.id`,
  )
}

export async function provider(
  tx: TransactionSql,
  actor: string,
  source: string,
  ticket: string,
  settle: boolean,
  expected: number | null = null,
) {
  if (!settle) {
    const [row] = await tx`insert into kai_provider_cases(source,ticket,actor,expected)
 select source,${ticket},${actor},${expected} from kai_exceptions where source=${source}
 and (case when kind='gift' then ${expected}::int between 1 and amount else ${expected}::int is null end) on conflict do nothing returning source`
    if (!row) error(409)
    return
  }
  // A typed receipt reference only locates a processed event. It cannot certify a payment.
  const [row] =
    await tx`update kai_provider_cases k set reviewer=${actor},settled=now(),evidence=e.id,
 outcome=case e.kind when 'refund' then 'refund' when 'paid' then 'matched' else 'cancelled' end
 from kai_exceptions c join payment_events e on (e.intent=c.intent or (c.reason='unmatched' and e.reference=c.reference and e.kind='paid')) and e.method=c.method and e.recognized_account
 and e.currency=c.currency and c.currency in ('CHF','EUR') and e.processed is not null
 left join ledger l on l.event=e.id and l.accepted and l.intent=e.intent and l.reference=e.reference and l.currency=e.currency
 left join mandates m on m.contract=c.intent
 where k.source=c.source and k.source=${source} and k.settled is null and e.reference=${ticket}
 and not exists(select from kai_provider_cases used where used.evidence=e.id)
 and ((c.kind='stop' and e.kind in ('cancelled','revoked') and e.result=e.kind and m.confirmed is not null and m.state='cancelled')
 or (e.period=c.period and e.amount=coalesce(k.expected,c.amount) and e.amount>0 and
 ((e.kind='refund' and e.result='refund' and l.amount=-e.amount) or
 (c.kind='event' and e.reference=c.reference and e.kind='paid' and e.result='paid' and l.amount=c.amount))))
 returning k.evidence`
  if (!row) error(409)
  await tx`update payment_cases set checked=now() where id=${source} or event=${row.evidence}`
}

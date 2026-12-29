import { resolveAnswer } from '$lib/server/supporters/questions'
import { z } from 'zod'
import { error, fail } from '@sveltejs/kit'
import { member } from '$lib/server/auth/member'
import { limit } from '$lib/server/auth/editor'
import { accountAnimals } from '$lib/server/supporters/coverage'
import { ask, id, message } from '$lib/server/supporters/questions'
import type { Post } from '$lib/account/updates'
import type { Message } from '$lib/account/questions'
import type { Actions, PageServerLoad } from './$types'

type Entry = {
  id: string
  seen: boolean
  heart: boolean
  stamp: string
  post: Post | null
  entries: (Message & { edits: { previous: string; edited: string }[] })[]
  unread: boolean
  version: string
  closed: boolean
}
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const owner = member(locals),
    animal = id(params.animalId),
    sql = locals.db.$client
  const cat =
    (await accountAnimals(sql, owner, locals.locale)).find((c) => c.id === animal) ?? error(404)
  const search = url.searchParams
  const filter = search.get('type') ?? 'all'
  if (!['all', 'messages', 'updates'].includes(filter)) error(400)
  const focus = search.get('thread')
  const backwards = search.has('newer')
  const cursor = search.get('newer') ?? search.get('older')
  if (['older', 'newer', 'thread'].flatMap((key) => search.getAll(key)).length > 1) error(400)
  if (cursor !== null && !z.uuid().safeParse(cursor).success) error(400)
  const size = 5
  // Page the combined stream before loading full conversations. Resolve cursors only within this member's visible entries.
  const rows = await sql<Entry[]>`with feed as (
select u.id,u.published stamp,true news from supporter_updates u where ${filter !== 'messages'} and u.animal=${animal} and u.published<=now() and may_read_update(${owner},u)
union all select q.id,q.updated,false from questions q where ${filter !== 'updates'} and q.asker=${owner} and q.animal=${animal}
), slice as (select * from feed
${focus ? sql`where not news and id=${id(focus)}` : cursor ? sql`where (stamp,id) ${backwards ? sql`>` : sql`<`} (select stamp,id from feed where id=${id(cursor)})` : sql``}
order by ${backwards ? sql`stamp,id` : sql`stamp desc,id desc`} limit ${size + 1})
select s.id,s.stamp,f.seen is not null seen,coalesce(f.heart,false) heart,q.version,q.closed is not null closed,
case when s.news then json_build_object('id',u.id,'animal',u.animal,'name',${cat.name}::text,'content',u.content,'published',u.published,'personal',u.recipient is not null,'image',u.photo is not null,'video',u.video is not null,'duration',u.duration) end post,
exists(select from question_messages r where r.question=q.id and r.answer and (seen.id is null or (r.sent,r.id)>(seen.sent,seen.id))) unread,
(select json_agg(json_build_object('id',m.id,'body',m.body,'answer',m.answer,'sent',m.sent,'edits',
coalesce((select json_agg(json_build_object('previous',e.previous,'edited',e.edited) order by e.edited desc) from question_message_edits e where e.message=m.id),'[]')) order by m.sent,m.id) from question_messages m where m.question=q.id) entries
from slice s left join update_feedback f on f.post=s.id and f.person=${owner} left join supporter_updates u on s.news and u.id=s.id left join questions q on not s.news and q.id=s.id left join question_messages seen on seen.id=q."readVersion"
order by ${backwards ? sql`s.stamp,s.id` : sql`s.stamp desc,s.id desc`}`
  if ((cursor || focus) && !rows.length) error(404)
  const items = Array.from(rows)
    .slice(0, size)
    .map((row) => {
      const lastReply = row.entries?.findLastIndex((e) => e.answer) ?? -1
      return {
        ...row,
        lastReply,
        entries: (row.entries ?? []).map((entry, index) => ({
          ...entry,
          editable: !row.closed && index > lastReply,
        })),
      }
    })
  if (backwards) items.reverse()
  return {
    cat,
    items,
    filter,
    focus,
    key: crypto.randomUUID(),
    older: backwards || rows.length > size ? items.at(-1)?.id : null,
    newer: (backwards ? rows.length > size : !!cursor) ? items[0]?.id : null,
  }
}
export const actions = {
  default: async ({ locals, params, request }) => {
    const owner = member(locals),
      animal = id(params.animalId),
      sql = locals.db.$client
    const fields = await request.formData()
    if (fields.has('resolve')) {
      if (
        !(await resolveAnswer(
          sql,
          owner,
          animal,
          id(fields.get('thread')),
          id(fields.get('resolve')),
        ))
      )
        return fail(409, { invalid: false })
      return { invalid: false, resolved: true }
    }
    if (fields.has('post')) {
      const post = id(fields.get('post'))
      const intent = fields.get('reaction')
      if (intent !== null && intent !== 'yes' && intent !== 'no') error(400)
      const records = await sql`insert into update_feedback(person,post,heart)
 select ${owner},u.id,${intent === 'yes'} from supporter_updates u where u.id=${post} and u.animal=${animal} and u.published<=now() and may_read_update(${owner},u)
 on conflict(person,post) do update set heart=case when ${intent === null} then update_feedback.heart else excluded.heart end returning post`
      if (!records.length) error(404)
      return { ok: true }
    }
    const body = message.safeParse(fields.get('message'))
    if (!body.success) return fail(422, { invalid: true })
    if ((await limit(sql, 'question', owner, 30, 600)).blocked) return fail(429, { invalid: true })
    if (fields.has('edit')) {
      const target = id(fields.get('edit'))
      const ok = await sql.begin(async (tx) => {
        const [row] =
          await tx`select m.body,q.id from questions q join question_messages m on m.question=q.id where q.animal=${animal} and q.asker=${owner} and q.closed is null and m.id=${target} and m.author=${owner} and not m.answer for update of q,m`
        const original = fields.get('original')
        if (
          !row ||
          typeof original !== 'string' ||
          row.body.replace(/\r\n/g, '\n') !== original.replace(/\r\n/g, '\n')
        )
          return false
        // The thread lock serialises this check with replies. Read again after
        // acquiring it so a reply committed while we waited is visible.
        const [answered] = await tx`
          select 1 from question_messages m join question_messages reply
          on reply.question=m.question and reply.answer and (reply.sent,reply.id)>(m.sent,m.id)
          where m.id=${target} limit 1`
        if (answered) return false
        if (row.body === body.data) return true
        await tx`insert into question_message_edits(message,previous,edited) values(${target},${row.body},clock_timestamp())`
        await tx`update question_messages set body=${body.data} where id=${target}`
        // A reviewed answer must be checked against the revised question before sending.
        await tx`update answer_reviews set approval=gen_random_uuid(),version=gen_random_uuid() where question=${row.id}`
        return true
      })
      if (!ok) return fail(409, { invalid: false })
    } else {
      await ask(
        sql,
        owner,
        animal,
        locals.locale,
        fields.has('thread') ? id(fields.get('thread')) : null,
        id(fields.get('key')),
        body.data,
      )
    }
    return { ok: true }
  },
} satisfies Actions

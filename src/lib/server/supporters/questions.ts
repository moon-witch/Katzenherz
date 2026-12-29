import { error } from '@sveltejs/kit'
import type { Sql } from 'postgres'
import { z } from 'zod'
import type { Locale } from '../../i18n'
import type { Message } from '../../account/questions'
export const id = (raw: unknown) => z.uuid().safeParse(raw).data ?? error(404)
export const message = z.string().trim().min(1).max(4000)
export type Summary = {
  id: string
  animal: string | null
  certificateYear: number | null
  topic: number | null
  name: string | null
  location: string
  updated: string
  closed: string | null
  unread: boolean
  preview: string
  answered: boolean
}
export async function conversations(sql: Sql, owner: string, animal: string | null = null) {
  const rows = await sql<
    Summary[]
  >`select q.id,q.animal,q."certificateYear",q."contactTopic" topic,a.name,coalesce(l.name,'Kontakt') location,q.updated,q.closed,left(m.body,90) preview,m.answer answered,exists(select from question_messages reply where reply.question=q.id and reply.answer and (seen.id is null or (reply.sent,reply.id)>(seen.sent,seen.id))) unread
 from questions q left join animals a on a.id=q.animal left join locations l on l.id=a."locationId"
 join question_messages m on m.id=q.version left join question_messages seen on seen.id=q."readVersion" where q.asker=${owner} and (${animal}::uuid is null or q.animal=${animal}) order by q.updated desc`
  return Array.from(rows)
}
export async function history(sql: Sql, owner: string, animal: string | null, thread: string) {
  const rows = await sql<
    Message[]
  >`select m.id,m.body,m.answer,m.sent from question_messages m join questions q on q.id=m.question
 where q.asker=${owner} and q.animal is not distinct from ${animal} and q.id=${thread} order by m.sent,m.id`
  if (!rows.length) error(404)
  return Array.from(rows)
}
export async function ask(
  sql: Sql,
  owner: string,
  animal: string | null,
  locale: Locale,
  thread: string | null,
  key: string,
  body: string,
) {
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${key},5))`
    const [prior] =
      await tx`select q.id,q.animal,q.asker,m.body,m.answer from question_messages m join questions q on q.id=m.question where m.id=${key}`
    if (prior) {
      if (
        prior.answer ||
        prior.animal !== animal ||
        prior.asker !== owner ||
        prior.body !== body ||
        prior.id !== (thread ?? key)
      )
        error(409)
      return prior.id as string
    }
    if (thread) {
      const [row] =
        await tx`select closed from questions where asker=${owner} and animal is not distinct from ${animal} and id=${thread} for update`
      if (!row) error(404)
      if (row.closed) error(409)
    } else {
      if (!animal) error(404)
      const [eligible] =
        await tx`select from animals where id=${animal} and not memorial and has_access(${owner},id,null,now()) for share`
      if (!eligible) error(404)
      await tx`insert into questions(id,animal,asker,locale) values(${key},${animal},${owner},${locale})`
    }
    await tx`insert into question_messages(id,question,author,answer,body) values(${key},${thread ?? key},${owner},false,${body})`
    return thread ?? key
  })
}

// Close only the exact team reply the member saw. A concurrent follow-up must stay open.
export async function resolveAnswer(
  sql: Sql,
  owner: string,
  animal: string | null,
  thread: string,
  answer: string,
) {
  const closed =
    await sql`update questions q set closed=now(),"closedBy"=${owner},updated=now(),"readVersion"=q.version
    where q.id=${thread} and q.asker=${owner} and q.animal is not distinct from ${animal}
    and q.closed is null and q.version=${answer}
    and exists(select from question_messages m where m.question=q.id and m.id=q.version and m.answer)
    returning q.id`
  return closed.length === 1
}

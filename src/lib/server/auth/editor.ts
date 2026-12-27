import { error } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { createHash } from 'node:crypto'

export async function limit(
  sql: Sql | TransactionSql,
  scope: string,
  value: string,
  max: number,
  seconds: number,
) {
  const key = scope + ':' + createHash('sha256').update(value).digest('hex')
  const [row] = await sql<
    { hits: number; retryMs: number }[]
  >`insert into throttle values(${key},1,now()+${seconds}*interval '1 second')
 on conflict(key) do update set hits=case when throttle.expires<=now() then 1 else throttle.hits+1 end,
 expires=case when throttle.expires<=now() then excluded.expires else throttle.expires end
 returning hits, ceil(extract(epoch from (expires-now()))*1000)::float8 as "retryMs"`
  return { key, blocked: row.hits > max, retryMs: row.retryMs }
}

export async function verified(sql: Sql | TransactionSql, session: string, user: string) {
  const [row] =
    await sql`select e.credential,e.verified>now()-interval '5 minutes' as fresh from elevated e join sessions s on s.id=e.session
 join staff g on g."userId"=s."userId" join passkeys k on k.id=e.credential and k."userId"=g."userId"
 where s.id=${session} and s."userId"=${user} and s."expiresAt">now() and g.active and k.revoked is null
 and e.verified>now()-interval '8 hours' for share`
  return row
}
export async function requireEditor(sql: TransactionSql, locals: App.Locals) {
  if (!locals.editor || !locals.sid || !(await verified(sql, locals.sid, locals.editor))) error(403)
  return locals.editor
}

export async function permit(
  sql: TransactionSql,
  session: string,
  user: string,
  approver: string | null,
) {
  const [target] = await sql`select s.id from sessions s join staff g on g."userId"=s."userId"
 where g.active and s.id=${session} and g."userId"=${user} and s."expiresAt">now()
 and s."createdAt">now()-interval '10 minutes' and not exists(select from elevated where session=s.id) for update`
  if (!target) error(403)
  const keys = await sql`select id from passkeys where "userId"=${user} and revoked is null`
  if (keys.length >= 2 || (keys.length && !keys.some((k) => k.id === approver))) error(403)
  await sql`insert into enrolments values(${session},now()+interval '5 minutes',${approver})
 on conflict(session) do update set expires=excluded.expires,"approvedBy"=excluded."approvedBy"`
  await sql`insert into audit(actor,action,target,request) values(${user},'enrol-authorised',${session},gen_random_uuid())`
}

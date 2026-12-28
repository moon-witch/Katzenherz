import { designs, defaultDesign } from '../../donations/gifts'
import { giftLetter } from '../email/templates'
import { deliveryMail } from '../supporters/mail'
import { createHash, createHmac } from 'node:crypto'
import { createTransport } from 'nodemailer'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
export const giftInput = z
  .object({
    design: z.enum(designs).default(defaultDesign),
    months: z.union([z.literal(3), z.literal(6), z.literal(12)]),
    start: z.iso.date(),
    sender: z.string().trim().min(1).max(64),
    recipient: z.string().trim().min(1).max(64),
    message: z.string().trim().max(400),
    email: z.email().max(254).toLowerCase().nullable(),
  })
  .strict()
export function invitation(
  id: string,
  generation: string,
  secret = process.env.BETTER_AUTH_SECRET,
) {
  if (!secret || secret.length < 32) throw Error('Missing signing key')
  return createHmac('sha256', secret)
    .update('kh-gift-v1:' + id + ':' + generation)
    .digest('base64url')
}
export const digest = (token: string) => createHash('sha256').update(token).digest('hex')

export async function issue(tx: TransactionSql, id: string, secret?: string) {
  const generation = crypto.randomUUID()
  const [gift] = await tx`update gifts set issued=coalesce(issued,now()),generation=${generation},
 digest=${digest(invitation(id, generation, secret))},delivery=case when email is null then 'personal' else 'queued' end
 where contract=${id} and claimed is null returning email,"startDay"::text as start`
  if (gift.email)
    await tx`insert into jobs(operation,kind,due) values(${'invite:' + id + ':' + generation},'invite',${gift.start}::date::timestamp at time zone 'Europe/Zurich')`
}
export async function replace(
  sql: Sql,
  owner: string,
  id: string,
  generation: string,
  secret?: string,
) {
  return sql.begin(async (tx) => {
    const [row] =
      await tx`select from gifts g join payment_orders o on o.id=g.contract join animals a on o.animal=a.id where g.contract=${id} and o.payer=${owner} and o.status='paid'
 and not a.memorial and g.generation=${generation} and g.claimed is null and g.delivery<>'sending' and (now() at time zone 'Europe/Zurich')::date<g."endDay" for update of g`
    if (!row) return false
    await issue(tx, id, secret)
    return true
  })
}
export async function claim(sql: Sql, user: string, id: string, token: string) {
  const [row] = await sql`update gifts g set beneficiary=u.id,claimed=now(),digest=null
 from users u,payment_orders o,animals a where u.id=${user} and u."emailVerified" and o.id=g.contract and o.animal=a.id and not a.memorial
 and g.contract=${id} and g.digest=${digest(token)} and o.status='paid' and g.issued is not null and g.claimed is null
 and (g.email is null or lower(u.email)=g.email)
 and (now() at time zone 'Europe/Zurich')::date<g."endDay" returning g.contract`
  return !!row
}
export async function sendInvitation(sql: Sql, key: string) {
  const [, id, generation] = key.split(':')
  const origin = process.env.ORIGIN
  const token = invitation(id, generation)
  const [gift] = await sql<
    (Parameters<typeof giftLetter>[0] & { email: string; delivery: string })[]
  >`update gifts g set delivery=case when delivery='sending' then 'uncertain'
 when a.memorial or o.status<>'paid' or g.claimed is not null or (now() at time zone 'Europe/Zurich')::date>=g."endDay" then 'suppressed'
 else 'sending' end from payment_orders o,animals a where g.contract=${id} and o.id=g.contract and o.animal=a.id and g.generation=${generation}
 and g.email is not null and g.delivery in ('queued','sending') and (now() at time zone 'Europe/Zurich')::date>=g."startDay"
 returning g.email,o.locale,g.delivery,g.sender,g.recipient,a.name,g.months,g."startDay"::text as start,(g."endDay"-1)::text as "end"`
  if (gift?.delivery !== 'sending') return
  let state = 'uncertain'
  try {
    const binding = deliveryMail(process.env, gift.email)
    const result = await createTransport({
      ...binding.transport,
      connectionTimeout: 5000,
      socketTimeout: 10000,
    }).sendMail({
      from: binding.from,
      to: gift.email,
      messageId: '<' + generation + '@example.test>',
      ...giftLetter(gift, origin + '/' + gift.locale + '/einladung/' + id + '#' + token),
    })
    if (result.accepted.length === 1) state = 'accepted'
  } catch {
    // An interrupted handoff needs review before replacement.
  }
  await sql`update gifts set delivery=${state} where contract=${id} and generation=${generation} and delivery='sending'`
}

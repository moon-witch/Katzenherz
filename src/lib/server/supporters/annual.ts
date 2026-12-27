import { annualLetter } from '../email/annual'
import { isLocale } from '../../i18n'
import { createHash } from 'node:crypto'
import { createTransport } from 'nodemailer'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { deliveryMail } from './mail'
import { submitInvitation } from './invitations'

type Source = {
  id: string
  paid: string
  amount: number
  reference: string
  payer: string | null
  email: string | null
  verified: boolean
  name: string
  kind: string
  unresolved: boolean
  cross_year: boolean
}
export async function annualReview(sql: Sql | TransactionSql, year: number) {
  if (!Number.isInteger(year) || year < 1900 || year > 9998) throw Error('Invalid review year')
  const entries = await sql<
    Source[]
  >`select id,paid::text,amount::float8 amount,reference,payer,email,verified,name,kind,unresolved,cross_year from annual_evidence
 where paid>=make_date(${year},1,1) and paid<make_date(${year + 1},1,1) order by paid,id`
  const prior = await sql<
    { id: string; recipient: string; evidence: string; state: string; items: string[] }[]
  >`select id,recipient,evidence,state,items from annual_statements where year=${year} order by created desc,id`
  const byAddress = new Map<string, Source[]>()
  for (const entry of entries) {
    const key = entry.email ?? entry.id
    if (!byAddress.has(key)) byAddress.set(key, [])
    byAddress.get(key)!.push(entry)
  }
  return Array.from(byAddress.values(), (items) => {
    const email = items[0].email
    const evidence = createHash('sha256')
      .update(JSON.stringify([year, items]))
      .digest('hex')
    const total = items.reduce((sum, row) => sum + row.amount, 0)
    const previous = prior.find(
      (r) => r.recipient === email || items.some((i) => r.items.includes(i.id)),
    )
    const flags: string[] = []
    if (!z.email().safeParse(email).success) flags.push('E-Mail fehlt')
    if (items.some((row) => row.cross_year)) flags.push('Jahresübergreifende Rückzahlung')
    if (items.some((row) => row.unresolved)) flags.push('Zahlungsfall offen')
    if (total <= 0) flags.push('Kein positiver Nettobetrag')
    if (items.some((row) => row.payer && !row.verified)) flags.push('Account nicht bestätigt')
    if (previous && previous.recipient !== email) flags.push('Empfänger geändert')
    if (
      previous &&
      previous.evidence !== evidence &&
      ['queued', 'sending', 'uncertain'].includes(previous.state)
    )
      flags.push('Versand zuerst prüfen')
    const duplicate = items.some((item, index) =>
      items
        .slice(0, index)
        .some(
          (other) =>
            other.reference === item.reference ||
            (item.kind !== other.kind &&
              [item.kind, other.kind].includes('Überweisung') &&
              other.paid === item.paid &&
              other.amount === item.amount),
        ),
    )
    const guest = items.some((row) => !row.payer)
    return {
      email,
      items,
      evidence,
      total,
      name: items.find((i) => i.name)?.name ?? '',
      flags,
      guest,
      duplicate,
      previous: previous?.id ?? null,
      state: previous?.evidence === evidence ? previous.state : null,
    }
  })
}

export async function approveAnnual(
  tx: TransactionSql,
  actor: string,
  year: number,
  form: FormData,
) {
  const name = String(form.get('name') ?? '').trim()
  if (!name || name.length > 120 || /[\r\n]/.test(name) || form.get('approve') !== 'yes')
    return false
  await tx`select pg_advisory_xact_lock(72653494,${year})`
  const [time] =
    await tx`select extract(year from now() at time zone 'Europe/Zurich')::int as current_year`
  if (year >= time.current_year) return false
  const row = (await annualReview(tx, year)).find((r) => r.evidence === form.get('evidence'))
  if (
    !row ||
    row.flags.length ||
    row.state ||
    !row.email ||
    (row.guest && form.get('identity') !== 'yes') ||
    (row.duplicate && form.get('unique') !== 'yes') ||
    (row.previous && form.get('correction') !== 'yes')
  )
    return false
  const [saved] =
    await tx`insert into annual_statements(year,recipient,name,amount,evidence,items,actor,corrects)
 values(${year},${row.email},${name},${row.total},${row.evidence},${row.items.map((i) => i.id)}::uuid[],${actor},${row.previous}) on conflict do nothing returning id`
  if (!saved) return false
  await tx`insert into jobs(operation,kind)values(${'statement:' + saved.id},'statement')`
  return true
}
export async function deliverAnnual(sql: Sql, operation: string) {
  const id = operation.slice('statement:'.length)
  const row = await sql.begin(async (tx) => {
    const [item] =
      await tx`select *,to_char(created at time zone 'Europe/Zurich','DD.MM.YYYY') issued from annual_statements where id=${id} for update`
    if (item?.state === 'sending')
      await tx`update annual_statements set state='uncertain',finished=now() where id=${id}`
    if (item?.state !== 'queued') return
    const current = (await annualReview(tx, item.year)).find((r) => r.evidence === item.evidence)
    if (!current || current.flags.length || current.previous !== id) {
      await tx`update annual_statements set state='stale',finished=now() where id=${id}`
      return
    }
    const binding = deliveryMail(process.env, item.recipient)
    await tx`update annual_statements set state='sending' where id=${id}`
    const [account] =
      await tx`select coalesce(p.locale,u."websiteLocale") lang from users u left join preferences p on p.member=u.id
      where u.id=${current.items.find((i) => i.payer)?.payer ?? null} and u."emailVerified" and lower(u.email)=${item.recipient}`
    return { item, binding, account }
  })
  if (!row) return
  const { item, binding } = row
  const result = await submitInvitation(async () =>
    createTransport({
      ...binding.transport,
      connectionTimeout: 5000,
      socketTimeout: 10000,
    }).sendMail({
      from: binding.from,
      to: binding.to,
      ...(await annualLetter(
        {
          id: item.id,
          issued: item.issued,
          name: item.name,
          amount: item.amount,
          year: item.year,
          corrected: !!item.corrects,
        },
        isLocale(row.account?.lang) ? row.account.lang : 'de-CH',
        !!row.account,
        process.env.ORIGIN ?? '',
      )),
      messageId: '<' + id + '@katzenherz.ch>',
    }),
  )
  await sql`update annual_statements set state=${result},finished=now() where id=${id} and state='sending'`
}

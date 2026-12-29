import type { TransactionSql } from 'postgres'
import { z } from 'zod'
import { donationAmount } from '../../contribution'

// The route verifies the editor and passes the current transaction.
export async function maintain(tx: TransactionSql, actor: string, version: string, data: FormData) {
  const op = data.get('op')
  const text = (key: string) => String(data.get(key) ?? '').trim()
  const [d] =
    await tx`select id,member,(now() at time zone 'Europe/Zurich')::date::text today from direct_donors where version=${version} and delivery='accepted' for update`
  if (!d) return false
  if (op === 'contact') {
    const parsed = z
      .object({
        name: z.string().min(1).max(120),
        phone: z.string().max(45),
        address: z.string().max(500),
      })
      .safeParse({ name: text('name'), phone: text('phone'), address: text('address') })
    if (!parsed.success) return false
    await tx`update direct_donors set ${tx(parsed.data)} where id=${d.id}`
  } else {
    const date = z.iso.date().safeParse(text('date')).data
    if (!date || date > d.today || date < '1900-01-01') return false
    const amount = donationAmount(text('value'))
    if (op === 'transfer') {
      const id = text('entry')
      if (id && !z.uuid().safeParse(id).success) return false
      const [prior] = id
        ? await tx`select reference from current_transfers where id=${id} and donor=${d.id}`
        : []
      if (id && !prior) return false
      const reference = prior?.reference ?? text('reference')
      const value = prior && data.get('void') === 'yes' ? 0 : amount
      if (
        !reference ||
        reference.length > 120 ||
        (!prior && /^legacy-/i.test(reference)) ||
        value == null ||
        (!prior && !value) ||
        text('purpose').length > 150
      )
        return false
      const [saved] =
        await tx`insert into transfer_evidence(donor,reference,paid,amount,purpose,actor,replaces)
 values(${d.id},${reference},${date},${value},${text('purpose')},${actor},${id || null}) on conflict do nothing returning id`
      if (!saved) return false
    } else if (op === 'assign') {
      const animal = z.uuid().safeParse(text('animal')).data
      if (!animal || !amount || !d.member) return false
      // Match the invitation acceptance lock. A recorded agreement must never initiate a debit.
      if (!(await tx`select id from animals where id=${animal} and not memorial for update`).length)
        return false
      const [added] = await tx`insert into direct_sponsorships(donor,animal,amount,starts)
        select ${d.id},${animal},${amount},${date}
        where not exists(select from open_sponsorships where payer=${d.member} and animal=${animal})
        on conflict do nothing returning animal`
      if (!added) return false
    } else if (op === 'term' || op === 'pause') {
      const animal = z.uuid().safeParse(text('animal')).data
      if (!animal) return false
      const [cat] = await tx`select id from animals where id=${animal} and not memorial for update`
      if (!cat) return false
      const [s] =
        await tx`select s.starts::text,s.ends::text,s.relationship,s.amount from direct_sponsorships s where s.donor=${d.id} and s.animal=${animal} and s.switched is null
 and not exists(select from open_sponsorships where payer=${d.member} and animal=${animal}) for update`
      if (!s || date < s.starts) return false
      if (op === 'pause') {
        if (s.ends && s.ends < date) return false
        await tx`update direct_sponsorships set ends=${date} where relationship=${s.relationship}`
      } else {
        if (!amount || date <= s.starts) return false
        await tx`insert into direct_past_terms(donor,animal,relationship,starts,ends,amount,actor)
 values(${d.id},${animal},${s.relationship},${s.starts},least(${s.ends}::date,${date}::date-1),${s.amount},${actor})`
        await tx`update direct_sponsorships set starts=${date},ends=null,amount=${amount},online=null where relationship=${s.relationship}`
      }
    } else return false
  }
  await tx`update direct_donors set version=gen_random_uuid(),"updatedAt"=now() where id=${d.id}`
  return true
}

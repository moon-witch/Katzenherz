import { error } from '@sveltejs/kit'
import { requireEditor } from '$lib/server/auth/editor'
import { conversations, id } from '$lib/server/supporters/questions'
import { contributions, cursor } from '$lib/server/supporters/impact'
import { annualArchive } from '$lib/server/supporters/archive'
import { accountAnimals } from '$lib/server/supporters/coverage'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  if (!locals.editor) error(403)
  if (!url.searchParams.has('person')) return { profile: null }
  const person = id(url.searchParams.get('person'))
  const sql = locals.db.$client
  const contact = await sql.begin(async (tx) => {
    await requireEditor(tx, locals)
    const [row] = await tx<
      { name: string; email: string; donor: string | null; delivery: string | null }[]
    >`select u.name,u.email,d.id donor,d.delivery from users u left join direct_donors d on d.member=u.id or (d.member is null and d.email=lower(u.email)) where u.id=${person} and u."emailVerified" and not exists(select from staff s where s."userId"=u.id) order by d.member nulls last limit 1`
    return row ?? error(404)
  })
  const [cats, agreements, threads, archive, history, transfers, outstanding] = await Promise.all([
    accountAnimals(sql, person),
    sql<{ key: string; animal: string; method: string; amount: number; currency: string }[]>`
      select o.id::text key,o.animal,o.method,paid.amount,o.currency from mandates m
      join payment_orders o on o.id=m.contract join coverage c on c.contract=m.contract and c.period=m.period
      join ledger paid on paid.id=c.entry where o.payer=${person} and c.starts<=now() and now()<c.ends
      union all select 'bank',s.animal,'Überweisung',s.amount,'CHF' from direct_sponsorships s
      join direct_donors d on d.id=s.donor where d.member=${person} and direct_access(d.member,s.animal,null,now())`,
    conversations(sql, person),
    annualArchive(sql, person),
    contributions(sql, person, null, cursor(url.searchParams)),
    sql<
      { id: string; paid: string; purpose: string; amount: number }[]
    >`select t.id,t.paid::text,t.purpose,t.amount from current_transfers t join direct_donors d on d.id=t.donor where d.member=${person} and t.amount>0 order by t.paid desc,t.id desc`,
    sql<
      { id: string; name: string; amount: number; currency: string }[]
    >`select o.id,concat_ws(' · ',a.name,l.name) name,coalesce(m."nextAmount",o.rappen) amount,o.currency from mandates m join payment_orders o on o.id=m.contract join animals a on a.id=o.animal join locations l on l.id=a."locationId" where o.payer=${person} and m.state='active' and m.failure is not null`,
  ])
  return {
    profile: {
      person,
      contact,
      cats: cats.map((cat) => ({
        ...cat,
        agreements: agreements.filter((row) => row.animal === cat.id),
      })),
      threads,
      archive,
      history,
      transfers: Array.from(transfers),
      outstanding: Array.from(outstanding),
    },
  }
}

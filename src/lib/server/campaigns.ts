import type { Sql } from 'postgres'
export type Campaign = {
  id: string
  slug: string
  title: string
  purpose: string
  target: number
  total: number
  settled: number
  refunds: number
  closes: string
  open: boolean
}
export async function results(sql: Sql, slug?: string) {
  const rows = await sql<
    (Omit<Campaign, 'settled' | 'total' | 'refunds'> & {
      net: string
      gross: string
      returned: string
    })[]
  >`
 select c.id,c.title,c.slug,c.purpose,c.target,c.closes,c.open and c.closes>now() as open,
 coalesce(sum(l.amount),0)::text net,
 coalesce(sum(l.amount) filter(where l.amount>0),0)::text gross,
 coalesce(-sum(l.amount) filter(where l.amount<0),0)::text returned
 from campaigns c left join payment_orders o on o.campaign=c.id
 left join ledger l on l.intent=o.id and l.accepted and l.currency='CHF'
 where c.released is not null ${slug ? sql`and c.slug=${slug}` : sql``}
 group by c.id order by open desc,c.closes desc,c.id`
  return Array.from(rows, ({ net, gross, returned, ...item }) => ({
    ...item,
    total: Number(net),
    settled: Number(gross),
    refunds: Number(returned),
  }))
}

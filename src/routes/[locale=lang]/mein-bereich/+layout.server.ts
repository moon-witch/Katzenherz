import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = async ({ locals, url }) => {
  if (!locals.member || url.pathname.endsWith('/favoriten')) return { paymentIssue: null }
  const [problem] = await locals.db.$client<{ id: string; recurring: boolean }[]>`
 select o.id,m.contract is not null recurring from payment_orders o
 left join mandates m on m.contract=o.id
 where o.payer=${locals.member} and (
 (m.state='active' and m.failure is not null and not exists(select from collection_holds h where h.contract=o.id))
 or (m.contract is null and o.status='failed' and o.created>now()-interval '14 days'
 and not exists(select from payment_orders paid where paid.payer=o.payer and paid.created>o.created and paid.status='paid'
 and paid.animal is not distinct from o.animal and paid.campaign is not distinct from o.campaign
 and exists(select from gifts where contract=o.id)=exists(select from gifts where contract=paid.id))))
 order by recurring desc,o.created desc limit 1`
  return { paymentIssue: problem ?? null }
}

import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = async ({ locals, url }) => {
  if (!locals.member || url.pathname.endsWith('/favoriten'))
    return {
      paymentIssue: null,
      unread: 0,
      unreadUpdates: [] as { animal: string; post: string }[],
    }
  const [badge] = await locals.db.$client<
    { count: number }[]
  >`select count(*)::int from questions q join question_messages m on m.question=q.id
 left join question_messages seen on seen.id=q."readVersion"
 where q.asker=${locals.member} and m.answer and (seen.id is null or (m.sent,m.id)>(seen.sent,seen.id))`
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
  const updates = await locals.db.$client<
    { animal: string; post: string }[]
  >`select distinct u.animal,u.id post from account_animals a join supporter_updates u on a.animal=u.animal where a.person=${locals.member} and u.published between now()-interval '30 days' and now() and may_read_update(a.person,u) and not exists(select from update_feedback f where f.post=u.id and f.person=a.person)`
  return {
    unreadUpdates: Array.from(updates),
    unread: badge.count,
    paymentIssue: problem ?? null,
  }
}

import { noticeLetter, type Notice } from '../email/notices'
import { deliveryMail } from './mail'
import { createTransport } from 'nodemailer'
import type { Sql } from 'postgres'

export async function deliver(sql: Sql, operation: string) {
  const id = operation.slice('notice:'.length)
  // After an interrupted SMTP handoff there is no safe automatic replay.
  const message = await sql.begin(async (tx) => {
    // Serialize the queued-to-sending decision with stops and renewals.
    await tx`select from mandates m join notices n on m.contract=n.target
      where n.id=${id} and n.purpose in ('renewal','failure') and n.state='queued' for update of m`
    const [row] = await tx<
      (Notice & { email: string; allowed: boolean; state: string })[]
    >`select e.occurred paid_at,m.due,sponsored.name animal,
    coalesce(cr.content->'translations'->coalesce(p.locale,o.locale)->>'title',cr.content->>'title',c.title) campaign,
    g.contract is not null gift,n.recipient is null guest,l.amount paid_amount,n.state,n.purpose,n.target,n."renewalDue",
    o.currency,o.method,coalesce(m."nextAmount",o.rappen) rappen,
    case when n.recipient is null then o."receiptEmail" else u.email end email,coalesce(p.locale,q.locale,o.locale,u."websiteLocale",'de') as lang,
    (u."emailVerified" or (n.purpose='receipt' and n.recipient is null and o.payer is null and o."receiptEmail" is not null)) and (n.purpose not in ('failure','renewal') or not exists(select from collection_holds where contract=n.target)) and case n.purpose
    when 'update' then may_read_update(u.id,s) and has_access(u.id,s.animal,null,now()) and not a.memorial
      and coalesce(case when s.recipient is null then p.shared else p.personal end,true)
    when 'answer' then q.asker=u.id and coalesce(p.answers,true) and (q."contactTopic" is not null or not cat.memorial)
    when 'receipt' then o.status='paid'
    when 'renewal' then o.status='paid' and m.state='active' and m.failure is null
      and m.due=n."renewalDue" and m.due>clock_timestamp() and not sponsored.memorial
      and not exists(select from payment_events e where e.intent=o.id
        and e.processed is null and e.kind in ('cancelled','revoked'))
    when 'failure' then not exists(select from payment_events e where e.intent=o.id and e.processed is null)
      and not sponsored.memorial and m.failure is not null and m.state='active' and n.operation='failure:'||o.id||':'||(m.period+1)
    else false end as allowed
    from notices n left join users u on n.recipient=u.id
    left join ledger l on n.purpose='receipt' and n.operation='receipt:'||l.id and l.intent=n.target and l.accepted and l.amount>0
    left join payment_orders o on o.id=n.target and o.payer is not distinct from n.recipient
    left join payment_events e on e.id=l.event
    left join gifts g on g.contract=o.id
    left join campaigns c on c.id=o.campaign
    left join campaign_revisions cr on cr.version=o."campaignVersion"
    left join preferences p on p.member=u.id
    left join question_messages msg on n.purpose='answer' and msg.id=n.target and msg.answer
    left join questions q on q.id=msg.question
    left join animals cat on cat.id=q.animal
    left join supporter_updates s on n.target=s.id
    left join animals a on s.animal=a.id
    left join animals sponsored on sponsored.id=o.animal
    left join mandates m on m.contract=o.id where n.id=${id} for update of n`
    if (row?.state === 'sending')
      await tx`update notices set state='uncertain' where id=${id} and (sending_at is null or sending_at < now()-interval '45 seconds')`
    if (row?.state !== 'queued') return
    const binding = row.allowed ? deliveryMail(process.env, row.email) : null
    if (row.purpose === 'renewal' && row.allowed)
      await tx`update notices set quoted_amount=${row.rappen} where id=${id}`
    await tx`update notices set sending_at=case when ${row.allowed} and purpose in ('renewal','failure') then clock_timestamp() end,state=${row.allowed ? 'sending' : 'suppressed'} where id=${id}`
    if (binding) return { ...row, binding }
  })
  if (!message) return
  const mail = createTransport({
    ...message.binding.transport,
    connectionTimeout: 5000,
    socketTimeout: 10000,
  })
  let state = 'uncertain'
  try {
    const result = await mail.sendMail({
      messageId: '<' + id + '@example.test>',
      from: message.binding.from,
      to: message.binding.to,
      ...noticeLetter(message, process.env.ORIGIN ?? '', process.env.KH_STAGE === 'production'),
    })
    state = result.accepted.length === 1 ? 'accepted' : 'failed'
  } catch (error) {
    if (error instanceof Error && 'responseCode' in error && Number(error.responseCode) >= 500)
      state = 'failed'
    // Leave ambiguous submissions for operator review.
  }
  await sql`update notices set state=${state},sent_at=case when purpose in ('renewal','failure') and ${state}='accepted' then clock_timestamp() end where id=${id} and state='sending'`
}

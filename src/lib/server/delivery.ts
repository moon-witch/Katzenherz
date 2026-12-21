import { createTransport } from 'nodemailer'
import type { Sql } from 'postgres'

const copy = {
  de: {
    receipt: 'Zahlung bestätigt',
    failure: 'Zahlung prüfen',
    update: 'Neue Nachricht im persönlichen Bereich',
  },
  en: {
    receipt: 'Payment confirmed',
    failure: 'Check your payment',
    update: 'New message in your account',
  },
  el: {
    receipt: 'Επιβεβαίωση πληρωμής',
    failure: 'Ελέγξτε την πληρωμή σας',
    update: 'Νέο μήνυμα στον λογαριασμό σας',
  },
}
export async function deliver(sql: Sql, operation: string) {
  if (process.env.SMTP_HOST !== '127.0.0.1' || process.env.SMTP_PORT !== '51025')
    throw Error('Local Mailpit required')
  const id = operation.slice('notice:'.length)
  // After an interrupted SMTP handoff there is no safe automatic replay.
  const message = await sql.begin(async (tx) => {
    const [row] =
      await tx`select n.state,n.purpose,u.email,coalesce(p.locale,o.locale,'de') as lang,
    u."emailVerified" and case n.purpose
    when 'update' then may_read_update(u.id,s) and has_access(u.id,s.animal,null,now()) and not a.memorial
      and coalesce(case when s.recipient is null then p.shared else p.personal end,true)
    when 'receipt' then o.status='paid'
    when 'failure' then m.failure is not null and m.state='active' and n.operation='failure:'||o.id||':'||(m.period+1)
    else false end as allowed
    from notices n join users u on n.recipient=u.id
    left join preferences p on p.member=u.id
    left join supporter_updates s on n.target=s.id
    left join animals a on s.animal=a.id
    left join payment_orders o on o.id=n.target and o.payer=u.id
    left join mandates m on m.contract=o.id where n.id=${id} for update of n`
    if (row?.state === 'sending') await tx`update notices set state='uncertain' where id=${id}`
    if (row?.state !== 'queued') return
    await tx`update notices set state=${row.allowed ? 'sending' : 'suppressed'} where id=${id}`
    if (row.allowed) return row
  })
  if (!message) return
  const lang = message.lang === 'en' ? 'en' : message.lang === 'el' ? 'el' : 'de'
  const subject = copy[lang][message.purpose as keyof typeof copy.de]
  const mail = createTransport({
    host: '127.0.0.1',
    port: 51025,
    connectionTimeout: 5000,
    socketTimeout: 10000,
  })
  let state = 'uncertain'
  try {
    const result = await mail.sendMail({
      messageId: '<' + id + '@example.test>',
      from: 'KatzenHerz <mail@example.test>',
      to: message.email,
      subject,
      text: 'KatzenHerz · ' + subject,
    })
    if (result.accepted.length === 1) state = 'accepted'
  } catch {
    // Leave ambiguous submissions for operator review.
  }
  await sql`update notices set state=${state} where id=${id} and state='sending'`
}

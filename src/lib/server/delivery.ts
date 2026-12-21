import { createTransport } from 'nodemailer'
import type { Sql } from 'postgres'

const copy = {
  de: {
    answer: 'Neue Antwort im persönlichen Bereich',
    renewal: 'Nächste monatliche Zahlung',
    receipt: 'Zahlung bestätigt',
    failure: 'Zahlung prüfen',
    update: 'Neue Nachricht im persönlichen Bereich',
  },
  en: {
    answer: 'New reply in your account',
    renewal: 'Upcoming monthly payment',
    receipt: 'Payment confirmed',
    failure: 'Check your payment',
    update: 'New message in your account',
  },
  el: {
    answer: 'Νέα απάντηση στον λογαριασμό σας',
    renewal: 'Επόμενη μηνιαία πληρωμή',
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
    // Serialize the queued-to-sending decision with stops and renewals.
    await tx`select from mandates m join notices n on m.contract=n.target
      where n.id=${id} and n.purpose='renewal' and n.state='queued' for update of m`
    const [row] =
      await tx`select n.state,n.purpose,n.target,n."renewalDue",o.method,o.rappen,u.email,coalesce(p.locale,q.locale,o.locale,'de') as lang,
    u."emailVerified" and case n.purpose
    when 'update' then may_read_update(u.id,s) and has_access(u.id,s.animal,null,now()) and not a.memorial
      and coalesce(case when s.recipient is null then p.shared else p.personal end,true)
    when 'answer' then q.asker=u.id and coalesce(p.answers,true) and not cat.memorial
    when 'receipt' then o.status='paid'
    when 'renewal' then o.status='paid' and m.state='active' and m.failure is null
      and m.due=n."renewalDue" and m.due>clock_timestamp() and not sponsored.memorial
      and not exists(select from local_provider_events e where e.intent=o.id
        and e.processed is null and e.kind in ('cancelled','revoked'))
    when 'failure' then m.failure is not null and m.state='active' and n.operation='failure:'||o.id||':'||(m.period+1)
    else false end as allowed
    from notices n join users u on n.recipient=u.id
    left join preferences p on p.member=u.id
    left join question_messages msg on n.purpose='answer' and msg.id=n.target and msg.answer
    left join questions q on q.id=msg.question
    left join animals cat on cat.id=q.animal
    left join supporter_updates s on n.target=s.id
    left join animals a on s.animal=a.id
    left join payment_orders o on o.id=n.target and o.payer=u.id
    left join animals sponsored on sponsored.id=o.animal
    left join mandates m on m.contract=o.id where n.id=${id} for update of n`
    if (row?.state === 'sending') await tx`update notices set state='uncertain' where id=${id}`
    if (row?.state !== 'queued') return
    if (row.allowed && (row.purpose === 'answer' || row.purpose === 'renewal')) {
      const origin = new URL(process.env.ORIGIN ?? '')
      if (
        !['localhost', '127.0.0.1'].includes(origin.hostname) ||
        !['http:', 'https:'].includes(origin.protocol)
      )
        throw Error('Local app required')
      row.link =
        origin.origin +
        '/' +
        row.lang +
        '/mein-bereich/' +
        (row.purpose === 'answer' ? 'antwort/' + row.target : 'zahlungen')
    }
    await tx`update notices set state=${row.allowed ? 'sending' : 'suppressed'} where id=${id}`
    if (row.allowed) return row
  })
  if (!message) return
  const lang = message.lang === 'en' ? 'en' : message.lang === 'el' ? 'el' : 'de'
  const subject = copy[lang][message.purpose as keyof typeof copy.de]
  const lines = ['KatzenHerz · ' + subject]
  if (message.purpose === 'renewal') {
    const locale = message.lang === 'de-CH' ? 'de-CH' : lang
    const amount = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'CHF',
      currencyDisplay: 'code',
    }).format(message.rappen / 100)
    const due = new Intl.DateTimeFormat(locale, {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Europe/Zurich',
    }).format(new Date(message.renewalDue))
    const simulation = {
      de: 'Lokale Simulation · Kein echtes Geld',
      en: 'Local simulation · No real payment',
      el: 'Τοπική προσομοίωση · Χωρίς πραγματική χρέωση',
    }
    lines.push(
      simulation[lang],
      amount + ' · ' + message.method + ' · #' + message.target.slice(-8),
      due + ' (Europe/Zurich)',
    )
  }
  if (message.link) lines.push(message.link)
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
      text: lines.join('\n'),
    })
    state = result.accepted.length === 1 ? 'accepted' : 'failed'
  } catch (error) {
    if (error instanceof Error && 'responseCode' in error && Number(error.responseCode) >= 500)
      state = 'failed'
    // Leave ambiguous submissions for operator review.
  }
  await sql`update notices set state=${state} where id=${id} and state='sending'`
}

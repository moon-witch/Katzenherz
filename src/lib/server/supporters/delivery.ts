import { deliveryMail } from './mail'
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
  const id = operation.slice('notice:'.length)
  // After an interrupted SMTP handoff there is no safe automatic replay.
  const message = await sql.begin(async (tx) => {
    // Serialize the queued-to-sending decision with stops and renewals.
    await tx`select from mandates m join notices n on m.contract=n.target
      where n.id=${id} and n.purpose in ('renewal','failure') and n.state='queued' for update of m`
    const [row] =
      await tx`select l.amount paid_amount,n.state,n.purpose,n.target,n."renewalDue",o.currency,o.method,coalesce(m."nextAmount",o.rappen) rappen,case when n.recipient is null then o."receiptEmail" else u.email end email,coalesce(p.locale,q.locale,o.locale,'de') as lang,
    (u."emailVerified" or (n.purpose='receipt' and n.recipient is null and o.payer is null and o."receiptEmail" is not null)) and (n.purpose not in ('failure','renewal') or not exists(select from collection_holds where contract=n.target)) and case n.purpose
    when 'update' then may_read_update(u.id,s) and has_access(u.id,s.animal,null,now()) and not a.memorial
      and coalesce(case when s.recipient is null then p.shared else p.personal end,true)
    when 'answer' then q.asker=u.id and coalesce(p.answers,true) and not cat.memorial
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
    left join preferences p on p.member=u.id
    left join question_messages msg on n.purpose='answer' and msg.id=n.target and msg.answer
    left join questions q on q.id=msg.question
    left join animals cat on cat.id=q.animal
    left join supporter_updates s on n.target=s.id
    left join animals a on s.animal=a.id
    left join payment_orders o on o.id=n.target and o.payer is not distinct from n.recipient
    left join animals sponsored on sponsored.id=o.animal
    left join mandates m on m.contract=o.id where n.id=${id} for update of n`
    if (row?.state === 'sending')
      await tx`update notices set state='uncertain' where id=${id} and (sending_at is null or sending_at < now()-interval '45 seconds')`
    if (row?.state !== 'queued') return
    if (row.allowed) row.binding = deliveryMail(process.env, row.email)
    if (row.allowed && ['answer', 'renewal', 'failure'].includes(row.purpose)) {
      const origin = new URL(process.env.ORIGIN ?? '')
      row.link =
        origin.origin +
        '/' +
        row.lang +
        '/mein-bereich/' +
        (row.purpose === 'answer' ? 'antwort/' + row.target : 'zahlungen')
    }
    if (row.purpose === 'renewal' && row.allowed)
      await tx`update notices set quoted_amount=${row.rappen} where id=${id}`
    await tx`update notices set sending_at=case when ${row.allowed} and purpose in ('renewal','failure') then clock_timestamp() end,state=${row.allowed ? 'sending' : 'suppressed'} where id=${id}`
    if (row.allowed) return row
  })
  if (!message) return
  const lang = message.lang === 'en' ? 'en' : message.lang === 'el' ? 'el' : 'de'
  const subject = copy[lang][message.purpose as keyof typeof copy.de]
  const lines = ['KatzenHerz · ' + subject]
  if (message.purpose === 'receipt') {
    if (message.paid_amount)
      lines.push(
        {
          de: 'Vielen Dank für deine Unterstützung!',
          en: 'Thank you for your support!',
          el: 'Σε ευχαριστούμε για τη στήριξή σου!',
        }[lang],
        message.currency +
          ' ' +
          (message.paid_amount / 100).toFixed(2) +
          ' · ' +
          message.method +
          ' · #' +
          message.target.slice(-8),
      )
  }
  if (message.purpose === 'failure') {
    lines.push(
      {
        de: 'Dein Monatsbeitrag ist noch offen. Bitte prüfe die Zahlung in deinem Mitgliederbereich. Bleibt sie offen, endet deine Patenschaft automatisch in 14 Tagen. Du erhältst keine weitere Zahlungserinnerung.',
        en: 'Your monthly payment is overdue. Please check the payment in your account. If it remains unpaid, your sponsorship will end automatically in 14 days. This is the only overdue reminder.',
        el: 'Η μηνιαία πληρωμή σου εκκρεμεί. Έλεγξέ τη στον λογαριασμό σου. Αν δεν πληρωθεί, η αναδοχή θα λήξει αυτόματα σε 14 ημέρες. Αυτή είναι η μοναδική υπενθύμιση.',
      }[lang],
      message.method + ' · #' + message.target.slice(-8),
    )
  }
  if (message.purpose === 'renewal') {
    const locale = message.lang === 'de-CH' ? 'de-CH' : lang
    const amount = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: message.currency,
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
      ...(process.env.KH_STAGE === 'production' ? [] : [simulation[lang]]),
      amount + ' · ' + message.method + ' · #' + message.target.slice(-8),
      due + ' (Europe/Zurich)',
    )
  }
  if (message.link) lines.push(message.link)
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
      subject,
      text: lines.join('\n'),
    })
    state = result.accepted.length === 1 ? 'accepted' : 'failed'
  } catch (error) {
    if (error instanceof Error && 'responseCode' in error && Number(error.responseCode) >= 500)
      state = 'failed'
    // Leave ambiguous submissions for operator review.
  }
  await sql`update notices set state=${state},sent_at=case when purpose in ('renewal','failure') and ${state}='accepted' then clock_timestamp() end where id=${id} and state='sending'`
}

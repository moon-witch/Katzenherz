import { expect } from '@playwright/test'
import type { Sql } from 'postgres'
import { scheduleRenewals } from '../../../src/lib/server/payments/renewals'

// Pause between the real scheduler and the worker's SMTP handoff.
export async function queueReminder(sql: Sql, contract: string) {
  if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  await sql`update mandates set due=now()+interval '12 hours' where contract=${contract}`
  await scheduleRenewals(sql, 24)
  const rows = await sql`select n.id,u.email from notices n join users u on u.id=n.recipient
 where n.purpose='renewal' and n.target=${contract} and n.state='queued'`
  expect(rows).toHaveLength(1)
  return rows[0]
}

export async function verifySuppression(sql: Sql, id: string) {
  expect(await sql`select from notices where id=${id} and state='suppressed'`).toHaveLength(1)
}

export async function onlyReminder(
  email: string,
  contract: string,
  subject = 'Nächste monatliche Zahlung',
) {
  const api = 'http://127.0.0.1:58025/api/v1/'
  const result = await (
    await fetch(api + 'search?query=' + encodeURIComponent('to:' + email))
  ).json()
  const reminders = result.messages.filter((m: { Subject: string }) => m.Subject === subject)
  expect(reminders).toHaveLength(1)
  const mail = await (await fetch(api + 'message/' + reminders[0].ID)).json()
  expect(mail.Text).toContain('#' + contract.slice(-8))
  return mail.Text as string
}

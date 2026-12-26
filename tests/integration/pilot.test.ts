import { mkdir, writeFile } from 'node:fs/promises'
import { test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { pilot } from '../../ops/checks/pilot'
import { retention } from '../../ops/checks/retention'
import { beginAttempt, confirmAttempt } from '../../src/lib/server/supporters/invitations'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
test('weekly snapshot holds interrupted invitations until review and preserves the handoff date', async () => {
  const sql = postgres(local.DATABASE_URL)
  const email = crypto.randomUUID() + '@example.test'
  try {
    const [donor] =
      await sql`insert into direct_donors(email,name,language,address,phone,history) values(${email},'Private Name','de','','','[]') returning id,version`
    const before = await pilot(sql)
    const attempt = await sql.begin((tx) => beginAttempt(tx, donor.id, donor.version))
    const confirm = () => sql.begin((tx) => confirmAttempt(tx, donor.id, donor.version))
    expect(await confirm()).toBe(false)
    const [old] =
      await sql`update invitation_attempts set started=now()-interval '16 days' where id=${attempt} returning started`
    const inserted =
      await sql`insert into payment_orders(request,method,rappen,locale,created) values(gen_random_uuid(),'TWINT',1500,'de',${before.week.start}::date::timestamp at time zone 'Europe/Zurich'),(gen_random_uuid(),'TWINT',1500,'de',${before.week.until}::date::timestamp at time zone 'Europe/Zurich') returning id`
    expect(inserted).toHaveLength(2)
    const report = await pilot(sql, {
      profileSessions: 4,
      checkoutSessions: 2,
      medianMinutesFromReceipt: null,
    })
    const started = (r: typeof report) => r.orders.reduce((count, row) => count + row.started, 0)
    expect(started(report)).toBe(started(before) + 1)
    expect(report.exceptions.invitations).toBe(before.exceptions.invitations + 1)
    await expect(pilot(sql, { ...report.manual, email })).rejects.toThrow()
    await expect(pilot(sql, { ...report.manual, checkoutSessions: 9 })).rejects.toThrow()
    const inventory = await retention(sql)
    for (const value of [email, donor.id, donor.version, attempt, 'Private Name', inserted[0].id])
      expect(JSON.stringify({ report, inventory })).not.toContain(value)
    expect(await confirm()).toBe(true)
    expect(await confirm()).toBe(false)
    const [row] = await sql`select sent,delivery from direct_donors where id=${donor.id}`
    expect(row).toEqual({ sent: old.started, delivery: 'sent' })
    expect((await pilot(sql)).exceptions.invitations).toBe(before.exceptions.invitations)
    if (process.env.KH_PILOT_REHEARSAL === '1') {
      await mkdir('.local', { recursive: true })
      await writeFile(
        '.local/pilot-synthetic.json',
        JSON.stringify({ report, inventory }, null, 2),
        { mode: 0o600 },
      )
    }
  } finally {
    await sql.end()
  }
})

test('a mature cohort counts a readable private update only for the intended first-time sponsor', async () => {
  const sql = postgres(local.DATABASE_URL)
  try {
    const before = await pilot(sql)
    const animal = '00000000-0000-4000-8000-000000000010'
    const person = crypto.randomUUID(),
      other = crypto.randomUUID()
    const [time] =
      await sql`select (${before.week.start}::date-28)::timestamp at time zone 'Europe/Zurich' as booked`
    for (const id of [person, other]) {
      await sql`insert into users(id,name,email)values(${id},'Example',${id + '@example.test'})`
      const [order] =
        await sql`insert into payment_orders(request,payer,animal,method,rappen,locale,status,created)values(gen_random_uuid(),${id},${animal},'TWINT',1500,'de','paid',${time.booked}) returning id`
      const [event] =
        await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result) values(gen_random_uuid(),${crypto.randomUUID()},${order.id},'TWINT','kh-local','CHF',1500,'paid',0,${time.booked},now(),'paid') returning id,reference`
      await sql`insert into ledger(event,reference,intent,period,amount,currency,accepted,booked) values(${event.id},${event.reference},${order.id},0,1500,'CHF',true,${time.booked})`
    }
    await sql`insert into supporter_updates(animal,author,recipient,content,published) values(${animal},${other},${person},'{}',${time.booked}::timestamptz+interval '1 day')`
    const after = await pilot(sql)
    expect(after.news.eligible).toBe(before.news.eligible + 2)
    expect(after.news.reached).toBe(before.news.reached + 1)
  } finally {
    await sql.end()
  }
})

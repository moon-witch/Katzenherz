import { afterAll, test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import {
  beginAttempt,
  finishAttempt,
  submitInvitation,
  confirmAttempt,
} from '../../src/lib/server/supporters/invitations'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
async function start() {
  const [row] =
    await sql`insert into direct_donors(email,name,language,address,phone,history) values(${crypto.randomUUID() + '@example.test'},'Example','de','','','[]') returning id,version`
  await sql.begin((tx) => beginAttempt(tx, row.id, row.version))
  return row
}
test('R9 distinguishes accepted, refused and lost acknowledgements', async () => {
  expect(await submitInvitation(async () => ({ accepted: ['demo'] }))).toBe('accepted')
  expect(
    await submitInvitation(async () => {
      throw Object.assign(Error(), { responseCode: 550 })
    }),
  ).toBe('failed')
  const outcome = await submitInvitation(async () => {
    throw Error('lost reply')
  })
  expect(outcome).toBe('uncertain')
  const { id, version } = await start()
  expect(await sql.begin((tx) => finishAttempt(tx, id, version, outcome))).toBe(true)
  expect(await sql.begin((tx) => finishAttempt(tx, id, version, 'accepted'))).toBe(false)
  expect(
    await sql`select from direct_donors where id=${id} and delivery='sending' and sent is null`,
  ).toHaveLength(1)
  expect(await sql.begin((tx) => confirmAttempt(tx, id, version))).toBe(true)
  expect(await sql.begin((tx) => confirmAttempt(tx, id, version))).toBe(false)
})
test('R9 interrupted submissions require review and retain original expiry', async () => {
  const { id, version } = await start()
  expect(await sql.begin((tx) => confirmAttempt(tx, id, version))).toBe(false)
  await sql`update invitation_attempts set started=now()-interval '16 days' where version=${version}`
  expect(await sql.begin((tx) => confirmAttempt(tx, id, version))).toBe(true)
  expect(
    await sql`select from direct_donors where id=${id} and sent<now()-interval '14 days'`,
  ).toHaveLength(1)
})
test('R9 a late SMTP reply cannot undo withdrawal', async () => {
  const { id, version } = await start()
  await sql`update direct_donors set version=gen_random_uuid(),delivery='draft' where id=${id}`
  expect(await sql.begin((tx) => finishAttempt(tx, id, version, 'accepted'))).toBe(false)
  expect(await sql`select from direct_donors where id=${id} and delivery='draft'`).toHaveLength(1)
})

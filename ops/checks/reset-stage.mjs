import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import postgres from 'postgres'
const url = process.env.DATABASE_URL
assert.equal(url, 'postgres://kh:localonly@127.0.0.1:55432/kh')
const admin = postgres(url)
const name = 'kh_test_' + crypto.randomUUID().replaceAll('-', '')
const env = { ...process.env, DATABASE_URL: new URL('/' + name, url).href }
const sql = postgres(env.DATABASE_URL)
try {
  await admin`create database ${admin(name)}`
  execFileSync('pnpm', ['migrate'], { env, stdio: 'inherit' })
  await sql`with editor as(insert into users(name,email,"emailVerified") values('Stage','stage@example.test',true) returning id) insert into staff("userId") select id from editor`
  const restore = () =>
    execFileSync(process.execPath, ['ops/backup/reset-stage.mjs', process.argv[2]], {
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  console.log(restore().trim().split('\n').slice(-4).join('\n'))
  assert.throws(restore, /empty migrated database/)
} finally {
  await sql.end()
  await admin`drop database if exists ${admin(name)} with (force)`
  await admin.end()
}

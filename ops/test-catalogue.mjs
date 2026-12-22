// Run after pnpm build and node ops/pack-catalogue.mjs against isolated compose.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import postgres from 'postgres'
const url = process.env.DATABASE_URL
assert.equal(url, 'postgres://kh:localonly@127.0.0.1:55432/kh')
const admin = postgres(url)
const name = 'kh_test_' + crypto.randomUUID().replaceAll('-', '')
const env = { ...process.env, DATABASE_URL: new URL('/' + name, url).href }
const sql = postgres(env.DATABASE_URL)
function run(...args) {
  const result = execFileSync('pnpm', args, { env, encoding: 'utf8' })
  console.log(result.trim().split('\n').at(-1))
  return result
}
function prepare(flag) {
  return run('exec', 'node', 'build/prepare.mjs', flag)
}
await admin`create database ${admin(name)}`
try {
  run('migrate')
  run('seed')
  prepare('--approved-stage-20261222')
  const originals = () => sql`select id,story,photo from profiles where current order by id`
  const before = await originals()
  assert.match(prepare('--catalogue-preview'), /preview 140 photos 413 skipped 0/)
  assert.deepEqual(await originals(), before)
  assert.match(prepare('--catalogue-publish'), /published 140 photos 413 skipped 0/)
  const after = await originals()
  assert.equal(after.length, before.length + 140)
  for (const row of before)
    assert.deepEqual(
      after.find((r) => r.id === row.id),
      row,
    )
  await sql`update animals set name='Editorial change',listed=false where name='Aizac'`
  assert.match(prepare('--catalogue-publish'), /published 0 photos 0 skipped 140/)
  assert.deepEqual(await originals(), after)
  assert.equal(
    (await sql`select from animals where name='Editorial change' and not listed`).length,
    1,
  )
} finally {
  await sql.end()
  await admin`drop database ${admin(name)} with (force)`
  await admin.end()
}

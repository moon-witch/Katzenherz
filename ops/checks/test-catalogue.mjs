// Run after pnpm build and node ops/pack-catalogue.mjs against isolated compose.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import postgres from 'postgres'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const approved = JSON.parse(readFileSync('ops/checks/catalogue-review.json', 'utf8'))
assert.ok(approved.reason.trim())
for (const [file, digest] of Object.entries(approved.sha256)) {
  assert.equal(
    createHash('sha256')
      .update(readFileSync('ops/' + file + '.json'))
      .digest('hex'),
    digest,
    'Review changed ' + file + ' and document count changes',
  )
}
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
  if (process.argv.includes('--regional')) {
    const campaigns = await sql`select * from campaigns order by id`
    const [original] = await sql`select entry,version from published_stories`
    assert.match(prepare('--regional-preview'), /preview 188 images 95 appeals 26 pages 5/)
    await sql`insert into page_revisions(section,author,content,language) select 'kontakt',"userId",'{"de":["Editorial","Draft"]}', 'de' from staff where active limit 1`
    await sql`insert into story_revisions(entry,author,content) select gen_random_uuid(),"userId",'{"title":"Bandito"}' from staff where active limit 1`
    assert.match(prepare('--regional-publish'), /published 187 images 94 appeals 26 pages 4/)
    assert.match(prepare('--regional-publish'), /published 0 images 0 appeals 0 pages 0/)
    assert.deepEqual(await sql`select * from campaigns order by id`, campaigns)
    assert.deepEqual(
      (await sql`select entry,version from published_stories where entry=${original.entry}`)[0],
      original,
    )
    assert.equal((await sql`select from published_stories`).length, approved.stories)
    assert.equal((await sql`select from published_pages where section='kontakt'`).length, 0)
    assert.equal(
      (
        await sql`select from story_revisions where content->>'title'='Bandito' and published is null`
      ).length,
      1,
    )
  } else {
    const originals = () => sql`select id,story,photo from profiles where current order by id`
    const before = await originals()
    assert.match(prepare('--catalogue-preview'), /preview 140 photos 413 skipped 0/)
    assert.deepEqual(await originals(), before)
    assert.match(prepare('--catalogue-publish'), /published 140 photos 413 skipped 0/)
    const after = await originals()
    assert.equal(after.length, before.length + approved.profiles)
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
  }
} finally {
  await sql.end()
  await admin`drop database ${admin(name)} with (force)`
  await admin.end()
}

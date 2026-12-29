import { previousDestination, previousPages } from '../../src/lib/server/publicLinks'
import { readFileSync } from 'node:fs'
// Synthetic approvals only. Dedicated disposable database, never a deployment.
import assert from 'node:assert/strict'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { local } from '../local/config'
import { storage } from '../../src/lib/server/media/storage'
import { translationCandidates } from '../../src/lib/server/imports/publicTranslations'
import { publication } from './publication'
import { decisions, originals, importItem, importPage } from './originals'
if (local.KH_STAGE || !local.DATABASE_URL.endsWith('/kh')) throw Error('Local rehearsal only')
const config = decisions(),
  archive = await publication()
config.editor = crypto.randomUUID()
for (const page of config.pages) page.decision = 'approved'
for (const item of archive.records) {
  item.language.de = item.decision = 'approved'
  for (const image of item.images) image.rights = 'approved'
  if (!item.original) Object.assign(config.undated, { [item.id]: 'unknown' })
}
const plan = await originals(archive, config)
const name = 'kh_test_' + crypto.randomUUID().replaceAll('-', '')
const root = postgres(local.DATABASE_URL),
  media = storage(local)
const objects = new Set<string>()
const tracked = {
  ...media,
  prepare(file: File) {
    const id = crypto.randomUUID()
    objects.add('asset:' + id)
    return media.prepare(file, id)
  },
  release(id: string, key: string) {
    objects.add('public:' + key)
    return media.release(id, key)
  },
}
try {
  await root`create database ${root(name)}`
  const db = postgres(local.DATABASE_URL.replace(/kh$/, name), {
    max: 1,
    onnotice: () => {},
    connection: { options: '-c kh.publication=production' },
  })
  try {
    await migrate(drizzle(db), { migrationsFolder: 'migrations' })
    await db`insert into users(id,name,email,"emailVerified","createdAt","updatedAt")values(${config.editor},'Test','editor@example.test',true,now(),now())`
    await db`insert into staff("userId")values(${config.editor})`
    async function run() {
      const ids = []
      for (const item of plan.items)
        ids.push(
          await db.begin('isolation level serializable', (tx) =>
            importItem(tx, tracked, config.editor, item),
          ),
        )
      for (const page of plan.approvedPages)
        ids.push(
          await db.begin('isolation level serializable', (tx) =>
            importPage(tx, config.editor, page),
          ),
        )
      return ids
    }
    const ids = await run()
    assert.equal(ids.length, 337)
    assert.deepEqual(await run(), ids)
    assert.equal(objects.size, 1024)
    const candidates = await db.begin('read only', (tx) => translationCandidates(tx))
    assert.equal(candidates.length, 337)
    const paths = new Set(
      candidates.map((c) => '/de/' + (c.kind === 'profile' ? 'katzen/' : 'aktuelles/') + c.id),
    )
    const index = JSON.parse(readFileSync('docs/design/assets/website/pages.json', 'utf8'))
    const expected = Object.keys(index)
      .map((u) => new URL(u).pathname)
      .filter((p) => p !== '/' && p !== '/spenden')
    assert.deepEqual(Object.keys(plan.redirects).sort(), expected.sort())
    for (const [url, path] of Object.entries(plan.redirects)) {
      if (!previousPages.has(url)) assert(paths.has(path))
      assert.equal(await previousDestination(db, url), path)
    }
    const [stats] =
      await db`select count(*)::int as missing from story_origin where original is null`
    assert.equal(stats.missing, 188)
    console.log(
      'Stable revisions',
      ids.length,
      'objects',
      objects.size,
      'redirects',
      Object.keys(plan.redirects).length,
      'translation matches',
      candidates.filter((c) => c.translations).length,
    )
  } finally {
    await db.end()
    await root`drop database ${root(name)}`
  }
} finally {
  await root.end()
  for (const key of objects) await media.erasePhoto(key)
}

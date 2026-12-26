// Populate a replacement database, never truncate or overwrite the running stage.
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import postgres from 'postgres'
const { DATABASE_URL, KH_STAGE, ORIGIN, S3_ENDPOINT, KH_IMAGE_REVISION, KH_EXPECTED_REVISION } =
  process.env
const db = new URL(DATABASE_URL)
const local =
  !KH_STAGE &&
  /^postgres:\/\/kh:localonly@127\.0\.0\.1:55432\/kh_test_[a-f0-9]{32}$/.test(DATABASE_URL) &&
  S3_ENDPOINT === 'http://127.0.0.1:53900'
const staging =
  KH_STAGE === 'staging' &&
  ORIGIN === 'https://katzenherz-staging.moonwitch.art' &&
  db.hostname === 'postgres' &&
  db.username === 'kh_runtime' &&
  db.pathname === '/kh' &&
  !db.search &&
  S3_ENDPOINT === 'http://garage:3900' &&
  KH_IMAGE_REVISION &&
  KH_IMAGE_REVISION === KH_EXPECTED_REVISION
if (!local && !staging) throw Error('Use an isolated replacement stage or local test database')
const source = resolve(local ? process.argv[2] : '/archive')
const cwd = await mkdtemp(join(tmpdir(), 'kh-stage-'))
const sql = postgres(DATABASE_URL, { max: 1 })
function run(script, ...args) {
  execFileSync(process.execPath, [resolve(script), ...args], { cwd, stdio: 'inherit' })
}
try {
  await sql`select pg_advisory_lock(72653493)`
  const [guard] = await sql`select exists(select from staff where active) editor,
 exists(select from animals union all select from payment_orders union all select from story_revisions union all select from direct_donors union all select from campaigns union all select from page_revisions union all select from users where id not in(select "userId" from staff)) occupied`
  if (!guard.editor || guard.occupied)
    throw Error('Use an empty migrated database with the staging editor already enrolled')
  run('ops/pack-catalogue.mjs', '--restore', source, '--fresh')
  for (const flag of ['--approved-stage-20261222', '--catalogue-publish', '--regional-publish'])
    run('build/prepare.mjs', flag)
  const [result] =
    await sql`select (select count(*)::int from profiles where current) profiles,(select count(*)::int from published_stories) stories,(select count(*)::int from published_pages) pages,(select count(*)::int from payment_orders) payments`
  console.log('Restored staging content', result)
  if (
    result.profiles !== 143 ||
    result.stories !== 189 ||
    result.pages !== 5 ||
    result.payments !== 0
  )
    throw Error('Unexpected counts. Keep previous staging running.')
} finally {
  await sql.end()
  await rm(cwd, { recursive: true, force: true })
}

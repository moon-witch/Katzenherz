import { verifyHistory } from './checks/migration-history'
import { assertRevision, assertSchema } from '../src/lib/server/release'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { publishStageTranslations } from '../src/lib/server/imports/publicTranslations'
import { fixtures } from './fixtures'

async function setup() {
  assertRevision(process.env)
  const { KH_STAGE, DATABASE_URL, KH_RUNTIME_PASSWORD } = process.env
  if (
    KH_STAGE !== 'staging' ||
    !DATABASE_URL ||
    !KH_RUNTIME_PASSWORD ||
    !/^[a-f0-9]{64}$/.test(KH_RUNTIME_PASSWORD)
  )
    throw Error()
  const url = new URL(DATABASE_URL)
  if (url.hostname !== 'postgres' || url.pathname !== '/kh' || url.username !== 'kh' || url.search)
    throw Error()
  const sql = postgres(DATABASE_URL, { max: 1, onnotice: () => {} })
  const db = drizzle(sql)
  try {
    await sql`select pg_advisory_lock(72653493)`
    await verifyHistory(sql)
    await migrate(db, { migrationsFolder: 'migrations' })
    await verifyHistory(sql, true)
    await assertSchema(sql)
    await sql.begin(async (tx) => {
      const [role] = await tx`select * from pg_roles where rolname='kh_runtime'`
      if (!role)
        await tx.unsafe("create role kh_runtime login password '" + KH_RUNTIME_PASSWORD + "'")
      else if (
        role.rolsuper ||
        role.rolcreatedb ||
        role.rolcreaterole ||
        role.rolreplication ||
        role.rolbypassrls
      )
        throw Error()
      await tx`grant usage on schema public to kh_runtime`
      await tx`grant select,insert,update,delete on all tables in schema public to kh_runtime`
      await tx`revoke insert,update,delete on publication_translations, payment_bindings from kh_runtime`
      await tx`grant usage,select on all sequences in schema public to kh_runtime`
    })
    if (process.argv.includes('--fixtures')) await fixtures(db)
    console.log('Matching publications', await publishStageTranslations(sql))
    const [result] = await sql`select count(*) as n from drizzle.__drizzle_migrations`
    console.log('Applied migrations', result.n)
    return result.n
  } finally {
    await sql.end()
  }
}
setup()
  .then((count) => console.log('KH_STAGE_COMPLETE', process.env.KH_IMAGE_REVISION, count))
  .catch((e) => {
    console.error(
      'Staging setup failed',
      /^[0-9A-Z]{5}$/.test(e?.code) ? e.code : 'configuration or migration',
    )
    process.exitCode = 1
  })

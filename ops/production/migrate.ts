import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { assertRevision, assertSchema } from '../../src/lib/server/release'
import { verifyHistory } from '../checks/migration-history'

async function run() {
  assertRevision(process.env)
  if (
    process.env.KH_STAGE !== 'production' ||
    process.env.KH_PAUSED_CHECKOUTS !== 'all' ||
    process.env.KH_MAIL_APPROVED !== 'rehearsal'
  )
    throw Error()
  let raw = ''
  for await (const part of process.stdin) {
    raw += part
    if (raw.length > 4096) throw Error()
  }
  const { owner, runtime } = JSON.parse(raw)
  if (
    typeof owner !== 'string' ||
    !owner ||
    typeof runtime !== 'string' ||
    !/^[a-f0-9]{64}$/.test(runtime) ||
    owner === runtime
  )
    throw Error()
  const connect = (username: string, password: string) =>
    postgres({
      host: 'postgres',
      port: 5432,
      database: 'kh',
      username,
      password,
      max: 1,
      connect_timeout: 10,
      onnotice: () => {},
    })
  const sql = connect('kh', owner)
  try {
    await sql`set lock_timeout='20s'`
    await sql`select pg_advisory_lock(72653493)`
    await verifyHistory(sql)
    const [role] =
      await sql`select rolcanlogin and not (rolsuper or rolcreatedb or rolcreaterole or rolreplication or rolbypassrls)
 and not exists(select from pg_auth_members where member=r.oid)
 and not exists(select from pg_class where relowner=r.oid)
 and not exists(select from pg_namespace where nspowner=r.oid)
 and not has_database_privilege(oid,current_database(),'CREATE')
 and not has_schema_privilege(oid,'public','CREATE') as restricted from pg_roles r where rolname='kh_runtime'`
    if (role && !role.restricted) throw Error()
    const app = connect('kh_runtime', runtime)
    try {
      if (role) await app`select 1`
      await migrate(drizzle(sql), { migrationsFolder: 'migrations' })
      await verifyHistory(sql, true)
      await sql.begin(async (tx) => {
        // Runtime input is restricted to 64 lower-case hex characters above.
        if (!role) await tx.unsafe("create role kh_runtime login password '" + runtime + "'")
        await tx`grant usage on schema public to kh_runtime`
        await tx`grant select,insert,update,delete on all tables in schema public to kh_runtime`
        await tx`grant usage,select on all sequences in schema public to kh_runtime`
        await tx`revoke all on publication_manifest,publication_translations,payment_bindings from kh_runtime`
        await tx`grant select on publication_manifest,publication_translations,payment_bindings to kh_runtime`
      })
      await assertSchema(app)
      const unsafe =
        await app`select from unnest(array['publication_manifest','publication_translations','payment_bindings']) as t(name)
 where has_table_privilege(name,'INSERT,UPDATE,DELETE,TRUNCATE') or has_any_column_privilege(name,'INSERT,UPDATE') or not has_table_privilege(name,'SELECT')`
      if (unsafe.length) throw Error()
      const [row] = await sql`select count(*)::int applied from drizzle.__drizzle_migrations`
      console.log(
        JSON.stringify({
          revision: process.env.KH_IMAGE_REVISION,
          applied: row.applied,
          restricted: true,
        }),
      )
    } finally {
      await app.end()
    }
  } finally {
    await sql.end()
  }
}
run().catch(() => {
  console.error('Production migration failed. Keep rollout paused.')
  process.exitCode = 1
})

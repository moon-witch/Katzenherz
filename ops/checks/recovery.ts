// Disposable local drill only. No worker, browser, provider or outbound mail.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { PDFDocument } from 'pdf-lib'
import { annualArchive } from '../../src/lib/server/supporters/archive'
import { execFileSync } from 'node:child_process'
import { mkdtemp, cp, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { local } from '../local/config'
import { fixtures } from '../fixtures'
import { verifyHistory } from './migration-history'
import { assertSchema } from '../../src/lib/server/release'
import { archiveMedia, recoverMedia } from '../../src/lib/server/media/history'
import { verifyMedia } from './vault'
const started = Date.now()
const uuid = () => crypto.randomUUID()
const name = () => 'kh_test_' + uuid().replaceAll('-', '')
const admin = postgres(local.DATABASE_URL)
const names = [name(), name(), name()]
const [source, restore, latest] = names.map((n) =>
  postgres(new URL('/' + n, local.DATABASE_URL).href),
)
const folder = await mkdtemp(join(tmpdir(), 'kh-drill-'))
const objects = [uuid(), uuid()]
const store = new S3Client({
  region: 'garage',
  endpoint: local.S3_ENDPOINT,
  forcePathStyle: true,
  credentials: { accessKeyId: local.S3_PRIVATE_KEY, secretAccessKey: local.S3_PRIVATE_SECRET },
})
const read = async (Key: string) =>
  (
    await store.send(new GetObjectCommand({ Bucket: 'kh-private', Key }))
  ).Body!.transformToByteArray()
const pg = (args: string[], input?: Buffer) =>
  execFileSync('docker', ['compose', 'exec', '-T', 'postgres', ...args], {
    input,
    maxBuffer: 64 * 1024 * 1024,
  })
const snapshot = async (sql: postgres.Sql) =>
  Array.from(
    await sql`select
(select count(*) from profiles) profiles,(select sum(amount) from ledger where accepted) total,
(select count(*) from mandates where state='active') agreements,
(select jsonb_agg(jsonb_build_array(intent,period,amount,currency,accepted,reference) order by id) from ledger) entries,
(select jsonb_agg(jsonb_build_array(contract,period,entry,starts,ends) order by contract,period) from coverage) periods,
(select jsonb_agg(jsonb_build_array(id,event,reason,checked) order by id) from payment_cases) cases,
(select count(*) from sponsor_names where pending is null) names,
(select count(*) from jobs where done is null) pending,
(select count(*) from direct_sponsorships) imported`,
  )
try {
  for (const n of names) await admin`create database ${admin(n)}`
  await cp('migrations', folder, { recursive: true })
  const journal = join(folder, 'meta/_journal.json')
  const data = JSON.parse(await readFile(journal, 'utf8'))
  data.entries = data.entries.slice(0, 41)
  await writeFile(journal, JSON.stringify(data))
  const db = drizzle(source)
  await migrate(db, { migrationsFolder: folder })
  await fixtures(db)
  const cat = '00000000-0000-4000-8000-000000000010',
    user = uuid(),
    donor = uuid()
  await source`insert into users(id,name,email)values(${user},'Fixture',${user + '@example.test'})`
  await source`insert into direct_donors(id,email,name,language,address,phone,history) values(${donor},${donor + '@example.test'},'Example','de','','','[]')`
  await source`insert into direct_sponsorships(donor,animal,amount,starts) values(${donor},${cat},3250,current_date-10)`
  const [o] =
    await source`insert into payment_orders(request,payer,animal,method,rappen,locale,status) values(gen_random_uuid(),${user},${cat},'TWINT',5000,'de','paid') returning id`
  const [e] =
    await source`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result) values(gen_random_uuid(),${uuid()},${o.id},'TWINT','kh-local','CHF',5000,'paid',0,now(),now(),'paid') returning id,reference`
  const [l] =
    await source`insert into ledger(event,reference,intent,period,amount,currency,accepted) values(${e.id},${e.reference},${o.id},0,5000,'CHF',true) returning id`
  await source`insert into mandates(contract,state,anchor,due,period) values(${o.id},'active',now(),now()+interval '1 month',0)`
  await source`insert into coverage(contract,period,entry,starts,ends) values(${o.id},0,${l.id},now(),now()+interval '1 month')`
  await source`insert into sponsor_names(person,animal,display) values(${user},${cat},'Sample')`
  const [refund] =
    await source`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred,processed,result) values(gen_random_uuid(),${uuid()},${o.id},'TWINT','kh-local','CHF',1250,'refund',0,now(),now(),'refund') returning id,reference`
  await source`insert into ledger(event,reference,intent,period,amount,currency,accepted) values(${refund.id},${refund.reference},${o.id},0,-1250,'CHF',true)`
  await source`insert into payment_cases(event,reason) values(${refund.id},'refund')`
  const original = await snapshot(source)
  const body = new TextEncoder().encode(uuid())
  await store.send(new PutObjectCommand({ Bucket: 'kh-private', Key: objects[0], Body: body }))
  const history = join(folder, 'history')
  const checksum = await archiveMedia(history, 'kh-private', objects[0], await read(objects[0]))
  assert.deepEqual(
    await verifyMedia(history, [{ bucket: 'kh-private', key: objects[0], checksum }]),
    { objects: 1, bytes: body.length },
  )
  const media = await recoverMedia(history, 'kh-private', objects[0], checksum)
  const dump = pg(['pg_dump', '-U', 'kh', '-Fc', names[0]])
  await verifyHistory(source)
  await migrate(db, { migrationsFolder: 'migrations' })
  await verifyHistory(source, true)
  await assertSchema(source)
  assert.deepEqual(await snapshot(source), original)
  pg(['pg_restore', '-U', 'kh', '--exit-on-error', '-d', names[1]], dump)
  await verifyHistory(restore, true, folder)
  assert.deepEqual(await snapshot(restore), original)
  await store.send(new PutObjectCommand({ Bucket: 'kh-private', Key: objects[1], Body: media }))
  assert.deepEqual(await read(objects[1]), body)
  await migrate(drizzle(restore), { migrationsFolder: 'migrations' })
  await verifyHistory(restore, true)
  await assertSchema(restore)
  assert.deepEqual(await snapshot(restore), original)
  for (const sql of [source, restore]) {
    const [state] =
      await sql`select exists(select from collection_holds where contract=${o.id}) held, (select sum(amount)::int from ledger where intent=${o.id} and accepted) net`
    assert.deepEqual(state, { held: true, net: 3750 })
  }
  // The legacy snapshot predates certificate_uploads. Exercise a second, current dump.
  const other = uuid()
  await source`insert into users(id,name,email,"emailVerified")values(${other},'Editor',${other + '@example.test'},true)`
  await source`update users set "emailVerified"=true where id=${user}`
  const pdf = await PDFDocument.create()
  pdf.addPage().drawText('Synthetic restore fixture ' + uuid())
  const bytes = Buffer.from(await pdf.save())
  const hash = (data: Buffer) => createHash('sha256').update(data).digest('hex')
  const [uploaded] =
    await source`insert into certificate_uploads(member,year,actor,pdf) values(${user},2024,${other},${bytes}) returning id`
  pg(
    ['pg_restore', '-U', 'kh', '--exit-on-error', '-d', names[2]],
    pg(['pg_dump', '-U', 'kh', '-Fc', names[0]]),
  )
  await verifyHistory(latest, true)
  await assertSchema(latest)
  const [saved] =
    await latest`select member,year,pdf from certificate_uploads where id=${uploaded.id}`
  assert.equal(saved.member, user)
  assert.equal(saved.year, 2024)
  assert.equal(hash(saved.pdf), hash(bytes))
  assert.equal((await annualArchive(latest, user, 2024))[0]?.upload, uploaded.id)
  assert.equal((await annualArchive(latest, other, 2024)).length, 0)
  console.log('Restored private PDF checksum and member isolation passed')
  console.log('Isolated upgrade, restore and re-upgrade passed in ms', Date.now() - started)
} finally {
  await Promise.all([source.end(), restore.end(), latest.end()])
  try {
    for (const n of names) await admin`drop database if exists ${admin(n)} with (force)`
    for (const Key of objects)
      await store.send(new DeleteObjectCommand({ Bucket: 'kh-private', Key }))
  } finally {
    await admin.end()
    store.destroy()
    await rm(folder, { recursive: true, force: true })
  }
}

import { exampleMember } from './imports/member-example'
import { readFile } from 'node:fs/promises'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { webConfig } from './config'
import { storage } from './media/storage'
import { importRegional } from './imports/regional-import'
import { importCatalogue } from './imports/catalogue-import'
import { selection } from './selection'
import { blank, profile } from '../profile'
import { article } from '../editorial/story'

// Smoke-test module resolution after the runtime image drops development packages.
if (process.argv[2] === '--check-runtime') process.exit(0)
const config = webConfig.parse(process.env)
const local =
  /^postgres:\/\/kh:localonly@127\.0\.0\.1:55432\/kh(_test_[a-f0-9]{32})?$/.test(
    config.DATABASE_URL,
  ) && config.S3_ENDPOINT === 'http://127.0.0.1:53900'
const db = new URL(config.DATABASE_URL)
if (
  !local &&
  !(
    process.env.KH_STAGE === 'staging' &&
    config.ORIGIN === 'https://katzenherz-staging.moonwitch.art' &&
    db.hostname === 'postgres' &&
    db.username === 'kh_runtime' &&
    db.pathname === '/kh' &&
    config.S3_ENDPOINT === 'http://garage:3900'
  )
)
  throw Error('Local or isolated stage only')
// Only this owner-approved staging set can be loaded as published review examples.
// Trial eligibility never comes from the archive and is confined to disposable data.
const example = process.argv[2] === '--approved-stage-20261222'
const catalogue = ['--catalogue-preview', '--catalogue-publish'].includes(process.argv[2])
const regional = ['--regional-preview', '--regional-publish'].includes(process.argv[2])
if ((example || catalogue || regional) && local && !db.pathname.startsWith('/kh_test_'))
  throw Error('Use an isolated test database')
const apply = example || process.argv[2] === '--apply'
const languages = { de: 'approved', 'de-CH': 'fallback', en: 'fallback', el: 'fallback' }
const review = {
  audience: 'public',
  languages,
  source: 'owner-approved-staging-20261222',
  eligibility: 'simulation',
}

const sql = postgres(config.DATABASE_URL, { max: 1 })
// Match the application's raw JSON parameter handling in editorial queries.
drizzle(sql)
const media = storage(config)
try {
  if (process.argv[2] === '--example-member') {
    if (local && !db.pathname.startsWith('/kh_test_')) throw Error('Use an isolated test database')
    await exampleMember(sql, media, process.argv[3])
    console.log('Member example ready')
  } else if (regional) await importRegional(sql, media, process.argv[2] === '--regional-publish')
  else if (catalogue) await importCatalogue(sql, media, process.argv[2] === '--catalogue-publish')
  else {
    for (const item of selection)
      await sql.begin(async (tx) => {
        const id = item.id
        await tx`select pg_advisory_xact_lock(hashtextextended(${id},0))`
        const [editor] =
          await tx`select "userId" as id from staff where active order by "userId" limit 1 for share`
        if (!editor) throw Error('No active editor')
        const [exists] =
          await tx`select from animals where id=${id} or lower(name)=lower(${item.name}) union all select from profile_drafts where animal=${id} or lower(content->>'name')=lower(${item.name})`
        console.log(
          exists ? 'skip existing or ambiguous' : apply ? 'prepare' : 'would prepare',
          item.id,
          item.source,
          item.date,
        )
        if (exists) return
        const file = await readFile('build/client/photos/' + item.photo + '.webp')
        if (!apply) return
        const content = profile.parse({
          ...blank,
          ...item,
          sex: 'm',
          listed: example,
          available: example,
          featured: example ? selection.indexOf(item) + 1 : 0,
          rights: example,
          caption: item.name + ' in ' + item.location,
        })
        const asset = await media.prepare(new File([file], item.photo + '.webp'))
        await tx`insert into profile_assets(id,author,animal,checksum) values(${asset.id},${editor.id},${id},${asset.checksum})`
        if (example) {
          const revision = crypto.randomUUID()
          await media.release(asset.id, revision)
          const [place] =
            await tx`insert into locations(name) values(${item.location}) on conflict(name) do update set name=excluded.name returning id`
          await tx`insert into animals(id,"locationId",name,sex,needs,listed,available) values(${id},${place.id},${item.name},${content.sex},'{}',true,true)`
          await tx`insert into animal_origin(animal,origin,source)values(${id},'archive',${item.source})`
          await tx`insert into profiles(id,"animalId",author,story,photo,alt,rights,languages,"publishedAt",current) values(${revision},${id},${editor.id},${item.story},${revision},${item.alt},true,${JSON.stringify(languages)}::jsonb,now(),true)`
          await tx`insert into profile_publications(operation,revision,asset,content,review,request)
          values(gen_random_uuid(),${revision},${asset.id},${JSON.stringify(content)}::jsonb,${JSON.stringify(review)}::jsonb,gen_random_uuid())`
          await tx`insert into audit(actor,action,target,request)values(${editor.id},'stage-example',${revision},gen_random_uuid())`
          return
        }
        await tx`insert into profile_drafts(animal,author,asset,content) values(${id},${editor.id},${asset.id},${JSON.stringify(content)}::jsonb)`
        await tx`insert into audit(actor,action,target,request) values(${editor.id},'source-draft',${id},${crypto.randomUUID()})`
      })
    const item = selection[0]
    const entry = '41c9da1f-c9dd-46a0-964b-4931dc180311'
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${entry},6))`
      const [exists] =
        await tx`select from story_revisions where entry=${entry} or content->>'source'=${item.source}`
      console.log(exists ? 'skip story' : apply ? 'prepare story' : 'would prepare story', entry)
      if (exists || !apply) return
      const content = article.parse({
        ...item,
        title: 'Doras Suche nach Hilfe für Pirate',
        byline: 'KatzenHerz',
        caption: 'Peristeri · 21. Oktober 2025',
        alt: example ? item.alt : '',
        translations: {},
      })
      const asset = await media.prepare(
        new File([await readFile('build/client/photos/dora.webp')], 'pirate.webp'),
      )
      const [story] =
        await tx`insert into story_revisions(entry,author,photo,checksum,content) select ${entry},"userId",${asset.id},${asset.checksum},${JSON.stringify(content)}::jsonb from staff where active order by "userId" limit 1 returning version,author`
      await tx`update story_origin set archived=true,original=${item.date},imported=now() where entry=${entry}`
      if (example) {
        await media.release(asset.id, story.version)
        await tx`update story_revisions set published=clock_timestamp(),approval=gen_random_uuid(),review=${JSON.stringify({ ...review, campaign: null })}::jsonb where version=${story.version}`
        await tx`insert into audit(actor,action,target,request) values(${story.author},'stage-story',${story.version},gen_random_uuid())`
      }
    })
    // Correct only the exact, unrevised test fixture. Never reschedule a real appeal.
    if (example)
      await sql`update campaigns set closes='2032-01-31 23:00:00+00' where slug='winter' and title='Warme Plätze für kalte Nächte' and purpose='Testaktion für wetterfeste Schlafplätze in Griechenland.' and closes='2032-01-01 00:00:00+00' and revision is null and open and not exists(select from payment_orders where campaign=campaigns.id)`
  }
} finally {
  await sql.end()
}

import { readFile } from 'node:fs/promises'
import postgres from 'postgres'
import { webConfig } from './config'
import { storage } from './storage'
import { selection } from './selection'
import { blank, profile } from '../profile'
import { article } from '../story'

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
const apply = process.argv[2] === '--apply'
const sql = postgres(config.DATABASE_URL, { max: 1 })
const media = storage(config)
try {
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
        listed: false,
        available: false,
        rights: false,
        caption: item.name + ' in ' + item.location,
      })
      const asset = await media.prepare(new File([file], item.photo + '.webp'))
      await tx`insert into profile_assets(id,author,animal,checksum) values(${asset.id},${editor.id},${id},${asset.checksum})`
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
      alt: '',
      translations: {},
    })
    const asset = await media.prepare(
      new File([await readFile('build/client/photos/dora.webp')], 'pirate.webp'),
    )
    await tx`insert into story_revisions(entry,author,photo,checksum,content) select ${entry},"userId",${asset.id},${asset.checksum},${JSON.stringify(content)}::jsonb from staff where active order by "userId" limit 1`
  })
} finally {
  await sql.end()
}

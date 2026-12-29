import { readFile } from 'node:fs/promises'
import type postgres from 'postgres'
import { z } from 'zod'
import type { storage } from '../media/storage'
import { blank, profile, ready } from '../../profile'

export const entry = z.object({
  id: z.uuid(),
  source: z.string().regex(/^https:\/\/www\.katzenherz\.ch\/blog\/[a-z0-9-]+$/),
  date: z.iso.date(),
  name: z.string(),
  location: z.string(),
  sex: profile.shape.sex,
  story: z.string(),
  alt: z.string(),
  cover: z.boolean(),
  photos: z.array(z.string()).min(1).max(5),
})
const languages = { de: 'approved', 'de-CH': 'fallback', en: 'fallback', el: 'fallback' }
export async function importCatalogue(
  sql: postgres.Sql,
  media: ReturnType<typeof storage>,
  publish: boolean,
) {
  const root = 'build/catalogue/'
  const rows = z
    .array(entry)
    .length(140)
    .parse(JSON.parse(await readFile(root + 'catalogue.json', 'utf8')))
  if (
    new Set(rows.map((r) => r.id)).size !== rows.length ||
    new Set(rows.map((r) => r.source)).size !== rows.length
  )
    throw Error('Duplicate archive entry')
  let added = 0,
    photos = 0
  for (const item of rows) {
    const { id, name, source, date } = item
    const path = (i: number) => root + id + '-' + i + (item.cover ? '.png' : '')
    const content = profile.parse({
      ...blank,
      ...item,
      colony: !name,
      caption: 'KatzenHerz · ' + date.split('-').reverse().join('.'),
      rights: true,
      available: true,
    })
    if (!ready(content)) throw Error('Incomplete profile ' + id)
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${id},0))`
      // The memorial fixture shares a name with the real Mara. Guard every other name,
      // including renamed profiles in revision history and unapproved drafts.
      const match = name || null
      const [existing] =
        await tx`select from animals where id=${id} or (lower(name)=lower(${match}::text) and not (id='00000000-0000-4000-8000-000000000014' and memorial and name='Mara'))
 union all select from profile_drafts where animal=${id} or lower(content->>'name')=lower(${match}::text)
 union all select from profile_publications where review->>'source'=${source} or lower(content->>'name')=lower(${match}::text)`
      if (existing) return
      const [editor] =
        await tx`select "userId" as id from staff where active order by "userId" limit 1 for share`
      if (!editor) throw Error('No active editor')
      const revision = crypto.randomUUID()
      const assets = []
      for (const i of item.photos.keys()) {
        const data = await readFile(path(i))
        if (!publish) continue
        const asset = await media.prepare(new File([data], item.photos[i]))
        await tx`insert into profile_assets(id,author,animal,checksum) values(${asset.id},${editor.id},${id},${asset.checksum})`
        await media.release(asset.id, i ? revision + '/' + i : revision)
        assets.push(asset.id)
      }
      if (publish) {
        content.gallery = assets
          .slice(1)
          .map((asset, i) => ({ asset, alt: content.alt + ' · Foto ' + (i + 2) }))
        const review = { audience: 'public', languages, source, date, eligibility: 'simulation' }
        await tx`insert into locations(name) values(${content.location}) on conflict(name) do nothing`
        const [place] = await tx`select id from locations where name=${content.location}`
        await tx`insert into animals(id,"locationId",name,sex,needs,listed,available) values(${id},${place.id},${match},${content.sex},${name ? '{}' : '{colony}'}::text[],true,true)`
        await tx`insert into animal_origin(animal,origin,source)values(${id},'archive',${source})`
        await tx`insert into profiles(id,"animalId",author,story,photo,alt,rights,languages,"publishedAt",current) values(${revision},${id},${editor.id},${content.story},${revision},${content.alt},true,${JSON.stringify(languages)}::jsonb,now(),true)`
        const request = crypto.randomUUID()
        await tx`insert into profile_publications(operation,revision,asset,content,review,request) values(gen_random_uuid(),${revision},${assets[0]},${JSON.stringify(content)}::jsonb,${JSON.stringify(review)}::jsonb,${request})`
        await tx`insert into audit(actor,action,target,request)values(${editor.id},'stage-catalogue',${revision},${request})`
      }
      added++
      photos += item.photos.length
    })
    if (added && added % 20 === 0) console.log('catalogue progress', added)
  }
  console.log(
    publish ? 'catalogue published' : 'catalogue preview',
    added,
    'photos',
    photos,
    'skipped',
    rows.length - added,
  )
}

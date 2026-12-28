import type { Sql, TransactionSql } from 'postgres'
import { error } from '@sveltejs/kit'
import { z } from 'zod'
import { gallerySlots, storySlots } from '../../kai/kaiWork'
import type { Story } from '../../editorial/story'
import {
  cleanOption,
  findOption,
  optionKey,
  type OptionField,
} from '../../editorial/profileOptions'
import { profileOptions, effectiveProfiles } from '../animals/profileOptions'
import { profile } from '../../profile'
import { createHash } from 'node:crypto'

const pick = z.uuid().nullable()
export const selection = z.object({
  campaign: pick.optional(),
  story: pick,
  story2: pick.optional(),
  story3: pick.optional(),
  gallery1: pick.optional(),
  gallery2: pick.optional(),
  gallery3: pick.optional(),
  chania: pick,
  peristeri: pick,
})
export type Selection = z.infer<typeof selection>
export type Highlight = {
  language?: string
  id: string
  version: string
  name: string
  alt: string
}
export async function publishedSelection(sql: Sql | TransactionSql) {
  const [head] = await sql<
    { id: string; selection: Selection }[]
  >`select id,selection from kai_compositions where published is not null order by published desc limit 1`
  return head
}
type Database = Sql | TransactionSql
function eligibleGallery(sql: Database, fixtures: boolean) {
  return sql`from kai_photos k join animals a on a.id=k.entity
      join profiles p on p.id=k.version join profile_publications r on r.revision=k.version
      where k.kind='profile' and k.slot=0 and a.available and p.photo is not null
      and not coalesce((r.content->>'placeholder')::boolean,false)
      and public_animal('profile',k.entity,k.version,${fixtures})`
}
export async function composition(sql: Database, chosen?: Selection, fixtures = false) {
  const head = await publishedSelection(sql)
  const choice: Selection = chosen ??
    head?.selection ?? { story: null, chania: null, peristeri: null }
  const storyIds = storySlots.flatMap((key) => choice[key] ?? [])
  const stories = storyIds.length
    ? Array.from(
        await sql<Story[]>`select * from localized_stories where version in ${sql(storyIds)}
        order by array_position(${storyIds}::uuid[],version)`,
      )
    : []
  const ids = gallerySlots.flatMap((key) => choice[key] ?? [])
  // A published card follows the cat through approved edits. A draft must still
  // match the exact cover revision the editor reviewed when releasing it.
  const legacy = choice.gallery1 === undefined
  const gallery =
    legacy || ids.length
      ? Array.from(
          await sql<Highlight[]>`
    select k.entity id,k.version,a.name,k.alt ${eligibleGallery(sql, fixtures)}
    ${
      legacy
        ? sql`and (r.content->>'featured')::int>0 order by (r.content->>'featured')::int,k.entity limit 3`
        : sql`and k.entity in (select "animalId" from profiles where id in ${sql(ids)})
        order by (select array_position(${ids}::uuid[],old.id) from profiles old
          where old."animalId"=k.entity and old.id in ${sql(ids)} limit 1)`
    }`,
        )
      : []
  const photos = await sql<
    (Highlight & { location: string })[]
  >`select entity id,version,split_part(title,' · ',1) name,alt,lower(location) location from kai_photos where kind='profile' and slot=0 and version in (${choice.chania},${choice.peristeri})`
  const region = (key: 'chania' | 'peristeri') =>
    photos.find((p) => p.location === key && p.version === choice[key]) ?? null
  const highlights = { chania: region('chania'), peristeri: region('peristeri') }
  const [campaign] = choice.campaign
    ? await sql<
        { id: string; title: string; slug: string }[]
      >`select id,title,slug from campaigns where id=${choice.campaign} and released is not null and open and closes>now()`
    : []
  const valid =
    (!choice.campaign || !!campaign) &&
    stories.length === storyIds.length &&
    (legacy ||
      (gallery.length === ids.length && gallery.every((cat, i) => cat.version === ids[i]))) &&
    (!choice.chania || !!highlights.chania) &&
    (!choice.peristeri || !!highlights.peristeri)
  return {
    base: head?.id ?? null,
    choice,
    campaign: campaign ?? null,
    stories,
    gallery,
    highlights,
    valid,
  }
}
export async function prepareHome(
  tx: TransactionSql,
  actor: string,
  fields: FormData,
  fixtures = false,
) {
  function slots(keys: readonly string[]) {
    const values = keys.map((key) => fields.get(key)).filter(Boolean)
    if (new Set(values).size !== values.length) error(422)
    return Object.fromEntries(keys.map((key, i) => [key, values[i] ?? null]))
  }
  const choice =
    selection.safeParse({
      campaign: fields.get('campaign') || null,
      chania: fields.get('chania') || null,
      peristeri: fields.get('peristeri') || null,
      ...slots(storySlots),
      ...slots(gallerySlots),
    }).data ?? error(422)
  const state = await composition(tx, choice, fixtures)
  if (!state.valid || fields.get('base') !== (state.base ?? '')) error(409)
  const [row] =
    await tx`insert into kai_compositions(actor,previous,selection)values(${actor},${state.base},${JSON.stringify(choice)}::text::jsonb) returning id`
  return row.id as string
}
export async function releaseHome(tx: TransactionSql, actor: string, id: string, fixtures = false) {
  await tx`select pg_advisory_xact_lock(hashtextextended('kai-home',9))`
  const [row] =
    await tx`select previous,selection from kai_compositions where id=${id} and actor=${actor} and published is null for update`
  if (!row) error(409)
  const state = await composition(tx, row.selection, fixtures)
  if (!state.valid || state.base !== row.previous) error(409)
  await tx`update kai_compositions set published=clock_timestamp() where id=${id}`
}
export async function affected(sql: Sql | TransactionSql, field: OptionField, prior: string) {
  const keys = new Set([optionKey(prior)])
  // Older spelling changes only modified the picker. Include their still-live aliases.
  {
    const history =
      await sql`select key,replacement from kai_options where field=${field} order by created desc,id desc`
    for (const entry of history)
      if (entry.replacement && keys.has(optionKey(entry.replacement))) keys.add(entry.key)
    for (const active of (await profileOptions(sql))[field])
      if (optionKey(active) !== optionKey(prior)) keys.delete(optionKey(active))
  }
  const rows = await sql<
    {
      id: string
      version: string
      name: string
      place: string
      value: string
      draft: boolean
      applied?: boolean
    }[]
  >`
 select animal::text id,version,coalesce(nullif(content->>'name',''),'Mitfutter-Katze') name,content->>'location' place,content->>${field}::text value,true draft from profile_drafts
 union all select a.id::text,coalesce(p.id,a.id),coalesce(a.name,'Mitfutter-Katze'),l.name,
 case when ${field}::text='location' then l.name else r.content->>'personality' end,false
 from animals a join locations l on a."locationId"=l.id left join profiles p on p."animalId"=a.id and p.current left join ${sql.unsafe(effectiveProfiles)} r on r.revision=p.id
 where ${field}::text='location' or not a.memorial
 order by name,id,version`
  return rows.filter((r) => r.value && keys.has(optionKey(r.value)))
}
export function stamp(rows: unknown) {
  // Old picker-only confirmations cannot authorize a bulk change.
  return createHash('sha256').update('bulk-options-v1:').update(JSON.stringify(rows)).digest('hex')
}
export async function maintain(tx: TransactionSql, actor: string, f: FormData) {
  await tx`select pg_advisory_xact_lock(hashtextextended('kai-options',9))`
  const field = z.enum(['location', 'personality']).safeParse(f.get('field')).data ?? error(422)
  const operation =
    z.enum(['correct', 'merge', 'retire']).safeParse(f.get('operation')).data ?? error(422)
  const options = (await profileOptions(tx))[field]
  const prior = String(f.get('prior'))
  if (!options.includes(prior))
    error(
      409,
      'Diese Option ist nicht mehr verfügbar. Öffne die Auswahlliste erneut und wähle den aktuellen Eintrag.',
    )
  await tx`lock table profile_drafts, animals in share row exclusive mode`
  const rows = await affected(tx, field, prior)
  if (stamp(rows) !== f.get('stamp'))
    error(
      409,
      'Die betroffenen Profile haben sich geändert. Klicke erneut auf „Verwendung prüfen“ und prüfe die Liste.',
    )
  const replacement =
    operation === 'retire' ? null : cleanOption(String(f.get('replacement') ?? ''))
  if (replacement !== null) {
    const max = field === 'location' ? 100 : 200
    if (!replacement || replacement.length > max || /\p{Cc}/u.test(replacement))
      error(422, 'Gib eine Bezeichnung mit 1 bis ' + max + ' Zeichen ohne Steuerzeichen ein.')
    if (replacement === prior)
      error(422, 'Die Schreibweise ist unverändert. Gib eine neue Schreibweise ein.')
    if (operation === 'merge' && !options.includes(replacement))
      error(
        409,
        'Das Ziel ist nicht mehr verfügbar. Wähle einen anderen Eintrag zum Zusammenführen.',
      )
    if (operation === 'correct') {
      const match = findOption(options, replacement)
      if (match && match !== prior)
        error(
          422,
          '„' +
            match +
            '“ gibt es bereits. Wähle „Zusammenführen“ und dann „' +
            match +
            '“ als Ziel.',
        )
      await tx`insert into profile_options(field,key,value)values(${field},${optionKey(replacement)},${replacement}) on conflict(field,key) do update set value=excluded.value`
    }
  }
  if (field === 'location' && replacement && rows.length) {
    const [place] =
      await tx`insert into locations(name) values(${replacement}) on conflict(name) do update set name=excluded.name returning id`
    const live = rows.filter((r) => !r.draft).map((r) => r.id)

    if (live.length) await tx`update animals set "locationId"=${place.id} where id in ${tx(live)}`
  }
  if (replacement) {
    // Retain a completed review but rotate both tokens to reject stale previews.
    // Never approve or publish any other edits in an unreviewed draft.
    const drafts = rows.filter((r) => r.draft).map((r) => r.id)
    if (drafts.length)
      await tx`update profile_drafts set
      content=content || jsonb_build_object(${field}::text,${replacement}::text)
        || case when ${field}::text='personality' and content ? 'translations' then
           jsonb_build_object('translations',coalesce((select jsonb_object_agg(lang,
             case when ${operation}::text='merge' then copy||'{"personality":""}'::jsonb
                  when copy->>'personality'=content->>'personality' then copy||jsonb_build_object('personality',${replacement}::text)
                  else copy end) from jsonb_each(content->'translations') t(lang,copy)),'{}'::jsonb))
           else '{}'::jsonb end,
      version=gen_random_uuid(),approval=case when approval is not null and review is not null then gen_random_uuid() end,
      updated=clock_timestamp() where animal in ${tx(drafts)}`
    for (const row of rows) row.applied = true
  }
  const [row] =
    await tx`insert into kai_options(created,actor,field,key,prior,replacement,operation,affected)values(clock_timestamp(),${actor},${field},${optionKey(prior)},${prior},${replacement},${operation},${JSON.stringify(rows)}::text::jsonb) returning id`
  return row.id as string
}

export type Photo = {
  kind: 'profile' | 'story' | 'campaign'
  entity: string
  version: string
  slot: number
  title: string
  alt: string
  checksum: string
  published: string
}
export async function reuse(
  tx: TransactionSql,
  actor: string,
  f: FormData,
  media: App.Locals['media'],
) {
  const version = z.uuid().safeParse(f.get('source')).data ?? error(422)
  const target = z.uuid().safeParse(f.get('target')).data ?? error(422)
  const slot = z.coerce.number().int().min(0).max(4).parse(f.get('slot'))
  const position = z.coerce.number().int().min(0).max(4).parse(f.get('position'))
  const alt = z.string().trim().min(1).max(300).safeParse(f.get('alt')).data ?? error(422)
  if (f.get('rights') !== 'yes') error(422)
  const [photo] = await tx<
    Photo[]
  >`select * from kai_photos where version=${version} and slot=${slot}`
  const [dest] =
    await tx`select id,kind,title from kai_work where version=${target} and published is not null and kind in ('story','campaign','profile') and eligible`
  if (!dest || !photo) error(409)
  const { id, kind } = dest
  await tx`select pg_advisory_xact_lock(hashtextextended(${id},${kind === 'profile' ? 0 : kind === 'story' ? 6 : 7}))`
  const [current] =
    await tx`select case when kind='profile' then (select ep.content from ${tx.unsafe(effectiveProfiles)} ep where ep.revision=${target})||jsonb_build_object('location',(select l.name from animals a join locations l on a."locationId"=l.id where a.id=${id})) else content end content from kai_work where version=${target} and id=${id} and published is not null and eligible`
  if (!current || !current.content || (position && kind !== 'profile')) error(409)
  const content = current.content
  const gallery = content.gallery ?? []
  if (position > gallery.length) error(422)
  const [existing] =
    await tx`select checksum from kai_photos where version=${target} and slot=${position}`
  if (existing?.checksum === photo.checksum) error(422)
  const asset = await media.copyPublic(version + (slot ? '/' + slot : ''))
  if (position) gallery[position - 1] = { asset, alt }
  else {
    content.alt = alt
    if ('caption' in content) content.caption = ''
    for (const t of Object.values(content.translations ?? {}) as Record<string, string>[]) {
      t.alt = ''
      if ('caption' in t) t.caption = ''
    }
  }
  let revision: string
  if (kind === 'profile') {
    if (!position) delete content.placeholder
    content.rights = false
    await tx`insert into profile_assets(id,author,animal,checksum)values(${asset},${actor},${id},${photo.checksum})`
    const [draft] =
      await tx`insert into profile_drafts(animal,author,base,content,asset)select ${id},${actor},revision,${JSON.stringify(profile.parse(content))}::text::jsonb,case when ${position}::int=0 then ${asset}::uuid else asset end from profile_publications where revision=${target} returning version`
    revision = draft.version
  } else {
    const data = JSON.stringify(content)
    const [draft] =
      kind === 'story'
        ? await tx`insert into story_revisions(entry,previous,author,content,photo,checksum,campaign)select entry,version,${actor},${data}::text::jsonb,${asset},${photo.checksum},campaign from published_stories where version=${target} returning version`
        : await tx`insert into campaign_revisions(campaign,previous,author,content,photo,checksum,target,closes)select campaign,version,${actor},${data}::text::jsonb,${asset},${photo.checksum},target,closes from campaign_revisions where version=${target} returning version`
    if (!draft) error(409)
    revision = draft.version
  }
  return {
    path:
      '/' + (kind === 'profile' ? 'katzen' : kind === 'story' ? 'inhalte' : 'aktionen') + '/' + id,
    revision,
    summary: photo.title + ' → ' + dest.title,
    source: version + '/' + slot,
  }
}

type Change = {
  id: string
  field: OptionField
  prior: string
  replacement: string | null
  affected: Awaited<ReturnType<typeof affected>>
  created: string
}
export async function preview(sql: Sql, actor: string, id: string, fixtures = false) {
  const [row] = await sql<
    { selection: Selection; previous: string | null; published: string | null }[]
  >`select selection,previous,published from kai_compositions where id=${id} and actor=${actor}`
  if (!row) error(404)
  const home = await composition(sql, row.selection, fixtures)
  return { ...home, published: row.published, valid: home.valid && home.base === row.previous }
}
type PickerEntry = {
  version: string
  title: string
  kind: string
  published: string | null
  excerpt: string | null
  image: boolean
}
export async function routine(
  sql: Sql,
  tool: string,
  actor: string,
  entity: string | null,
  query: URLSearchParams,
  fixtures = false,
) {
  if (tool === 'startseite') {
    const home = entity
      ? await preview(sql, actor, entity, fixtures)
      : { ...(await composition(sql, undefined, fixtures)), published: null }
    const choices = await sql<
      PickerEntry[]
    >`select version,content->>'title' title,'story' kind,published,left(concat_ws(' · ',nullif(content->>'location',''),content->>'story'),105) excerpt,image from published_stories
 union all select id,title || ' · ' || slug,'campaign',released,null,false from campaigns where released is not null and open and closes>now()
 union all select k.version,k.title,'gallery',k.published,left(k.alt,105),true ${eligibleGallery(sql, fixtures)}
 union all select version,title,lower(location),published,left(alt,105),true from kai_photos where kind='profile' and slot=0 and lower(location) in ('chania','peristeri') order by published desc,title,version`
    return { tool, home, choices: Array.from(choices) } as const
  }
  if (tool === 'auswahl') {
    const field: OptionField = query.get('field') === 'personality' ? 'personality' : 'location'
    const choices = (await profileOptions(sql))[field]
    const prior = query.get('prior') ?? ''
    const rows = choices.includes(prior) ? await affected(sql, field, prior) : []
    const log = await sql<
      Change[]
    >`select id,field,prior,replacement,affected,created from kai_options order by created desc`
    return { tool, field, prior, choices, rows, stamp: stamp(rows), log: Array.from(log) } as const
  }
  if (tool === 'medien') {
    const slot = Number(query.get('slot') ?? 0)
    if (!Number.isInteger(slot) || slot < 0 || slot > 4) error(400)
    const photos = await sql<Photo[]>`select * from kai_photos order by published desc,version,slot`
    const selected = photos.find((p) => p.version === entity && p.slot === slot)
    const targets = selected
      ? await sql<
          PickerEntry[]
        >`select title,version,kind,published,left(coalesce(content->>'story',content->>'purpose'),105) excerpt,
 exists(select from kai_photos p where p.version=w.version and p.slot=0) image from kai_work w where kind in ('story','campaign','profile') and published is not null and eligible and (kind<>'campaign' or id<>version::text) order by title,id`
      : []
    const live = await composition(sql, undefined, fixtures)
    const front = [
      ...live.stories.map((s) => s.version),
      ...live.gallery.map((c) => c.version),
      live.highlights.chania?.version,
      live.highlights.peristeri?.version,
    ]
    return {
      tool,
      photos: Array.from(photos),
      selected,
      targets: Array.from(targets),
      front,
    } as const
  }
  return null
}

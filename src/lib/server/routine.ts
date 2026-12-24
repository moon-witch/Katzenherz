import type { Sql, TransactionSql } from 'postgres'
import { error } from '@sveltejs/kit'
import { z } from 'zod'
import type { Story } from '../story'
import { cleanOption, findOption, optionKey, type OptionField } from '../profileOptions'
import { profileOptions } from './profileOptions'
import { profile } from '../profile'
import { createHash } from 'node:crypto'

const pick = z.uuid().nullable()
export const selection = z.object({
  campaign: pick.optional(),
  story: pick,
  chania: pick,
  peristeri: pick,
})
export type Selection = z.infer<typeof selection>
export type Highlight = { id: string; version: string; name: string; alt: string }
export async function composition(sql: Sql | TransactionSql, chosen?: Selection) {
  const [head] = await sql<
    { id: string; selection: Selection }[]
  >`select id,selection from kai_compositions where published is not null order by published desc limit 1`
  const choice: Selection = chosen ??
    head?.selection ?? { story: null, chania: null, peristeri: null }
  const [story] = choice.story
    ? await sql<Story[]>`select * from published_stories where version=${choice.story}`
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
    (!choice.story || !!story) &&
    (!choice.chania || !!highlights.chania) &&
    (!choice.peristeri || !!highlights.peristeri)
  return {
    base: head?.id ?? null,
    choice,
    campaign: campaign ?? null,
    story: story ?? null,
    highlights,
    valid,
  }
}
export async function prepareHome(tx: TransactionSql, actor: string, fields: FormData) {
  const choice =
    selection.safeParse(
      Object.fromEntries(
        ['campaign', 'story', 'chania', 'peristeri'].map((key) => [key, fields.get(key) || null]),
      ),
    ).data ?? error(422)
  const state = await composition(tx, choice)
  if (!state.valid || fields.get('base') !== (state.base ?? '')) error(409)
  const [row] =
    await tx`insert into kai_compositions(actor,previous,selection)values(${actor},${state.base},${JSON.stringify(choice)}::text::jsonb) returning id`
  return row.id as string
}
export async function releaseHome(tx: TransactionSql, actor: string, id: string) {
  await tx`select pg_advisory_xact_lock(hashtextextended('kai-home',9))`
  const [row] =
    await tx`select previous,selection from kai_compositions where id=${id} and actor=${actor} and published is null for update`
  if (!row) error(409)
  const state = await composition(tx, row.selection)
  if (!state.valid || state.base !== row.previous) error(409)
  await tx`update kai_compositions set published=clock_timestamp() where id=${id}`
}
export async function affected(sql: Sql | TransactionSql, field: OptionField, prior: string) {
  const keys = new Set([optionKey(prior)])
  // Older spelling changes only modified the picker. Include their still-live aliases.
  if (field === 'location') {
    const history =
      await sql`select key,replacement from kai_options where field='location' order by created desc,id desc`
    for (const entry of history)
      if (entry.replacement && keys.has(optionKey(entry.replacement))) keys.add(entry.key)
    for (const active of (await profileOptions(sql)).location)
      if (optionKey(active) !== optionKey(prior)) keys.delete(optionKey(active))
  }
  const rows = await sql<
    { id: string; version: string; name: string; place: string; value: string; draft: boolean }[]
  >`
 select animal::text id,version,coalesce(nullif(content->>'name',''),'Mitfutter-Katze') name,content->>'location' place,content->>${field}::text value,true draft from profile_drafts
 union all select a.id::text,coalesce(p.id,a.id),coalesce(a.name,'Mitfutter-Katze'),l.name,
 case when ${field}::text='location' then l.name else r.content->>'personality' end,false
 from animals a join locations l on a."locationId"=l.id left join profiles p on p."animalId"=a.id and p.current left join profile_publications r on r.revision=p.id
 where ${field}::text='location' or not a.memorial
 order by name,id,version`
  return rows.filter((r) => r.value && keys.has(optionKey(r.value)))
}
export function stamp(rows: unknown) {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex')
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
  if (field === 'location') await tx`lock table profile_drafts, animals in share row exclusive mode`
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
    const drafts = rows.filter((r) => r.draft && r.place !== replacement).map((r) => r.id)
    if (live.length) await tx`update animals set "locationId"=${place.id} where id in ${tx(live)}`
    if (drafts.length)
      await tx`update profile_drafts set content=jsonb_set(content,'{location}',to_jsonb(${replacement}::text)),version=gen_random_uuid(),approval=null,review=null,updated=clock_timestamp() where animal in ${tx(drafts)}`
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
    await tx`select id,kind,title from kai_work where version=${target} and published is not null and kind in ('story','campaign','profile') and status is distinct from 'Geschlossen' and status is distinct from 'Zurückgezogen'`
  if (!dest || !photo) error(409)
  const { id, kind } = dest
  await tx`select pg_advisory_xact_lock(hashtextextended(${id},${kind === 'profile' ? 0 : kind === 'story' ? 6 : 7}))`
  const [current] =
    await tx`select case when kind='profile' then content||jsonb_build_object('location',(select l.name from animals a join locations l on a."locationId"=l.id where a.id=${id})) else content end content from kai_work where version=${target} and id=${id} and published is not null and status is distinct from 'Geschlossen' and status is distinct from 'Zurückgezogen'`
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
export async function adjust(tx: TransactionSql, actor: string, change: string, id: string) {
  const [row] = await tx<Change[]>`select * from kai_options where id=${change}`
  if (!row?.replacement || !(await profileOptions(tx))[row.field].includes(row.replacement))
    error(409)
  const item = row.affected.find((a) => !a.draft && a.id === id)
  if (!item) error(409)
  await tx`select pg_advisory_xact_lock(hashtextextended(${id},0))`
  const [live] =
    await tx`select r.content||jsonb_build_object('location',l.name) content,r.asset from profile_publications r join profiles p on p.id=r.revision join animals a on a.id=p."animalId" join locations l on l.id=a."locationId" where p.current and p.id=${item.version} and a.id=${id} and not a.memorial for update of a`
  if (!live || live.content[row.field] !== item.value) error(409)
  const content = profile.parse({ ...live.content, [row.field]: row.replacement })
  if (row.field === 'personality')
    for (const t of Object.values(content.translations)) if (t) t.personality = ''
  const [draft] =
    await tx`insert into profile_drafts(animal,author,base,content,asset)values(${id},${actor},${item.version},${JSON.stringify(content)}::text::jsonb,${live.asset}) on conflict do nothing returning version`
  if (!draft) error(409)
  return draft.version as string
}

export async function preview(sql: Sql, actor: string, id: string) {
  const [row] = await sql<
    { selection: Selection; previous: string | null; published: string | null }[]
  >`select selection,previous,published from kai_compositions where id=${id} and actor=${actor}`
  if (!row) error(404)
  const home = await composition(sql, row.selection)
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
) {
  if (tool === 'startseite') {
    const home = entity
      ? await preview(sql, actor, entity)
      : { ...(await composition(sql)), published: null }
    const choices = await sql<
      PickerEntry[]
    >`select version,content->>'title' title,'story' kind,published,left(concat_ws(' · ',nullif(content->>'location',''),content->>'story'),105) excerpt,image from published_stories
 union all select id,title || ' · ' || slug,'campaign',released,null,false from campaigns where released is not null and open and closes>now()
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
 exists(select from kai_photos p where p.version=w.version and p.slot=0) image from kai_work w where kind in ('story','campaign','profile') and published is not null and status is distinct from 'Geschlossen' and status is distinct from 'Zurückgezogen' and (kind<>'campaign' or id<>version::text) order by title,id`
      : []
    const live = await composition(sql)
    const front = [
      live.story?.version,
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

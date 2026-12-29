import { createHash, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import postgres, { type TransactionSql } from 'postgres'
import sharp from 'sharp'
import { z } from 'zod'
import { sections, association } from '../../src/lib/association'
import { article } from '../../src/lib/editorial/story'
import { profile, blank, ready } from '../../src/lib/profile'
import { selection } from '../../src/lib/server/selection'
import { entry } from '../../src/lib/server/imports/catalogue-import'
import { pages, record } from '../../src/lib/server/imports/regional-import'
import { webConfig } from '../../src/lib/server/config'
import { storage } from '../../src/lib/server/media/storage'
import { publication } from './publication'
import { compareArchives, readPrivate } from './publication-review'
import { translationCandidates } from '../../src/lib/server/imports/publicTranslations'

const sha = (v: Uint8Array | string) => createHash('sha256').update(v).digest('hex')
const digest = (v: unknown) => sha(JSON.stringify(v))
const languages = { de: 'approved', 'de-CH': 'fallback', en: 'fallback', el: 'fallback' }
const approval = z
  .object({
    editor: z.uuid(),
    undated: z.record(z.uuid(), z.union([z.iso.date(), z.literal('unknown')])),
    pages: z.array(
      z.object({
        section: z.enum(sections),
        sha256: z.string(),
        decision: z.enum(['approved', 'hold']),
      }),
    ),
  })
  .strict()
export function decisions() {
  return {
    editor: '',
    undated: {},
    pages: sections.map((section) => ({
      section,
      sha256: digest(pages[section]),
      decision: 'hold',
    })),
  }
}
export async function originals(manifest: unknown, input: unknown) {
  const { editor, undated, pages: reviews } = approval.parse(input)
  const archive = compareArchives(manifest, await publication())
  const catalogue = readPrivate('ops/catalogue.json') as { id: string }[]
  const regional = readPrivate('ops/regional.json') as { entry: string }[]
  const approved = archive.records.filter((r) => r.approved)
  if (
    new Set(reviews.map((r) => r.section)).size !== reviews.length ||
    Object.keys(undated).some((id) => !approved.some((r) => r.id === id && !r.original))
  )
    throw Error('Invalid decisions')
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date())
  const redirects = new Map<string, string>()
  const items = approved.map((r) => {
    const date = r.original ?? undated[r.id]
    if (!date || (date !== 'unknown' && date > today)) throw Error('Review publication date')
    const row =
      r.kind === 'profile'
        ? (catalogue.find((x) => x.id === r.id) ?? selection.find((x) => x.id === r.id))
        : (regional.find((x) => x.entry === r.id) ?? selection[0])
    if (!row || digest(row) !== r.sha256) throw Error('Changed original')
    const url = new URL(r.source)
    const path = url.pathname + url.hash
    // The Pirate profile and story share an old URL. Prefer the profile.
    if (!redirects.has(path) || r.kind === 'profile')
      redirects.set(path, '/de/' + (r.kind === 'profile' ? 'katzen/' : 'aktuelles/') + r.id)
    if (r.kind === 'story') {
      const regionalStory = 'entry' in row
      const source = regionalStory
        ? record.parse(row)
        : { ...selection[0], title: 'Doras Suche nach Hilfe für Pirate', appeal: false }
      const content = article.parse({
        ...source,
        byline: 'KatzenHerz',
        caption: regionalStory ? source.location + ' · KatzenHerz' : 'Peristeri · 21. Oktober 2025',
        translations: {},
      })
      if (r.images.length && !content.alt) throw Error('Missing description')
      return { kind: 'story' as const, r, content, date, cover: false, appeal: source.appeal }
    }
    const selected = selection.find((x) => x.id === r.id)
    const item = selected ? { ...selected, sex: 'm', cover: false } : entry.parse(row)
    const content = profile.parse({
      ...blank,
      ...item,
      colony: !item.name,
      rights: true,
      available: false,
      listed: true,
      caption:
        'photo' in row
          ? item.name + ' in ' + item.location
          : 'KatzenHerz · ' + date.split('-').reverse().join('.'),
    })
    if (!ready(content) || !r.images.length) throw Error('Incomplete profile')
    return { kind: 'profile' as const, r, content, date, cover: item.cover, appeal: false }
  })
  const approvedPages = reviews
    .filter((r) => r.decision === 'approved')
    .map(({ section, sha256 }) => {
      const fields = pages[section]
      if (
        sha256 !== digest(fields) ||
        fields.length !== association.de[section].length ||
        fields.some((s, i) => !s.trim() || s.length > (i % 2 ? 2000 : 120))
      )
        throw Error('Changed page')
      return { section, content: { de: fields } }
    })
  return {
    editor,
    items,
    approvedPages,
    redirects: Object.fromEntries(redirects),
    excluded: archive.records.length - items.length,
  }
}
type Plan = Awaited<ReturnType<typeof originals>>
type Media = Pick<ReturnType<typeof storage>, 'prepare' | 'release' | 'read' | 'original'>
async function photos(
  media: Media,
  item: Plan['items'][number],
  revision: string,
  prior?: string[],
) {
  if (prior && prior.length !== item.r.images.length) throw Error('Changed gallery')
  const assets = []
  for (const [i, image] of item.r.images.entries()) {
    let bytes = await readFile(image.file)
    if (sha(bytes) !== image.sha256) throw Error('Changed image')
    if (item.cover) {
      const photo = sharp(bytes),
        meta = await photo.metadata()
      if (meta.width !== 1200 || meta.height !== 628) throw Error('Unexpected masthead')
      bytes = await photo.extract({ left: 185, top: 130, width: 350, height: 350 }).png().toBuffer()
    }
    const key = i ? revision + '/' + i : revision
    const asset = prior
      ? { id: prior[i], checksum: sha(bytes) }
      : await media.prepare(new File([new Uint8Array(bytes)], image.file))
    if (asset.checksum !== sha(bytes) || sha(await media.original(asset.id)) !== asset.checksum)
      throw Error('Original mismatch')
    if (!prior) await media.release(asset.id, key)
    for (const width of [480, 1200]) {
      const published = await media.read(key, width, false)
      if (!published.length || sha(published) !== sha(await media.read(asset.id, width, true)))
        throw Error('Variant mismatch')
    }
    assets.push(asset)
  }
  return assets
}
// The operator runs one serializable transaction per original, so a failed run can resume.
export async function importItem(
  tx: TransactionSql,
  media: Media,
  editor: string,
  item: Plan['items'][number],
) {
  const {
    kind,
    r: { id, source, sha256 },
    date,
    content,
  } = item
  await tx`select pg_advisory_xact_lock(hashtextextended(${id},${kind === 'profile' ? 0 : 6}))`
  if (!(await tx`select from staff where active and "userId"=${editor} for share`).length)
    throw Error('Unknown editor')
  const existing =
    kind === 'profile'
      ? await tx`select p.id version,pp.asset,pp.content,pp.review from profiles p join profile_publications pp on pp.revision=p.id where p."animalId"=${id} and p.current and p.rights and p."publishedAt" is not null`
      : await tx`select version,photo asset,content,review from story_revisions where entry=${id} and published is not null order by published desc limit 1`
  const [prior] = existing
  const revision = prior?.version ?? randomUUID()
  const review = {
    source,
    sha256,
    date,
    languages,
    audience: 'public',
    ...(kind === 'story'
      ? { campaign: null, archive: 'regional', appeal: item.appeal }
      : { eligibility: 'held' }),
  }
  if (prior) {
    if (
      !(
        await tx`select from publication_manifest where kind=${kind} and entity=${id} and revision=${revision} and ${JSON.stringify(prior.review)}::text::jsonb=${JSON.stringify(review)}::text::jsonb`
      ).length
    )
      throw Error('Conflicting revision')
  } else if (kind === 'profile') {
    const name = content.name || null
    if (
      (
        await tx`select from animals where id=${id} or lower(name)=lower(${name}::text)
 union all select from profile_drafts where animal=${id} or lower(content->>'name')=lower(${name}::text)
 union all select from profile_publications where review->>'source'=${source} or lower(content->>'name')=lower(${name}::text)`
      ).length
    )
      throw Error('Conflicting profile')
  } else if (
    (
      await tx`select from story_revisions where entry=${id} or content->>'source'=${source} or content->>'story'=${content.story}`
    ).length
  )
    throw Error('Conflicting story')
  const assets = await photos(
    media,
    item,
    revision,
    prior
      ? [
          prior.asset,
          ...(prior.content.gallery ?? []).map((a: { asset: string }) => a.asset),
        ].filter(Boolean)
      : undefined,
  )
  const body =
    kind === 'profile'
      ? {
          ...content,
          gallery: assets
            .slice(1)
            .map(({ id: asset }, i) => ({ asset, alt: content.alt + ' · Foto ' + (i + 2) })),
        }
      : content
  if (prior) {
    if (
      !(
        await tx`select 1 where ${JSON.stringify(body)}::text::jsonb=${JSON.stringify(prior.content)}::text::jsonb`
      ).length
    )
      throw Error('Changed copy')
    return revision
  }
  if (kind === 'profile') {
    for (const asset of assets)
      await tx`insert into profile_assets(id,author,animal,checksum) values(${asset.id},${editor},${id},${asset.checksum})`
    await tx`insert into locations(name) values(${content.location}) on conflict(name) do nothing`
    await tx`insert into animals(id,"locationId",name,sex,needs,listed,available) select ${id},id,${content.name || null},${content.sex},${content.name ? '{}' : '{colony}'}::text[],true,false from locations where name=${content.location}`
    await tx`insert into animal_origin(animal,origin,source)values(${id},'archive',${source})`
    await tx`insert into profiles(id,"animalId",author,story,photo,alt,rights,languages,"publishedAt",current) values(${revision},${id},${editor},${content.story},${revision},${content.alt},true,${JSON.stringify(languages)}::text::jsonb,${date}::date::timestamp at time zone 'Europe/Zurich',true)`
    await tx`insert into profile_publications(operation,revision,asset,content,review,request) values(gen_random_uuid(),${revision},${assets[0].id},${JSON.stringify(body)}::text::jsonb,${JSON.stringify(review)}::text::jsonb,gen_random_uuid())`
  } else {
    await tx`insert into story_revisions(version,entry,author,photo,checksum,content)values(${revision},${id},${editor},${assets[0]?.id ?? null},${assets[0]?.checksum ?? null},${JSON.stringify(content)}::text::jsonb)`
    await tx`update story_origin set archived=true,original=${date === 'unknown' ? null : date},imported=now() where entry=${id}`
    await tx`update story_revisions set published=clock_timestamp(),approval=gen_random_uuid(),review=${JSON.stringify(review)}::text::jsonb where version=${revision}`
  }
  await tx`insert into publication_manifest(kind,entity,revision,approved_by) values(${kind},${id},${revision},${editor})`
  await tx`insert into audit(actor,action,target,request)values(${editor},'import-original',${revision},gen_random_uuid())`
  return revision
}
export async function importPage(
  tx: TransactionSql,
  editor: string,
  { section, content }: Plan['approvedPages'][number],
) {
  await tx`select pg_advisory_xact_lock(hashtextextended(${section},8))`
  const [prior] =
    await tx`select version,published is not null and content=${JSON.stringify(content)}::text::jsonb and exists(select from audit where target=version::text and action='import-page') matches from page_revisions where section=${section} order by created desc limit 1`
  if (prior) {
    if (!prior.matches) throw Error('Conflicting page')
    return prior.version
  }
  const [saved] =
    await tx`insert into page_revisions(section,author,content,language,approval,published) select ${section},"userId",${JSON.stringify(content)}::text::jsonb,'de',gen_random_uuid(),clock_timestamp() from staff where active and "userId"=${editor} returning version`
  if (!saved) throw Error('Unknown editor')
  await tx`insert into audit(actor,action,target,request)values(${editor},'import-page',${saved.version},gen_random_uuid())`
  return saved.version
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [mode, manifest, options, confirmation, ...extra] = process.argv.slice(2)
    if (mode === 'template') console.log(JSON.stringify(decisions(), null, 2))
    else {
      const plan = await originals(readPrivate(manifest), readPrivate(options))
      const fingerprint = digest(plan)
      if (mode === 'preview') console.log(JSON.stringify({ fingerprint, plan }, null, 2))
      else {
        if (
          mode !== 'apply' ||
          extra.length ||
          confirmation !== fingerprint ||
          process.env.KH_STAGE !== 'production' ||
          (!plan.items.length && !plan.approvedPages.length)
        )
          throw Error()
        const settings = webConfig.parse(process.env)
        const db = postgres(settings.DATABASE_URL, {
          max: 1,
          onnotice: () => {},
          connection: { options: '-c kh.publication=production' },
        })
        try {
          const media = storage(settings)
          const revisions: string[] = []
          for (const item of plan.items)
            revisions.push(
              await db.begin('isolation level serializable', (tx) =>
                importItem(tx, media, plan.editor, item),
              ),
            )
          for (const page of plan.approvedPages)
            revisions.push(
              await db.begin('isolation level serializable', (tx) =>
                importPage(tx, plan.editor, page),
              ),
            )
          const candidates = await db.begin('read only', (tx) => translationCandidates(tx))
          const matches = candidates.filter((c) => revisions.includes(c.revision))
          if (matches.length !== revisions.length) throw Error('Missing publication')
          console.log(
            JSON.stringify({
              revisions,
              translations: matches.filter((c) => c.translations).length,
              redirects: plan.redirects,
            }),
          )
        } finally {
          await db.end()
        }
      }
    }
  } catch {
    console.error('Original import stopped. Check private approvals, conflicts, media and target.')
    process.exitCode = 1
  }
}

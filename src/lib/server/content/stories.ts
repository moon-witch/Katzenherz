import type { Sql, TransactionSql } from 'postgres'
import { error } from '@sveltejs/kit'
import { z } from 'zod'
import { article, type Story } from '../../editorial/story'
import { languageDecision, alternatives } from '../../profile'
import { requireEditor } from '../auth/editor'

export const storyId = (raw: unknown) => z.uuid().safeParse(raw).data ?? error(404)
type Draft = Story & {
  campaign: string | null
  importedPhoto: boolean
  review: { campaign: string | null } | null
  author: string
  photo: string | null
  checksum: string | null
  approval: string | null
  previous: string | null
  restoredFrom: string | null
}
export async function workingStory(sql: Sql | TransactionSql, entry: string) {
  const [draft] = await sql<
    Draft[]
  >`select r.*,photo is not null as image, (r.photo is not null and r.previous is null and exists(select from instagram_targets t where t.draft=r.entry)) as "importedPhoto" from kai_stories r where entry=${entry} and not exists(select from kai_stories n where n.previous=r.version and n.entry=r.entry)`
  return draft ?? null
}
export async function published(sql: Sql, entry?: string) {
  const [story] = await sql<
    (Story & { firstPublished: string })[]
  >`select live.*,(select min(r.published) from story_revisions r where r.entry=live.entry) as "firstPublished" from localized_stories live ${entry ? sql`where entry=${entry}` : sql``} order by published desc,entry limit 1`
  return story ?? null
}
function parse(fields: FormData, image: boolean, needsRights: boolean) {
  const translations: Record<string, Record<string, string>> = {}
  for (const lang of alternatives) {
    const text = Object.fromEntries(
      ['title', 'story', 'caption', 'alt'].map((k) => [
        k,
        String(fields.get(lang + '-' + k) ?? '').trim(),
      ]),
    )
    if (Object.values(text).some(Boolean)) translations[lang] = text
  }
  const result = article.safeParse({
    alt: '',
    caption: '',
    ...Object.fromEntries(fields),
    translations,
  })
  if (
    !result.success ||
    (needsRights && fields.get('rights') !== 'yes') ||
    (image && [result.data, ...Object.values(result.data.translations)].some((c) => !c?.alt))
  )
    error(422)
  return result.data
}
export async function changeStory(
  locals: App.Locals,
  entry: string,
  fields: FormData,
  step: 'save' | 'review' | 'publish',
) {
  const file = fields.get('photo')
  const remove = step === 'save' && fields.has('removePhoto')
  if (remove && file instanceof File && file.size) error(422)
  const upload =
    step === 'save' && file instanceof File && file.size ? await locals.media.prepare(file) : null
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    await tx`select pg_advisory_xact_lock(hashtextextended(${entry},6))`
    const current = await workingStory(tx, entry)
    if (
      fields.get('version') !== (current?.version ?? '') ||
      (current &&
        current.author !== actor &&
        (step !== 'save' ||
          !current.published ||
          !(await tx`select from published_stories where version=${current.version}`).length))
    )
      error(409)
    const selected = fields.get('campaign')
    const campaign =
      step === 'save' ? (selected ? storyId(selected) : null) : (current?.campaign ?? null)
    const [target] = campaign
      ? await tx`select title,slug from campaigns where id=${campaign} and released is not null for share`
      : []
    if (campaign && !target) error(409)
    const snapshot = target ? JSON.stringify([campaign, target.title, target.slug]) : null
    let version = current?.version
    if (step === 'save') {
      const asset = remove ? null : (upload?.id ?? current?.photo ?? null)
      if (remove) {
        for (const prefix of ['', ...alternatives.map((lang) => lang + '-')]) {
          fields.set(prefix + 'caption', '')
          fields.set(prefix + 'alt', '')
        }
      }
      const content = parse(fields, !!asset, !!upload || (!remove && !!current?.importedPhoto))
      const [saved] =
        await tx`insert into story_revisions(entry,previous,author,photo,checksum,content,campaign,created,"restoredFrom")
 values(${entry},${version ?? null},${actor},${asset},${remove ? null : (upload?.checksum ?? current?.checksum ?? null)},${JSON.stringify(content)}::jsonb,${campaign},clock_timestamp(),${current?.published ? null : (current?.restoredFrom ?? null)}) returning version`
      version = saved.version
    } else {
      if (!current) error(409)
      if (step === 'review') {
        if (current.published) error(409)
        // Imported photos must go through the ordinary rights and alt text save.
        if (current.importedPhoto || (current.photo && !current.content.alt)) error(422)
        const languages = languageDecision.safeParse(Object.fromEntries(fields))
        if (
          !languages.success ||
          (current.content.source && fields.get('source') !== 'yes') ||
          !['target', 'changes', 'media', 'public'].every((k) => fields.get(k) === 'yes')
        )
          error(422)
        for (const lang of alternatives)
          if (
            languages.data[lang] !== (current.content.translations[lang] ? 'approved' : 'fallback')
          )
            error(422)
        const review = {
          languages: languages.data,
          audience: 'public',
          campaign: snapshot,
          actor,
          version,
          previous: current.previous,
          photo: current.photo,
          source: current.content.source,
        }
        await tx`update story_revisions set approval=gen_random_uuid(),review=${JSON.stringify(review)}::jsonb where version=${current.version}`
      } else {
        if (
          current.review?.campaign !== snapshot ||
          !current.approval ||
          fields.get('approval') !== current.approval ||
          fields.get('confirm') !== 'publish'
        )
          error(409)
        if (current.published) return
        if (current.photo) await locals.media.release(current.photo, current.version)
        await tx`update story_revisions set published=clock_timestamp() where version=${current.version}`
      }
    }
    await tx`insert into audit(actor,action,target,request)values(${actor},${'story-' + step},${String(version)},${locals.requestId})`
    return version
  })
}

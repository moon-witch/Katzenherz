import { error } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { campaignCopy, type CampaignCopy } from '../../donations/fundraiser'
import { alternatives, languageDecision } from '../../profile'
import { requireEditor } from '../auth/editor'
import { donationAmount } from './quote'

type Work = {
  id: string
  slug: string
  released: string | null
  open: boolean
  revision: string | null
  title: string
  purpose: string
  target: number
  closes: string
  day: string
  version: string | null
  author: string | null
  content: CampaignCopy | null
  photo: string | null
  checksum: string | null
  approval: string | null
  published: string | null
  restoredFrom: string | null
}
export async function working(sql: Sql | TransactionSql, id: string) {
  const [row] = await sql<Work[]>`
 select c.id,c.slug,c.released,c.open and c.closes>clock_timestamp() as open,c.revision,
 c.title,c.purpose,coalesce(r.target,c.target) target,coalesce(r.closes,c.closes) closes,
 ((coalesce(r.closes,c.closes) - interval '1 microsecond') at time zone 'Europe/Zurich')::date::text as day,
 r.version,r.author,r.content,r.photo,r.checksum,r.approval,r.published,r."restoredFrom"
 from campaigns c left join kai_campaigns r on r.campaign=c.id
 and not exists(select from kai_campaigns next where next.campaign=c.id and next.previous=r.version)
 where c.id=${id}`
  return row ?? null
}
function parse(fields: FormData, image: boolean, needsRights: boolean) {
  const translations: Record<string, Record<string, string>> = {}
  for (const lang of alternatives) {
    const copy = Object.fromEntries(
      ['title', 'purpose', 'story', 'alt'].map((k) => [
        k,
        String(fields.get(lang + '-' + k) ?? '').trim(),
      ]),
    )
    if (Object.values(copy).some(Boolean)) translations[lang] = copy
  }
  const result = campaignCopy.safeParse({
    alt: '',
    ...Object.fromEntries(fields),
    featured: fields.has('featured'),
    translations,
  })
  const target = donationAmount(String(fields.get('target')))
  const day = z.iso.date().safeParse(fields.get('day')).data
  if (
    !result.success ||
    !target ||
    !day ||
    day.startsWith('0000-') ||
    (needsRights && fields.get('rights') !== 'yes') ||
    (image && [result.data, ...Object.values(result.data.translations)].some((c) => !c?.alt))
  )
    error(422)
  return { content: result.data, target, day }
}

export type Step = 'save' | 'review' | 'publish' | 'close'
export async function changeCampaign(
  locals: App.Locals,
  id: string,
  fields: FormData,
  step: Step,
  fresh: boolean,
) {
  if (fresh && step !== 'save') error(409)
  const file = fields.get('photo')
  const upload =
    step === 'save' && file instanceof File && file.size ? await locals.media.prepare(file) : null
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    await tx`select pg_advisory_xact_lock(hashtextextended(${id},7))`
    await tx`select from campaigns where id=${id} for update`
    const d = await working(tx, id)
    if (
      fresh === !!d ||
      fields.get('version') !== (d?.version ?? '') ||
      (d?.author &&
        d.author !== actor &&
        !(step === 'save' && d.published && d.version === d.revision))
    )
      error(409)
    let version = d?.version
    if (step === 'close') {
      if (
        !d?.released ||
        fields.get('confirm') !== 'close' ||
        fields.get('revision') !== (d.revision ?? '')
      )
        error(409)
      const [closed] =
        await tx`update campaigns set open=false,"closedAt"=clock_timestamp() where id=${id} and open and closes>clock_timestamp() returning id`
      if (!closed) error(409)
    } else if (step === 'save') {
      if (d?.released && !d.open) error(409)
      const photo = upload?.id ?? d?.photo ?? null
      const { content, target, day } = parse(fields, !!photo, !!upload)
      const [date] =
        await tx`select (${day}::date+1)::timestamp at time zone 'Europe/Zurich' as deadline where ${day}::date>=(clock_timestamp() at time zone 'Europe/Zurich')::date`
      if (!date) error(422)
      if (!d)
        await tx`insert into campaigns(id,slug,title,purpose,target,closes) values(${id},${id},${content.title},${content.purpose},${target},${date.deadline})`
      const [saved] =
        await tx`insert into campaign_revisions(campaign,previous,author,content,target,closes,photo,checksum,"restoredFrom")
 values(${id},${version ?? null},${actor},${JSON.stringify(content)}::jsonb,${target},${date.deadline},${photo},${upload?.checksum ?? d?.checksum ?? null},${d?.published ? null : (d?.restoredFrom ?? null)}) returning version`
      version = saved.version
    } else {
      if (!d?.version || !d.content) error(409)
      if (step === 'review') {
        if (d.published || (d.released && !d.open)) error(409)
        const languages = languageDecision.safeParse(Object.fromEntries(fields))
        if (
          !languages.success ||
          !['terms', 'changes', 'public', 'media'].every((k) => fields.get(k) === 'yes')
        )
          error(422)
        for (const lang of alternatives)
          if (languages.data[lang] !== (d.content.translations[lang] ? 'approved' : 'fallback'))
            error(422)
        const review = {
          actor,
          languages: languages.data,
          audience: 'public',
          version,
          prior: d.revision,
          photo: d.photo,
          target: d.target,
          day: d.day,
          source: d.content.source,
        }
        const [ok] =
          await tx`update campaign_revisions set approval=gen_random_uuid(),review=${JSON.stringify(review)}::jsonb where version=${d.version} and closes>clock_timestamp() returning version`
        if (!ok) error(409)
      } else {
        if (
          !d.approval ||
          fields.get('approval') !== d.approval ||
          fields.get('confirm') !== 'publish'
        )
          error(409)
        if (d.published) return d.slug
        if (d.photo) await locals.media.release(d.photo, d.version)
        const [published] =
          await tx`update campaigns c set title=r.content->>'title',purpose=r.content->>'purpose',
 target=r.target,closes=r.closes,revision=r.version,open=true from kai_campaigns r
 where c.id=${id} and r.version=${d.version} and r.closes>clock_timestamp()
 and (c.released is null or (c.open and c.closes>clock_timestamp())) returning c.id`
        if (!published) error(409)
        await tx`update campaign_revisions set published=clock_timestamp() where version=${d.version}`
      }
    }
    await tx`insert into audit(actor,action,target,request)values(${actor},${'campaign-' + step},${step === 'close' ? id : version!},${locals.requestId})`
    return d?.slug ?? id
  })
}

import { captions } from '../captions'
import { error } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { locales } from '../i18n'
import { languageDecision } from '../profile'
import type { Content, Post } from '../updates'
import { requireEditor } from './editor'
import { enqueue } from './payments'
import { member } from './giving'

type Draft = Post & {
  rejected: boolean
  recipient: string | null
  version: string
  approval: string | null
  review: { snapshot: Audience } | null
  location: string
}
type Audience = {
  animal: string
  location: string
  readers: string[]
  emails: string[]
  versions: string[]
}
export const uuid = (value: unknown) => z.uuid().safeParse(value).data ?? error(400)
export async function visible(
  locals: App.Locals,
  animal: string | null = null,
  post: string | null = null,
) {
  const user = member(locals)
  const sql = locals.db.$client
  const rows = await sql<
    Post[]
  >`select u.id,u.animal,a.name,u.content,u.photo is not null as image,u.video is not null as video,u.duration,u.recipient is not null as personal,u.published
 from supporter_updates u join animals a on u.animal=a.id where may_read_update(${user},u)
 and (${animal}::uuid is null or u.animal=${animal}) and (${post}::uuid is null or u.id=${post})
 order by u.published desc,u.id desc`
  if (animal && !rows.length) {
    const [active] = await sql`select has_access(${user},${animal},null,now()) as ok`
    if (!active.ok) error(404)
  }
  if (post && !rows.length) error(404)
  return Array.from(rows)
}
export async function readDraft(sql: Sql, author: string, id: string) {
  const [draft] = await sql<
    Draft[]
  >`select u.id,u.animal,u.content,u.photo is not null as image,u.video is not null as video,u.duration,u.published,u.recipient,u.recipient is not null as personal,
 u.rejected,u.version,u.approval,u.review,a.name,l.name as location from supporter_updates u join animals a on u.animal=a.id join locations l on a."locationId"=l.id
 where u.author=${author} and u.id=${id}`
  return draft ?? error(404)
}
async function audience(
  tx: TransactionSql,
  animal: string,
  recipient: string | null,
): Promise<Audience> {
  const [cat] =
    await tx`select a.name,l.name as location from animals a join locations l on l.id=a."locationId" where not a.memorial and a.id=${animal} for share`
  if (!cat) error(409)
  const rows =
    await tx`select distinct o.person as payer,coalesce(p.version::text,'default') as version,
 coalesce(case when ${recipient}::uuid is null then p.shared else p.personal end,true) as opted
 from supporters o left join preferences p on p.member=o.person
 where o.animal=${animal} and (${recipient}::uuid is null or o.person=${recipient}) and has_access(o.person,o.animal,null,now()) order by o.person`
  if (recipient && !rows.length) error(409)
  return {
    animal: cat.name,
    location: cat.location,
    readers: rows.map((r) => r.payer),
    emails: rows.filter((r) => r.opted).map((r) => r.payer),
    versions: rows.map((r) => r.version),
  }
}
export async function saveUpdate(
  locals: App.Locals,
  id: string,
  version: string | null,
  animal: string,
  recipient: string | null,
  content: Content,
  file: File | null,
) {
  const video = file?.type.startsWith('video/') ?? false
  const asset = file
    ? video
      ? await locals.media.uploadVideo(file)
      : await locals.media.prepare(file)
    : null
  const source = video ? asset!.id : null
  const photo = video ? null : (asset?.id ?? null)
  await locals.db.$client.begin(async (tx) => {
    const author = await requireEditor(tx, locals)
    await audience(tx, animal, recipient)
    if (!version) {
      const [created] =
        await tx`insert into supporter_updates(id,author,animal,recipient,content,photo,video,checksum)
 values(${id},${author},${animal},${recipient},${JSON.stringify(content)}::jsonb,${photo},${source},${asset?.checksum ?? null}) on conflict do nothing returning id`
      if (!created) error(409)
    } else {
      const [changed] =
        await tx`update supporter_updates set version=gen_random_uuid(),approval=null,review=null,
 recipient=${recipient},content=${JSON.stringify(content)}::jsonb,photo=case when ${!!asset} then ${photo} else photo end,
 video=case when ${!!asset} then ${source} else video end,
 playback=case when ${!!asset} then null else playback end,
 bytes=case when ${!!asset} then null else bytes end,
 duration=case when ${!!asset} then null else duration end,
 rejected=case when ${!!asset} then false else rejected end,checksum=coalesce(${asset?.checksum ?? null},checksum)
 where author=${author} and id=${id} and animal=${animal} and version=${version} and published is null returning id`
      if (!changed) error(409)
    }
    if (source) await tx`insert into jobs(operation,kind) values(${'video:' + source},'video')`
  })
}
export async function approveUpdate(
  locals: App.Locals,
  id: string,
  version: string,
  fields: FormData,
  final: boolean,
) {
  const sql = locals.db.$client
  await sql.begin('isolation level serializable', async (tx) => {
    const actor = await requireEditor(tx, locals)
    const [u] =
      await tx`select * from supporter_updates where author=${actor} and id=${id} and version=${version} for update`
    if (!u) error(409)
    if (
      final &&
      (fields.get('confirm') !== 'publish' || !u.approval || fields.get('approval') !== u.approval)
    )
      error(409)
    if (u.published) {
      if (final) return
      error(409)
    }
    const content = u.content as Content
    if (u.video && (!u.playback || !captions(content.transcript, u.duration))) error(422)
    if ((u.photo || u.video) && (!content.alt || !content.rights)) error(422)
    const snapshot = await audience(tx, u.animal, u.recipient)
    if (!final) {
      const languages = languageDecision.safeParse(Object.fromEntries(fields))
      if (
        !languages.success ||
        !['target', 'source', 'media', 'changes'].every((k) => fields.get(k) === 'yes') ||
        fields.get('audience') !== (u.recipient ?? 'shared')
      )
        error(422)
      for (const lang of locales) {
        if (lang === 'de') continue
        const translation = content.translations[lang]
        if (
          languages.data[lang] !== (translation ? 'approved' : 'fallback') ||
          (translation && (!translation.story || ((u.photo || u.video) && !translation.alt)))
        )
          error(422)
      }
      const review = {
        snapshot,
        languages: languages.data,
        version,
        source: 'manual',
        target: u.animal,
        recipient: u.recipient,
        photo: u.photo,
        playback: u.playback,
      }
      await tx`update supporter_updates set approval=gen_random_uuid(),review=${JSON.stringify(review)}::jsonb where id=${id}`
      return
    }
    const [same] =
      await tx`select from supporter_updates where id=${id} and review->'snapshot'=${JSON.stringify(snapshot)}::jsonb`
    if (!same) error(409)
    await tx`update supporter_updates set published=now() where id=${id}`
    await tx`insert into audit(actor,action,target,request) values(${actor},'update-published',${id},${locals.requestId})`
    for (const user of snapshot.emails)
      await enqueue(tx, user, 'update', id, 'update:' + id + ':' + user)
  })
}

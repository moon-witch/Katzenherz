import { captions } from '../../account/captions'
import { error } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { locales } from '../../i18n'
import { languageDecision } from '../../profile'
import type { Content, Post } from '../../account/updates'
import { requireEditor } from '../auth/editor'
import { enqueue } from './notice'
import { member } from '../auth/member'

type Draft = Post & {
  correctionOf: string | null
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
const pageSize = 5
export async function visible(
  locals: App.Locals,
  options: { animal?: string; post?: string; search?: URLSearchParams },
) {
  const { animal, post, search } = options
  const user = member(locals)
  const sql = locals.db.$client
  const older = search?.getAll('older') ?? [],
    newer = search?.getAll('newer') ?? []
  if (older.length + newer.length > 1) error(400)
  const backwards = newer.length > 0
  const cursor = older[0] ?? newer[0]
  const scope = animal ? sql`and u.animal=${animal}` : sql``
  const order = backwards ? sql`u.published asc,u.id asc` : sql`u.published desc,u.id desc`
  // Resolve the anchor inside the same permission check and preserve PostgreSQL microseconds.
  const anchor =
    cursor === undefined
      ? sql``
      : sql`and (u.published,u.id) ${backwards ? sql`>` : sql`<`} (
 select u.published,u.id from supporter_updates u where u.id=${uuid(cursor)} ${scope} and may_read_update(${user},u))`
  const rows = await sql<
    Post[]
  >`select u.id,u.animal,a.name,u.content,u.photo is not null as image,u.video is not null as video,u.duration,u.recipient is not null as personal,u.published
 from supporter_updates u join animals a on u.animal=a.id where u.published<=now() and may_read_update(${user},u)
 ${scope} ${post ? sql`and u.id=${post}` : sql``} ${anchor}
 order by ${order} limit ${pageSize + 1}`
  if (!rows.length) {
    if (post || cursor !== undefined) error(404)
    if (animal) {
      const [active] =
        await sql`select exists(select from account_animals where person=${user} and animal=${animal}) as ok`
      if (!active.ok) error(404)
    }
  }
  const extra = rows.length > pageSize
  const posts = Array.from(rows).slice(0, pageSize)
  if (backwards) posts.reverse()
  return {
    posts,
    older: backwards || extra ? posts.at(-1)!.id : null,
    newer: (backwards ? extra : cursor !== undefined) ? posts[0].id : null,
  }
}
export async function readDraft(sql: Sql | TransactionSql, author: string, id: string) {
  const [draft] = await sql<
    Draft[]
  >`select u."correctionOf",u.id,u.animal,u.content,u.photo is not null as image,u.video is not null as video,u.duration,u.published,u.recipient,u.recipient is not null as personal,
 u.rejected,u.version,u.approval,u.review,a.name,l.name as location from supporter_updates u join animals a on u.animal=a.id join locations l on a."locationId"=l.id
 where u.discarded is null and u.author=${author} and u.id=${id}`
  return draft ?? error(404)
}
import { createHash } from 'node:crypto'
function stamp(snapshot: Audience, version: string) {
  return createHash('sha256')
    .update(JSON.stringify([snapshot, version]))
    .digest('hex')
}
export async function shortReview(sql: Sql, animal: string, version: string) {
  return sql.begin(async (tx) => {
    const s = await audience(tx, animal, null)
    return { count: s.readers.length, emails: s.emails.length, stamp: stamp(s, version) }
  })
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
type Asset = { id: string; checksum: string } | null
export async function insertUpdate(
  tx: TransactionSql,
  author: string,
  id: string,
  animal: string,
  recipient: string | null,
  content: Content,
  photo: Asset,
  video: Asset,
) {
  await audience(tx, animal, recipient)
  const [created] =
    await tx`insert into supporter_updates(id,author,animal,recipient,content,photo,video,checksum,"videoChecksum")
 values(${id},${author},${animal},${recipient},${JSON.stringify(content)}::jsonb,${photo?.id ?? null},${video?.id ?? null},${photo?.checksum ?? null},${video?.checksum ?? null}) on conflict do nothing returning id`
  if (!created) error(409)

  if (video) await tx`insert into jobs(operation,kind) values(${'video:' + video.id},'video')`
}
export async function saveUpdate(
  locals: App.Locals,
  id: string,
  version: string | null,
  animal: string,
  recipient: string | null,
  content: Content,
  files: FormData,
) {
  const chosen = (key: string) =>
    files.getAll(key).filter((f): f is File => f instanceof File && f.size > 0)
  const photos = [...chosen('camera'), ...chosen('photo')]
  const videos = chosen('video')
  // Older installed clients used one combined picker.
  if (photos.length === 1 && photos[0].type.startsWith('video/')) videos.push(photos.pop()!)
  if (photos.length > 1 || videos.length > 1) error(422)
  const dropPhoto = files.has('removePhoto')
  const dropVideo = files.has('removeVideo')
  const resetVideo = !!videos.length || dropVideo
  if ((dropPhoto && photos.length) || (dropVideo && videos.length)) error(422)
  const photo = photos.length ? await locals.media.prepare(photos[0]) : null
  const video = videos.length ? await locals.media.uploadVideo(videos[0]) : null
  await locals.db.$client.begin(async (tx) => {
    const author = await requireEditor(tx, locals)
    if (!version) {
      await insertUpdate(tx, author, id, animal, recipient, content, photo, video)
    } else {
      await audience(tx, animal, recipient)
      if (!photo && !video && !content.rights) {
        const prior = await readDraft(tx, author, id)
        content.rights =
          prior.version === version &&
          prior.recipient === recipient &&
          prior.content.rights &&
          ((prior.image && !dropPhoto) || (prior.video && !dropVideo))
      }
      const [changed] =
        await tx`update supporter_updates set baseline=coalesce(baseline,content),edited=now(),version=gen_random_uuid(),approval=null,review=null,
 recipient=${recipient},content=${JSON.stringify(content)}::jsonb,photo=case when ${!!photo || dropPhoto} then ${photo?.id ?? null} else photo end,
 checksum=case when ${!!photo || dropPhoto} then ${photo?.checksum ?? null} else checksum end,
 "videoChecksum"=case when ${resetVideo} then ${video?.checksum ?? null} else "videoChecksum" end,
 video=case when ${resetVideo} then ${video?.id ?? null} else video end,
 playback=case when ${resetVideo} then null else playback end,
 bytes=case when ${resetVideo} then null else bytes end,
 duration=case when ${resetVideo} then null else duration end,
 rejected=case when ${resetVideo} then false else rejected end
 where discarded is null and ("correctionOf" is null or recipient is not distinct from ${recipient}::uuid) and author=${author} and id=${id} and animal=${animal} and version=${version} and published is null returning id`
      if (!changed) error(409)
    }
    if (version && video)
      await tx`insert into jobs(operation,kind) values(${'video:' + video.id},'video')`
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
      await tx`select * from supporter_updates where discarded is null and author=${actor} and id=${id} and version=${version} for update`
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
    if (u.video)
      for (const translation of Object.values(content.translations)) {
        if (
          translation?.transcript &&
          (!captions(translation.transcript, u.duration) ||
            translation.transcript.match(/^00:\d\d/gm)?.join() !==
              content.transcript.match(/^00:\d\d/gm)?.join())
        )
          error(422)
      }
    if (u.photo && u.video && !content.videoAlt?.de) error(422)
    if ((u.photo || u.video) && (!content.alt || !content.rights)) error(422)
    const snapshot = await audience(tx, u.animal, u.recipient)
    // Shared posts remain in the protected timeline even before the first sponsorship.
    // Review must explicitly reflect an empty audience. Final release rechecks the full snapshot below.
    if (!final && (fields.get('timelineOnly') === 'yes') !== !snapshot.readers.length) error(409)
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
          (translation && u.photo && u.video && !content.videoAlt?.[lang]) ||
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
      if (!fields.has('quick')) return
      if (
        u.recipient ||
        u.video ||
        u.correctionOf ||
        !snapshot.readers.length ||
        fields.get('quick') !== stamp(snapshot, version)
      )
        error(409)
    }
    const [same] =
      await tx`select from supporter_updates where id=${id} and review->'snapshot'=${JSON.stringify(snapshot)}::jsonb`
    if (!same) error(409)
    const decision = fields.get('notify')
    if (u.correctionOf && decision !== 'yes' && decision !== 'no') error(422)
    const notify = snapshot.emails.length > 0 && (!u.correctionOf || decision === 'yes')
    await tx`update supporter_updates set notify=${notify},published=now() where id=${id}`
    await tx`insert into audit(actor,action,target,request) values(${actor},'update-published',${id},${locals.requestId})`
    if (notify)
      for (const user of snapshot.emails)
        await enqueue(tx, user, 'update', id, 'update:' + id + ':' + user)
  })
}

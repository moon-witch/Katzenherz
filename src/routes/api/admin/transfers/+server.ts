import { error, json } from '@sveltejs/kit'
import { z } from 'zod'
import { createHash } from 'node:crypto'
import { limit, requireEditor } from '$lib/server/auth/editor'
import { sessionStamp } from '$lib/server/auth/launch'
import { insertUpdate } from '$lib/server/supporters/updates'
import type { Upload } from '$lib/server/media/multipart'
import type { Reply } from '$lib/offline/transfer'
import { updateContent } from '$lib/account/updates'
import type { RequestHandler } from './$types'

const file = z.strictObject({
  kind: z.enum(['photo', 'video']),
  size: z
    .int()
    .positive()
    .max(8 * 1024 * 1024),
  checksum: z.string().regex(/^[0-9a-f]{64}$/),
})
const schema = z.strictObject({
  step: z.enum(['resume', 'finish']),
  client: z.uuid(),
  device: z.uuid(),
  stamp: z.string(),
  animal: z.uuid(),
  story: z.string().trim().min(1).max(8000),
  baseRevision: z.null(),
  files: z
    .array(file)
    .max(2)
    .refine((items) => new Set(items.map((item) => item.kind)).size === items.length),
})
type Row = { parts: Upload[]; draft: string | null; matches: boolean }
export const POST: RequestHandler = async ({ locals, url, request }) => {
  if (request.headers.get('origin') !== url.origin) error(403)
  if (request.headers.get('content-type') !== 'application/json') error(415)
  const input = schema.safeParse(await request.json().catch(() => null)).data ?? error(400)
  const { step, client, device, stamp, animal, story, files } = input
  if (stamp !== sessionStamp(locals)) error(403)
  const sql = locals.db.$client
  const store = locals.media.multipart
  const manifest = JSON.stringify({
    animal,
    files,
    hash: createHash('sha256').update(story).digest('hex'),
  })
  const allocated: Upload[] = []
  try {
    const result = await sql.begin(async (tx): Promise<Reply> => {
      const author = await requireEditor(tx, locals)
      await tx`select pg_advisory_xact_lock(hashtextextended(${client},1))`
      const [row] = await tx<
        Row[]
      >`select parts,draft,((cleanup is null or draft is not null) and author=${author} and device=${device} and manifest=${manifest}::text::jsonb) matches from editor_transfers where client=${client} for update`
      if (row && !row.matches) error(409)
      if (row?.draft) {
        const [saved] =
          await tx`select rejected,video,playback from supporter_updates where id=${row.draft} and author=${author}`
        if (!saved) error(409)
        return {
          draft: row.draft,
          status: saved.rejected
            ? 'rejected'
            : saved.video && !saved.playback
              ? 'processing'
              : 'ready',
        }
      }
      const [target] = await tx`select from animals where id=${animal} and not memorial`
      if (!target) error(409)
      if (!row) {
        if (step !== 'resume') error(409)
        if ((await limit(tx, 'offline-upload', author, 60, 600)).blocked) error(429)
        for (let i = 0; i < files.length; i++) allocated.push(await store.start())
        await tx`insert into editor_transfers(client,author,device,manifest,parts) values(${client},${author},${device},${manifest}::text::jsonb,${JSON.stringify(allocated)}::text::jsonb)`
      }
      const uploads = row?.parts ?? allocated
      if (step === 'resume') {
        const tickets = await Promise.all(uploads.map((u, i) => store.ticket(u, files[i].size)))
        await tx`update editor_transfers set updated=now() where client=${client}`
        return { tickets }
      }
      let photo = null,
        video = null
      for (const [i, item] of files.entries()) {
        const bytes = Buffer.from(await store.finish(uploads[i], item.size, item.checksum))
        const blob = new File([bytes], item.kind)
        if (item.kind === 'photo') photo = await locals.media.prepare(blob)
        else {
          if (
            bytes.toString('ascii', 4, 8) !== 'ftyp' &&
            bytes.subarray(0, 4).toString('hex') !== '1a45dfa3'
          )
            error(422)
          video = await locals.media.uploadVideo(blob)
        }
      }
      await requireEditor(tx, locals)
      const content = updateContent.parse({ story, caption: '', alt: '', rights: false })
      const draft = crypto.randomUUID()
      await insertUpdate(tx, author, draft, animal, null, content, photo, video)
      await tx`update editor_transfers set draft=${draft},updated=now() where client=${client}`
      await tx`insert into audit(actor,action,target,request) values(${author},'offline-draft',${draft},${locals.requestId})`
      return { draft, status: video ? 'processing' : 'ready' }
    })
    return json(result)
  } catch (e) {
    await Promise.allSettled(allocated.map((u) => store.cleanup(u)))
    throw e
  }
}

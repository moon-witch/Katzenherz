import { error, fail, isHttpError, type RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
import { requireEditor } from '../auth/editor'
import { readDraft, saveUpdate, uuid } from '../supporters/updates'
import { updateContent } from '../../account/updates'

export async function addNote({ locals, request }: RequestEvent) {
  const data = await request.formData()
  const id = uuid(data.get('task')),
    version = uuid(data.get('version')),
    key = uuid(data.get('key'))
  const body = z.string().trim().min(1).max(2000).safeParse(data.get('body'))
  if (!body.success)
    return fail(400, { problem: 'Bitte eine Notiz mit bis zu 2000 Zeichen eingeben.' })
  return locals.db.$client.begin(async (sql) => {
    const author = await requireEditor(sql, locals)
    const [row] =
      await sql`select u.version,u.published from supporter_updates u join animals a on u.animal=a.id where u.discarded is null and u.id=${id} and u.author=${author} and not a.memorial for update of u`
    if (!row) error(404)
    if (row.published || row.version !== version)
      return fail(409, { problem: 'Entwurf geändert. Bitte neu laden.' })
    const [saved] =
      await sql`insert into editor_task_notes(id,task,author,body) values(${key},${id},${author},${body.data}) on conflict do nothing returning id`
    if (!saved) {
      const [match] =
        await sql`select from editor_task_notes where id=${key} and task=${id} and author=${author} and body=${body.data}`
      if (!match) return fail(409, { problem: 'Notiz geändert. Bitte neu laden.' })
    }
    return { task: id }
  })
}

export async function reviseTask({ locals, request }: RequestEvent) {
  const data = await request.formData()
  const id = uuid(data.get('task')),
    version = uuid(data.get('version'))
  const draft = await readDraft(locals.db.$client, locals.editor!, id)
  if (draft.published || draft.version !== version)
    return fail(409, { problem: 'Entwurf geändert. Bitte neu laden.' })
  const text = data.get('story')
  const media =
    ['camera', 'photo', 'video'].some((key) =>
      data.getAll(key).some((f) => f instanceof File && f.size),
    ) ||
    data.has('removePhoto') ||
    data.has('removeVideo')
  if (!text && !media) return fail(400, { problem: 'Foto oder Video auswählen.' })
  // A media change requires fresh captions, rights and language review.
  const content = updateContent.safeParse({
    ...draft.content,
    story: text ?? draft.content.story,
    ...(media
      ? {
          rights: false,
          alt: '',
          caption: '',
          ...(data.has('removeVideo') || (data.get('video') as File | null)?.size
            ? { videoAlt: {}, transcript: '' }
            : {}),
        }
      : {}),
  })
  if (!content.success) return fail(400, { problem: 'Text prüfen.' })
  try {
    await saveUpdate(locals, id, version, draft.animal, draft.recipient, content.data, data)
  } catch (e) {
    if (!isHttpError(e) || ![409, 413, 422].includes(e.status)) throw e
    return fail(e.status, {
      problem:
        e.status === 409
          ? 'Entwurf oder Ziel geändert. Bitte neu laden.'
          : 'Datei und Grösse prüfen.',
    })
  }
  return { task: id }
}

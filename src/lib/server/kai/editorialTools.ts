import { z } from 'zod'
import { profile } from '../../profile'
import { saveDraft } from '../animals/publication'
import { changeStory } from '../content/stories'
import { scopedOperation } from './operations'

const saved = z.strictObject({ id: z.uuid(), version: z.uuid() })
const profileInput = z.strictObject({
  id: z.uuid(),
  base: z.uuid().nullable(),
  version: z.uuid().nullable(),
  content: profile
    .omit({ gallery: true, placeholder: true })
    .extend({ featured: z.int().min(0).max(99) }),
})
export function kaiProfile(
  locals: App.Locals,
  input: z.input<typeof profileInput>,
  form: FormData,
) {
  const photo = form.get('photo')
  return scopedOperation(
    locals,
    {
      name: input.base || input.version ? 'prepare_profile_update' : 'create_cat_draft',
      description:
        'Save the reviewed fields as a versioned cat draft, keeping media in this request',
      input: profileInput,
      output: saved,
      execute: async ({ id, base, version, content }) => ({
        id,
        version: await saveDraft(
          locals,
          id,
          base,
          version,
          content,
          photo instanceof File && photo.size ? photo : null,
          form,
        ),
      }),
    },
    input,
  )
}
const articleInput = z.strictObject({
  entry: z.uuid(),
  version: z.union([z.uuid(), z.literal('')]),
  fields: z.record(z.string().max(80), z.string().max(10000)),
})
export function kaiArticle(locals: App.Locals, entry: string, form: FormData) {
  const fields: Record<string, string> = {}
  for (const [key, value] of form)
    if (typeof value === 'string' && !['entry', 'version', 'approval', 'confirm'].includes(key))
      fields[key] = value
  return scopedOperation(
    locals,
    {
      name: 'create_article_draft',
      description: 'Save new or revised public story text for editorial review',
      input: articleInput,
      output: saved,
      execute: async ({ entry, version, fields }) => {
        const draft = new FormData()
        for (const [key, value] of Object.entries(fields)) draft.set(key, value)
        draft.set('version', version)
        const photo = form.get('photo')
        if (photo instanceof File) draft.set('photo', photo)
        const revision = await changeStory(locals, entry, draft, 'save')
        return { id: entry, version: z.uuid().parse(revision) }
      },
    },
    { entry, version: String(form.get('version') ?? ''), fields },
  )
}

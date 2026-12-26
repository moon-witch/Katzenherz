import { z } from 'zod'
import { scopedOperation } from './operations'
import { translationRequest, translate } from './translation'
import type { Usage } from './assistant'
import { requireEditor } from '../auth/editor'
import { error } from '@sveltejs/kit'

const copy = z.record(z.string().max(80), z.string().max(10000))
const drafts = z.strictObject({ 'de-CH': copy, en: copy, el: copy })
type Request = z.infer<typeof translationRequest>
export function checkTranslation(locals: App.Locals, input: Request) {
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    if (input.task) {
      const [row] =
        await tx`select version,author,recipient,published from supporter_updates where discarded is null and id=${input.task}`
      if (
        row
          ? row.version !== input.version || row.author !== actor || row.recipient || row.published
          : input.version
      )
        error(409)
    }
    return actor
  })
}

// Credentials and transport are supplied by the rate-limited editorial route.
export function translateContent(
  locals: App.Locals,
  input: Request,
  key: string,
  model: string,
  usage: Usage,
  transport?: typeof fetch,
) {
  return scopedOperation(
    locals,
    {
      name: 'translate_content',
      description: 'Prepare de-CH, en and el drafts for editorial review',
      input: translationRequest,
      output: drafts,
      execute: async (request) => {
        await checkTranslation(locals, request)
        const result = await translate(request, key, model, usage, transport)
        await checkTranslation(locals, request)
        return result
      },
    },
    input,
  )
}

import { z } from 'zod'
import { suggestion } from './dialog'
const str = z.string().max(16000)
const name = z.string().regex(/^[a-zA-Z0-9_-]{1,90}$/)
export const progress = z.strictObject({
  current: name.optional(),
  answer: str,
  list: z.boolean(),
  gallery: z.boolean().optional(),
  hiding: z.boolean().optional(),
  advanced: z.boolean(),
  language: z.enum(['de', 'de-CH', 'en', 'el']).optional(),
  completed: z.array(name),
  offer: suggestion.optional(),
  appendStory: z.boolean().optional(),
  followup: str,
  failed: str,
})
export type Progress = z.infer<typeof progress>
export const record = z.strictObject({
  path: z
    .string()
    .max(500)
    .regex(
      /^(?:\/(?:katzen|aktionen|inhalte|seiten|entwuerfe|gedenken|posteingang|beitraege|instagram|verlauf|offline|uebernahme|werkstatt)(?:\/[a-zA-Z0-9_-]+)*)?(?:\?[a-zA-Z0-9%_=&+-]*)?$/,
    ),
  title: z.string().min(1).max(160),
  lines: z
    .array(
      z.strictObject({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(25000),
        local: z.boolean().optional(),
        tasks: z.literal(true).optional(),
        step: z.string().max(180).optional(),
        entries: z
          .array(z.object({ label: z.string().max(240), value: str }))
          .max(100)
          .optional(),
      }),
    )
    .max(500),
  values: z.record(name, str),
  files: z.record(name, z.strictObject({ id: z.uuid(), key: z.string().length(44) })),
  version: z.string().max(512),
  guide: progress.optional(),
  detail: z.boolean(),
  done: z.boolean(),
  dirty: z.boolean().optional(),
  start: z
    .strictObject({
      mode: z.enum(['clarify', 'select', 'pages', 'start', 'all']),
      text: str,
      intent: name,
      query: str,
      selected: z.array(z.uuid()),
      proposal: suggestion.optional(),
      message: str,
    })
    .optional(),
})
export type ChatRecord = z.infer<typeof record>
export type Saved = { id: string; revision: number; state: ChatRecord }
export type Summary = {
  id: string
  revision: number
  title: string
  updated: string
  done: boolean
}

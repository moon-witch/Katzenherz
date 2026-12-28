import { isDeepStrictEqual } from 'node:util'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import postgres, { type Sql } from 'postgres'
import { sections } from '../../src/lib/association'
import {
  sourceKey,
  translationCandidates,
  writeTranslations,
} from '../../src/lib/server/imports/publicTranslations'
import { publication } from './publication'
import { compareArchives, readPrivate } from './publication-review'

const approvals = z.object({
  records: z.array(
    z.object({
      kind: z.enum(['profile', 'story', 'page']),
      id: z.string(),
      revision: z.uuid(),
      translations: z.record(z.string(), z.unknown()),
      fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
      decision: z.enum(['hold', 'approved']),
    }),
  ),
})
type Archive = ReturnType<typeof compareArchives>
export async function reviewedTranslations(sql: Sql, archive: Archive, decisions?: unknown) {
  const approved =
    decisions === undefined
      ? []
      : approvals.parse(decisions).records.filter((x) => x.decision === 'approved')

  if (
    decisions !== undefined &&
    (!approved.length || new Set(approved.map((x) => x.fingerprint)).size !== approved.length)
  )
    throw Error('Missing or duplicate approvals')
  const allowed = new Map(
    archive.records.filter((r) => r.approved).map((r) => [r.kind + ':' + r.id, r]),
  )
  return sql.begin(
    decisions === undefined ? 'read only' : 'isolation level serializable',
    async (tx) => {
      const candidates = await translationCandidates(tx)
      const records = []
      const writes = []
      const missing: string[] = []
      const seen = new Set<string>()
      for (const row of candidates) {
        const { kind, id, revision, translations } = row
        const key = kind + ':' + id
        const record = allowed.get(key)
        if (kind === 'page' ? !sections.some((x) => x === id) : !record) continue
        if (seen.has(key)) throw Error('Ambiguous publication')
        seen.add(key)
        if (!translations) {
          missing.push(key)
          continue
        }
        const fingerprint = createHash('sha256')
          .update(
            JSON.stringify([
              kind,
              id,
              revision,
              sourceKey(row),
              record?.sha256,
              record?.images,
              translations,
            ]),
          )
          .digest('hex')
        records.push({ kind, id, revision, fingerprint, decision: 'hold', translations })
        const decision = approved.find((x) => x.fingerprint === fingerprint)
        if (decision) {
          if (
            decision.id !== id ||
            decision.kind !== kind ||
            decision.revision !== revision ||
            !isDeepStrictEqual(decision.translations, translations)
          )
            throw Error('Edited translation plan')
          writes.push({ kind, revision, translations })
        }
      }
      if (writes.length !== approved.length) throw Error('Unexpected or stale approval')
      if (writes.length) await writeTranslations(tx, writes)
      return {
        records,
        missing,
        unpublished: [...allowed.keys()].filter((k) => !seen.has(k)),
        applied: writes.length,
      }
    },
  )
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [mode, manifest, plan, ...rest] = process.argv.slice(2)
    if (
      rest.length ||
      !manifest ||
      !process.env.DATABASE_URL ||
      !(
        (mode === 'preview' && !plan) ||
        (mode === 'apply' && plan && process.env.KH_STAGE === 'production')
      )
    )
      throw Error()
    const review = compareArchives(readPrivate(manifest), await publication())
    const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} })
    try {
      const result = await reviewedTranslations(sql, review, plan ? readPrivate(plan) : undefined)
      console.log(JSON.stringify(plan ? { applied: result.applied } : result, null, 2))
    } finally {
      await sql.end()
    }
  } catch {
    console.error(
      'Translation review failed. Check source, approvals, target and DB access privately.',
    )
    process.exitCode = 1
  }
}

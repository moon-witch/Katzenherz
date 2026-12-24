import { effectiveProfiles } from '../animals/profileOptions'
import type { Sql } from 'postgres'
import { error } from '@sveltejs/kit'
import { association, type Section } from '../../association'
import { pending, text, type Work, type Copy } from '../../kai/kaiWork'
import { alternatives } from '../../profile'
import type { Copies } from '../../editorial/translation'

export async function queue(sql: Sql, actor: string, version: string | null = null) {
  const rows = await sql<
    (Work & { content: Copy; baseline: Copy | null; effective: Copy | null })[]
  >`
 select w.*,ep.content as effective from kai_work w left join ${sql.unsafe(effectiveProfiles)} ep on w.kind='profile' and w.published is not null and ep.revision=w.version where (w.author=${actor} or w.published is not null)
 and (${version}::uuid is null or w.version=${version}) and w.kind<>'reply'
 and w.status is distinct from 'Zurückgezogen' and w.status is distinct from 'Geschlossen'
 and (w.kind<>'update' or exists(select from supporter_updates u where u.version=w.version and u.author=${actor} and u.recipient is null and u.discarded is null and u.published is null))
 order by w.changed desc,w.version`
  return Array.from(rows).flatMap(({ content, baseline, effective, ...r }) => {
    if (effective) content = effective
    const first =
      r.kind === 'page' && !baseline
        ? Object.fromEntries(
            ['de', ...alternatives].map((l) => [
              l,
              association[l as keyof typeof association][r.id as Section],
            ]),
          )
        : null
    const gaps = alternatives.flatMap((lang) => {
      const missing = pending(r.kind, content, baseline ?? first, lang)
      return missing.length ? [{ lang, missing }] : []
    })
    return gaps.length ? [{ ...r, gaps, content }] : []
  })
}

export async function queueRequest(sql: Sql, actor: string, version: string) {
  const [row] = await queue(sql, actor, version)
  if (!row || row.kind === 'reply') error(409)
  const source: Record<string, string> = {}
  for (const gap of row.gaps)
    for (const { name } of gap.missing) {
      source[name] = String(text(row.content, row.kind, name, 'de'))
    }
  return {
    input: { scope: row.kind, version, source, ...(row.kind === 'update' ? { task: row.id } : {}) },
    patch(copies: Copies) {
      const patch: Record<string, string> = {}
      for (const { lang, missing } of row.gaps) {
        if (row.kind === 'page' && !row.content[lang])
          row.content.pending?.[lang]?.values.forEach((v, i) => {
            patch[lang + '-field' + i] = v
          })
        for (const { name } of missing) patch[lang + '-' + name] = copies[lang][name]
      }
      return patch
    },
  }
}

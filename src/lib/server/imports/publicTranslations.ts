import { createHash } from 'node:crypto'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { profile, alternatives } from '../../profile'
import { article } from '../../editorial/story'
import archive from './stagingTranslations.json'

type Source = {
  story?: string
  headline?: string
  personality?: string
  caption?: string
  alt?: string
  title?: string
  gallery?: { alt: string }[]
  de?: string[]
}
type Publication = {
  kind: 'profile' | 'story' | 'page'
  id: string
  revision: string
  content: Source
}

// A reset gives the archive new revision IDs. Match every translated field,
// including ordered image descriptions, before binding to the new revision.
export function sourceKey({ kind, id, content: c }: Omit<Publication, 'revision'>) {
  const values =
    kind === 'page'
      ? c.de
      : [
          c.title ?? '',
          c.headline ?? '',
          c.personality ?? '',
          c.story,
          c.alt ?? '',
          c.caption ?? '',
          ...(c.gallery ?? []).map((photo) => photo.alt),
        ]
  return createHash('sha256')
    .update(JSON.stringify([kind, id, values]))
    .digest('hex')
}

const copies: Record<string, unknown> = archive
export async function translationCandidates(tx: TransactionSql) {
  const rows = await tx<Publication[]>`
      select 'story' kind,entry::text id,version revision,content from published_stories
      union all select 'page',section,version,content from published_pages
      union all select 'profile',a.id::text,p.id,r.content from profiles p
        join animals a on a.id=p."animalId" join profile_publications r on r.revision=p.id
        where a.listed and p.current and p.rights and not a.memorial and p."publishedAt" is not null`
  return rows.map((row) => {
    const copy = copies[sourceKey(row)]
    if (!copy) return { ...row, translations: null }
    const translations =
      row.kind === 'page'
        ? z
            .record(
              z.enum(alternatives),
              z.array(z.string().trim().min(1)).length(row.content.de!.length),
            )
            .parse(copy)
        : row.kind === 'story'
          ? z.record(z.enum(alternatives), article.shape.translations.valueType).parse(copy)
          : z
              .record(
                z.enum(alternatives),
                profile.shape.translations.unwrap().valueType.extend({
                  gallery: z
                    .array(z.string().trim().min(1).max(300))
                    .length(row.content.gallery?.length ?? 0),
                }),
              )
              .parse(copy)
    return { ...row, translations }
  })
}
export async function writeTranslations(
  tx: TransactionSql,
  selected: { kind: string; revision: string; translations: object }[],
) {
  if (selected.length)
    await tx`insert into publication_translations(kind,revision,translations)
      select * from jsonb_to_recordset(${JSON.stringify(selected)}::jsonb) as t(kind text,revision uuid,translations jsonb)
      on conflict(kind,revision) do update set translations=excluded.translations
      where publication_translations.translations is distinct from excluded.translations`
  return selected.length
}
export async function publishStageTranslations(sql: Sql) {
  return sql.begin(async (tx) => {
    const rows = await translationCandidates(tx)
    return writeTranslations(
      tx,
      rows.flatMap(({ kind, revision, translations }) =>
        translations ? [{ kind, revision, translations }] : [],
      ),
    )
  })
}

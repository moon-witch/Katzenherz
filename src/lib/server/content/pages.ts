import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { error } from '@sveltejs/kit'
import { association, sections, type Section } from '../../association'
import { locales, type Locale } from '../../i18n'
import { requireEditor } from '../auth/editor'

type Copy = {
  de: string[]
  pending?: Partial<Record<Locale, { original: string[]; values: string[] }>>
} & Partial<Record<Locale, string[]>>
type Revision = {
  version: string
  author: string
  base: string | null
  content: Copy
  language: Locale
  published: string | null
  discarded: string | null
  approval: string | null
}
export function pageKey(key: string) {
  return z.enum(sections).safeParse(key).data ?? error(404)
}

export async function publishedPages(sql: Sql, locale: Locale, path: string) {
  const pages: Partial<Record<Section, { fields: string[]; language: Locale }>> = {}
  const keys =
    path === ''
      ? ['verein', 'arbeit']
      : path.startsWith('/arbeit/')
        ? ['arbeit']
        : sections.filter((s) => path === '/' + s)
  if (!keys.length) return pages
  const rows = await sql<{ section: Section; fields: string[]; language: Locale }[]>`
 select section,coalesce(content->${locale}::text,t.translations->${locale}::text,content->'de') fields,
 case when content ? ${locale}::text or t.translations ? ${locale}::text then ${locale}::text else 'de' end as language
 from published_pages p left join publication_translations t on t.kind='page' and t.revision=p.version where section in ${sql(keys)}`
  for (const { section, fields, language } of rows) pages[section] = { fields, language }
  return pages
}

async function current(sql: Sql | TransactionSql, section: Section) {
  const [head] = await sql<Revision[]>`select * from page_revisions p where section=${section}
 and not exists(select from page_revisions n where n.section=p.section and n.previous=p.version)`
  const [release] = await sql<
    { version: string; content: Copy }[]
  >`select version,content from published_pages where section=${section}`
  const draft = head && !head.discarded && !head.published ? head : null
  const live =
    release?.content ??
    (Object.fromEntries(locales.map((l) => [l, association[l][section]])) as Record<
      Locale,
      string[]
    >)
  return { head: head?.version ?? '', draft, live, base: release?.version ?? null }
}

export async function workspace(locals: App.Locals, section: Section) {
  const sql = locals.db.$client
  const state = await current(sql, section)
  if (state.draft && state.draft.author !== locals.editor) error(403)
  const history = await sql<
    {
      version: string
      language: Locale
      fields: string[]
      published: string | null
      author: string
    }[]
  >`
 select p.version,p.language,p.content->p.language fields,p.published,u.name author from page_revisions p
 join users u on u.id=p.author where p.section=${section} and (p.published is not null or
 (p.author=${locals.editor} and p.base is not distinct from ${state.base}::uuid and p.discarded is null
 and p.created>coalesce((select max(created) from page_revisions where section=${section} and discarded is not null),'-infinity')))
 order by p.created desc limit 20`
  return { ...state, section, history: Array.from(history) }
}

export async function changePage(
  locals: App.Locals,
  section: Section,
  form: FormData,
  step: 'propose' | 'discard' | 'review' | 'publish',
) {
  await locals.db.$client.begin(async (sql) => {
    const actor = await requireEditor(sql, locals)
    await sql`select pg_advisory_xact_lock(hashtextextended(${section},8))`
    const { head, draft, live, base } = await current(sql, section)
    if (form.get('version') !== head || (draft && (draft.author !== actor || draft.base !== base)))
      error(409)
    let target = head
    if (step === 'propose') {
      const lang = z.enum(locales).safeParse(form.get('language')).data ?? error(400)
      const fields = association.de[section].map(
        (_, i) =>
          z
            .string()
            .trim()
            .min(1)
            .max(i % 2 === 0 ? 120 : 2000)
            .safeParse(form.get('field' + i)).data ?? error(422),
      )
      const before = draft?.content ?? live

      // Preserve the last translation for editing without publishing stale copy.
      const changed = lang === 'de' && JSON.stringify(fields) !== JSON.stringify(before.de)
      const pending = { ...before.pending }
      const content: Copy = changed ? { de: fields } : { ...before, [lang]: fields }
      if (lang === 'de') {
        for (const locale of locales) {
          if (locale === 'de') continue
          const values = fields.map((_, i) => form.get(locale + '-field' + i))
          const touched = values.some(
            (v, i) => typeof v === 'string' && v.trim() !== (before[locale]?.[i] ?? ''),
          )
          if (form.get('translated') !== 'yes' && !touched) continue
          if (!values.some((v) => v)) {
            delete content[locale]
            continue
          }
          content[locale] = values.map((v, i) => {
            const old = before[locale]?.[i]
            if (v === null && old && fields[i] === before.de[i]) return old
            return (
              z
                .string()
                .trim()
                .min(1)
                .max(i % 2 === 0 ? 120 : 2000)
                .safeParse(v).data ?? error(422)
            )
          })
        }
      }
      for (const locale of locales) {
        const prior = before[locale]
        if (content[locale]) delete pending[locale]
        else if (prior && changed) pending[locale] = { original: before.de, values: prior }
      }
      if (Object.keys(pending).length) content.pending = pending
      else delete content.pending
      if (locales.every((l) => JSON.stringify(before[l]) === JSON.stringify(content[l]))) error(422)
      const [row] =
        await sql`insert into page_revisions(section,author,previous,base,content,language,created)
 values(${section},${actor},${head || null},${base},${JSON.stringify(content)}::jsonb,${lang},clock_timestamp()) returning version`
      target = row.version
    } else {
      if (!draft) error(409)
      if (step === 'discard')
        await sql`update page_revisions set discarded=clock_timestamp() where version=${head}`
      else if (step === 'review') {
        if (
          draft.approval ||
          form.get('public') !== 'yes' ||
          locales.some((l) => form.get(l) !== (draft.content[l] ? 'reviewed' : 'fallback'))
        )
          error(422)
        await sql`update page_revisions set approval=gen_random_uuid() where version=${head}`
      } else {
        if (
          !draft.approval ||
          form.get('approval') !== draft.approval ||
          form.get('confirm') !== 'yes'
        )
          error(409)
        await sql`update page_revisions set published=clock_timestamp() where version=${head}`
      }
    }
    await sql`insert into audit(actor,action,target,request)values(${actor},${'page-' + step},${target},${locals.requestId})`
  })
}

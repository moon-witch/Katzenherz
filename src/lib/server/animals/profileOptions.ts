import { error } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import {
  findOption,
  cleanOption,
  optionKey,
  type ProfileOptions,
  type OptionField,
} from '../../editorial/profileOptions'

// Bulk approvals refer to exact published revisions. Project them on read so
// historical releases, media keys and drafts of unrelated edits stay independent.
// Older picker-only changes have no applied flag and remain historical.
export const effectiveProfiles = `(
 select pub.revision,pub.asset,
 case when change.replacement is null then pub.content else
 pub.content || jsonb_build_object('personality',change.replacement,
 'translations',coalesce((select jsonb_object_agg(lang,
   case when change.merged then copy||'{"personality":""}'::jsonb
        when copy->>'personality'=pub.content->>'personality'
          then copy||jsonb_build_object('personality',change.replacement)
        else copy end)
   from jsonb_each(pub.content->'translations') t(lang,copy)), '{}'::jsonb))
 end as content
 from profile_publications pub
 left join (
   select distinct on (entry->>'version') entry->>'version' as revision, replacement,
     bool_or(operation='merge') over(partition by entry->>'version') as merged
   from kai_options cross join lateral jsonb_array_elements(affected) entry
   where field='personality' and replacement is not null and entry @> '{"applied":true,"draft":false}'
   order by entry->>'version',created desc,id desc
 ) change on change.revision=pub.revision::text
)`

export async function profileOptions(sql: Sql | TransactionSql) {
  const options: ProfileOptions = {
    location: [],
    personality: [],
  }
  const rows = await sql<{ field: OptionField; value: string }[]>`
 select 'location' as field,name as value from locations
 union select 'personality',r.content->>'personality' from ${sql.unsafe(effectiveProfiles)} r join profiles p on p.id=r.revision where p.current and r.content->>'personality'<>''
 union select field,value from profile_options order by value`
  const latest = new Map<string, string | null>()
  for (const row of await sql`select field,key,replacement from kai_options order by created,id`) {
    latest.set(row.field + ':' + row.key, null)
    if (row.replacement) latest.set(row.field + ':' + optionKey(row.replacement), row.replacement)
  }
  const seen = new Set<string>()
  function add(field: OptionField, value: string) {
    const key = field + ':' + optionKey(value)
    if (latest.has(key) && latest.get(key) !== value) return
    if (seen.has(key)) return
    seen.add(key)
    options[field].push(value)
  }
  for (const { field, value } of rows) add(field, value)
  for (const field of ['personality', 'location'] as const) {
    const defaults =
      field === 'location'
        ? ['Chania', 'Peristeri']
        : [
            'Anhänglich',
            'Aufgeschlossen',
            'Freundlich',
            'Neugierig',
            'Ruhig',
            'Schüchtern',
            'Verschmust',
            'Verspielt',
          ]
    for (const item of defaults) add(field, item)
    options[field].sort((a, b) => a.localeCompare(b, 'de'))
  }
  return options
}

export async function addOption(
  sql: TransactionSql,
  actor: string,
  field: OptionField,
  raw: string,
  requestId: string,
) {
  const value = cleanOption(raw)
  if (!value || value.length > (field === 'location' ? 100 : 200) || /\p{Cc}/u.test(value))
    error(400)
  await sql`select pg_advisory_xact_lock(hashtextextended('kai-options',9))`
  const existing = findOption((await profileOptions(sql))[field], value)
  if (existing) return existing
  const key = optionKey(value)
  if ((await sql`select from kai_options where field=${field} and key=${key}`).length) error(409)
  const [created] =
    await sql`insert into profile_options(field,key,value) values(${field},${key},${value}) on conflict(field,key) do nothing returning id`
  if (created) {
    await sql`insert into audit(actor,action,target,request) values(${actor},'profile-option-added',${created.id},${requestId})`
    return value
  }
  const [row] = await sql`select value from profile_options where field=${field} and key=${key}`
  return row.value as string
}

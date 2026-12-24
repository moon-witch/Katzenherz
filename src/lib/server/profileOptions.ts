import { error } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import {
  findOption,
  cleanOption,
  optionKey,
  type ProfileOptions,
  type OptionField,
} from '../profileOptions'

export async function profileOptions(sql: Sql | TransactionSql) {
  const options: ProfileOptions = {
    location: [],
    personality: [],
  }
  const rows = await sql<{ field: OptionField; value: string }[]>`
 select 'location' as field,name as value from locations
 union select 'personality',r.content->>'personality' from profile_publications r join profiles p on p.id=r.revision where p.current and r.content->>'personality'<>''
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

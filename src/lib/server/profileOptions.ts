import type { Sql, TransactionSql } from 'postgres'
import { optionKey, type ProfileOptions, type OptionField } from '../profileOptions'

export async function profileOptions(sql: Sql | TransactionSql) {
  const options: ProfileOptions = {
    location: [],
    personality: [],
  }
  const rows = await sql<{ field: OptionField; value: string }[]>`
 select 'location' as field,name as value from locations
 union select 'personality',r.content->>'personality' from profile_publications r join profiles p on p.id=r.revision where p.current and r.content->>'personality'<>''
 union select field,value from profile_options order by value`
  const retired = await sql`select field,key,prior,replacement from kai_options`
  const seen = new Set<string>()
  function add(field: OptionField, value: string) {
    if (
      retired.some(
        (r) => r.field === field && r.key === optionKey(value) && r.replacement !== value,
      )
    )
      return
    const key = field + ':' + optionKey(value)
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

import type { Sql, TransactionSql } from 'postgres'
import { isLocale, type Locale } from '../../i18n'
export async function preferences(sql: Sql, owner: string, locale: Locale) {
  const [saved] = await sql<
    { shared: boolean; personal: boolean; answers: boolean; locale: Locale; version: string }[]
  >`select shared,personal,answers,locale,version from preferences where member=${owner}`
  return saved ?? { shared: true, personal: true, answers: true, locale, version: 'new' }
}
export function readPreferences(fields: FormData, key: string) {
  const locale = fields.get(key)
  if (typeof locale !== 'string' || !isLocale(locale)) return null
  return {
    shared: fields.has('shared'),
    personal: fields.has('personal'),
    answers: fields.has('answers'),
    locale,
  }
}
export async function savePreferences(
  tx: TransactionSql,
  owner: string,
  settings: NonNullable<ReturnType<typeof readPreferences>>,
  version: string,
) {
  const { shared, personal, answers, locale } = settings
  const changed =
    version === 'new'
      ? await tx`insert into preferences(member,shared,personal,answers,locale) values(${owner},${shared},${personal},${answers},${locale}) on conflict do nothing`
      : await tx`update preferences set shared=${shared},personal=${personal},answers=${answers},locale=${locale},
       version=case when (shared,personal,answers,locale) is distinct from (${shared},${personal},${answers},${locale})
                    then gen_random_uuid() else version end where member=${owner} and version::text=${version}`
  if (!changed.count) return false
  if (!answers)
    await tx`update notices set state='suppressed' where purpose='answer' and recipient=${owner} and state='queued'`
  return true
}

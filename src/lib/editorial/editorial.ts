import { coatLabels, type Coat } from '../coat'
import { locales, type Locale } from '../i18n'
import { revisionFields } from './revisionFields'
export const fieldNames: Record<string, string> = {
  ...revisionFields,
  transcript: 'Untertitel',
  videoAlt: 'Videobeschreibung',
  field0: 'Titel',
  field1: 'Einleitung',
  field2: 'Zwischentitel',
  field3: 'Text',
  day: 'Enddatum',
}
export const fieldLanguage = (name: string) =>
  locales.find((l) => l !== 'de' && name.startsWith(l + '-')) ?? 'de'
export type Copy = Record<string, string>
export type Versions = Partial<Record<Locale, Copy>>
export function versions(content: unknown, page = false): Versions {
  const out: Versions = {}
  if (!content || typeof content !== 'object') return out
  const p = content as Record<string, unknown> & {
    translations?: Versions
    gallery?: { alt: string; translations?: Partial<Record<Locale, string>> }[]
    videoAlt?: Partial<Record<Locale, string>>
  }
  for (const lang of locales) {
    if (page) {
      const lines = p[lang]
      if (Array.isArray(lines))
        out[lang] = Object.fromEntries(lines.map((v, i) => ['field' + i, v]))
      continue
    }
    const source = lang === 'de' ? p : p.translations?.[lang]
    if (!source) continue
    const fields: Copy = {}
    for (const key of Object.keys(fieldNames)) {
      const value = source[key]
      if (typeof value === 'string') fields[key] = value
      if (typeof value === 'boolean' && key !== 'rights' && key !== 'placeholder')
        fields[key] = value ? 'Ja' : 'Nein'
      if (typeof value === 'number') fields[key] = String(value)
    }
    // The local estimate and Kai's selection are already shown in the coat control.
    delete fields.detectedCoat
    if (typeof source.featured === 'number') delete fields.featured
    if (fields.coat) fields.coat = coatLabels['de-CH'][fields.coat as Coat] ?? fields.coat
    if (fields.sex)
      fields.sex = fields.sex === 'w' ? 'Katze' : fields.sex === 'm' ? 'Kater' : 'Unbekannt'
    if (p.videoAlt?.[lang]) fields.videoAlt = p.videoAlt[lang]
    p.gallery?.forEach(
      (shot, i) =>
        (fields['Alternativtext · Foto ' + (i + 2)] =
          lang === 'de' ? shot.alt : (shot.translations?.[lang] ?? '')),
    )
    out[lang] = fields
  }
  return out
}
export function compare(before: Versions, after: Versions, lang: Locale) {
  const a = before[lang] ?? {},
    b = after[lang] ?? {}
  return [...new Set([...Object.keys(b), ...Object.keys(a)])]
    .filter((k) => a[k] || b[k])
    .map((k) => ({
      key: k,
      label: fieldNames[k] ?? k,
      before: a[k] ?? '',
      after: b[k] ?? '',
      changed: a[k] !== b[k],
    }))
}

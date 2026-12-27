import { fields } from '../editorial/translation'
import { alternatives } from '../profile'

export const kinds = {
  story: 'Geschichte',
  campaign: 'Aktion',
  profile: 'Profil',
  update: 'Paten-Update',
  memorial: 'Gedenkseite',
  page: 'Webseite',
  reply: 'Antwort',
}
export type Kind = keyof typeof kinds
// Keep the first story key compatible with the news lead and previous approvals.
export const storySlots = ['story', 'story2', 'story3'] as const
export const gallerySlots = ['gallery1', 'gallery2', 'gallery3'] as const
export const tools = {
  startseite: 'Startseite gestalten',
  auswahl: 'Profiloptionen pflegen',
  medien: 'Fotos wiederverwenden',
  suche: 'Artikel oder Aktion suchen',
  entwuerfe: 'Alle Entwürfe verwalten',
  ruecknahme: 'Veröffentlichung zurückziehen',
  seiten: 'Seitenversion wiederherstellen',
  sprachen: 'Übersetzungen prüfen',
  wochenplan: 'Wer wartet auf ein Paten-Update?',
  zahlungen: 'Zahlungsfälle klären',
}
export type Work = {
  kind: Kind
  id: string
  version: string
  title: string
  changed: string
  published: string | null
  approval: string | null
  status: string | null
}
export function editPath(r: Work) {
  const path = {
    profile: 'katzen',
    story: 'inhalte',
    campaign: 'aktionen',
    update: 'entwuerfe',
    memorial: 'gedenken',
    page: 'seiten',
    reply: 'posteingang',
  }[r.kind]
  return '/' + path + '/' + r.id + (r.kind === 'memorial' ? '/seite' : '')
}
export function resumePath(r: Work) {
  if (r.kind === 'page') return editPath(r) + '?lang=' + (r.status || 'de')
  return editPath(r) + '?step=' + (r.approval && r.kind !== 'reply' ? 'preview' : 'review')
}
export type Copy = Record<string, unknown> & {
  de?: string[]
  pending?: Record<string, { original: string[]; values: string[] }>
  translations?: Record<string, Record<string, string>>
  gallery?: { alt: string; translations?: Record<string, string> }[]
  videoAlt?: Record<string, string>
}
export function text(copy: Copy, kind: Kind, name: string, lang: string) {
  if (kind === 'page') return (copy[lang] as string[] | undefined)?.[Number(name.slice(5))]
  if (name.startsWith('description')) {
    const pic = copy.gallery?.[Number(name.slice(11))]
    return lang === 'de' ? pic?.alt : pic?.translations?.[lang]
  }
  if (name === 'videoAlt') return copy.videoAlt?.[lang]
  return lang === 'de' ? copy[name] : copy.translations?.[lang]?.[name]
}
export function pending(
  kind: Kind,
  content: Copy,
  baseline: Copy | null,
  lang: (typeof alternatives)[number],
) {
  if (kind === 'reply') return []
  const names = kind === 'page' ? content.de!.map((_, i) => 'field' + i) : fields[kind]
  return names.flatMap((name) => {
    const source = text(content, kind, name, 'de'),
      target = text(content, kind, name, lang)
    if (typeof source !== 'string' || !source.trim()) return []
    const prior = kind === 'page' && content.pending?.[lang]
    if (!target && prior) {
      const index = Number(name.slice(5))
      const changed = prior.original.some((v, i) => v !== content.de?.[i])
      return !changed || prior.original[index] !== source
        ? [{ name, reason: 'Original geändert' }]
        : []
    }
    if (!target) return [{ name, reason: 'Fehlt' }]
    if (
      baseline &&
      source !== text(baseline, kind, name, 'de') &&
      target === text(baseline, kind, name, lang)
    )
      return [{ name, reason: 'Original geändert' }]
    return []
  })
}

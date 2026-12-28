import type { PublicKind } from './dialog'

export type Entry = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
export function inputs(form: HTMLFormElement) {
  return [...form.elements].filter(
    (e): e is Entry =>
      (e instanceof HTMLInputElement ||
        e instanceof HTMLTextAreaElement ||
        e instanceof HTMLSelectElement) &&
      !!e.name &&
      e.type !== 'hidden' &&
      !e.disabled,
  )
}

export function scopeFor(path: string): PublicKind {
  if (path.startsWith('/katzen/')) return path === '/katzen/neu' ? 'newCat' : 'profile'
  if (path.startsWith('/seiten/')) return 'page'
  if (path.startsWith('/inhalte/')) return 'story'
  if (path.startsWith('/aktionen/')) return 'campaign'
  return 'clarify'
}

const questions = {
  name: 'Wie heisst die Katze?',
  location: 'Welchen Ort soll ich angeben?',
  personality: 'Was macht die Katze besonders?',
  campaign:
    'Gehört die Geschichte zu einer Spendenaktion? Der Bericht kann beim Ergebnis auf der Helfen-Seite verlinkt werden. Sonst wähle „Ohne Aktion“.',
  title: 'Wie soll die Überschrift lauten?',
  headline: 'Welche kurze Zeile soll vor dem Namen stehen?',
  story: 'Was möchtest du erzählen?',
  purpose: 'Wofür wird die Spende gebraucht?',
  target: 'Wie hoch ist das Spendenziel in CHF?',
  day: 'Bis zu welchem Tag läuft die Aktion?',
  byline: 'Wessen Name darf als Autor erscheinen?',
  source:
    'Möchtest du eine Quelle angeben? Bei eigenen Inhalten kannst du diesen Schritt überspringen.',
  alt: 'Was ist auf dem Bild zu sehen?',
  caption: 'Welche Bildunterschrift möchtest du?',
  rights: 'Sind die Nutzungsrechte geklärt?',
  photo: 'Möchtest du ein Foto hinzufügen?',
  recipient: 'Wer soll die Nachricht sehen?',
  message: 'Was möchtest du persönlich antworten?',
  field0: 'Welchen Titel soll die Seite haben?',
  field1: 'Wie soll die Einleitung lauten?',
  field2: 'Wie lautet die Zwischenüberschrift?',
  field3: 'Welcher Text soll darunter stehen?',
  transcript: 'Wie lauten die Untertitel? Beginne jede Zeile mit einer Zeitmarke, ab 00:00.',
  listed: 'Soll das Profil öffentlich sichtbar sein?',
  available: 'Soll die Katze neue Patenschaften annehmen?',
  sex: 'Welches Geschlecht hat die Katze?',
  birth: 'Ist das Geburtsdatum bekannt?',
}
export function question(field: Entry) {
  return (questions as Record<string, string>)[field.name] ?? 'Welche Angabe passt hier?'
}
export function label(field: Entry) {
  const prefix = field.name.match(/^(en|el|de-CH)-/)?.[1]
  const text = [...(field.labels?.[0]?.childNodes ?? [])]
    .filter((n) => n.nodeType === 3)
    .map((n) => n.textContent)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
  return (prefix ? prefix + ' · ' : '') + (text || field.name)
}
export function valueOf(field: Entry) {
  if (field instanceof HTMLSelectElement) return field.selectedOptions[0]?.textContent?.trim() ?? ''
  if (field instanceof HTMLInputElement) {
    if (field.type === 'checkbox') return field.checked ? 'Ja' : 'Nein'
    if (field.type === 'file') return field.files?.[0]?.name ?? ''
  }
  return field.value
}
export function assign(field: Entry, value: string) {
  if (field instanceof HTMLInputElement && field.type === 'checkbox')
    field.checked = value === 'yes'
  else field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
  field.dispatchEvent(new Event('change', { bubbles: true }))
}
export function galleryField(name: string) {
  return /^(photo|caption|alt|rights|removePhoto|(?:extra|description|remove)\d+)$/.test(
    name.replace(/^(de-CH|en|el)-/, ''),
  )
}
const media = ['photo', 'alt', 'rights'] as const
const cat = ['name', 'location', 'story', ...media, 'listed', 'available'] as const
export const workflows = {
  newCat: cat,
  profile: cat,
  story: ['title', 'story', 'location', 'byline', 'source', ...media],
  campaign: ['title', 'purpose', 'story', 'source', 'target', 'day', ...media],
  page: ['field0', 'field1', 'field2', 'field3'],
  clarify: ['recipient', 'message', 'story', 'photo', 'de-videoAlt', 'transcript', 'alt', 'rights'],
} as const satisfies Record<PublicKind, readonly (keyof typeof questions | 'de-videoAlt')[]>
export function steps(fields: Entry[], kind: PublicKind, hasPhoto: boolean) {
  const entries = new Map(fields.map((f) => [f.name, f]))
  const selected = (key: string) => {
    const f = entries.get(key)
    return f instanceof HTMLInputElement && !!(f.files?.length || f.checked)
  }
  const image = selected('photo') || selected('camera')
  const video = selected('video')
  return workflows[kind].flatMap((key) => {
    const f = entries.get(key)
    if (!f) return []
    if (key === 'rights' && f.dataset.needsConsent !== 'true') return []
    if (key === 'photo' && hasPhoto) return []
    if (key === 'alt' && !(image || video || hasPhoto)) return []
    if (key === 'transcript' && !video) return []
    if (key === 'de-videoAlt' && !(image && video)) return []
    if (key === 'available' && !selected('listed')) return []
    return [f]
  })
}

export function fieldHelp(name: string) {
  const key = name.replace(/^(de|en|el|de-CH)-/, '')
  const help: Record<string, string> = {
    campaign:
      'Verknüpft die Geschichte mit einer Spendenaktion. Der Bericht bleibt unter Aktuelles und kann beim Ergebnis auf der Helfen-Seite verlinkt werden. Für einen normalen Beitrag wähle „Ohne Aktion“.',
    byline: 'Dieser Name steht öffentlich beim Beitrag.',
    source: 'Optionaler Link zur Originalquelle. Bei eigenen Texten leer lassen.',
    alt: 'Beschreibe kurz das Bild für Menschen, die es nicht sehen können.',
    caption: 'Dieser Text erscheint sichtbar unter dem Foto.',
    headline: 'Kurze Einleitung vor dem Namen der Katze.',
    available: 'Erlaubt neue Patenschaften für diese Katze.',
    listed: 'Zeigt das Profil im öffentlichen Katzenverzeichnis.',
    featured: 'Bevorzugt diesen Eintrag bei der automatischen Auswahl für die Startseite.',
    target: 'Spendenziel in CHF für die Fortschrittsanzeige.',
    purpose: 'Fasse den Spendenzweck für die Aktionskarte kurz zusammen.',
    transcript: 'Untertitel mit Zeitmarken, beginnend bei 00:00.',
  }
  return help[key]
}

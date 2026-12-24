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

const questions: Record<string, string> = {
  name: 'Wie heisst die Katze?',
  location: 'Welchen Ort soll ich angeben?',
  personality: 'Was macht die Katze besonders?',
  campaign:
    'Gehört die Geschichte zu einer Spendenaktion? Als Bericht erscheint sie auch bei dieser Aktion. Sonst wähle „Ohne Aktion“.',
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
  return questions[field.name] ?? 'Welche Angabe passt hier?'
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
export function steps(fields: Entry[], kind: PublicKind, hasPhoto: boolean) {
  const selectedFile = (key: string) =>
    fields.find((f) => f.name === key && f instanceof HTMLInputElement && f.files?.length)
  const hasMedia =
    hasPhoto ||
    fields.some((f) => f.name === 'photo' && f instanceof HTMLInputElement && f.checked) ||
    selectedFile('photo') ||
    selectedFile('camera') ||
    selectedFile('video')
  const important = [
    'recipient',
    'message',
    'name',
    'location',
    'title',
    'purpose',
    'story',
    'byline',
    'source',
    'target',
    'day',
    'photo',
    'alt',
    'rights',
    'listed',
    'available',
  ]
  return fields
    .filter((f) => {
      if (f.name === 'alt') return !!hasMedia
      if (f.name === 'rights') return !f.labels?.[0]?.hidden
      if (f.name === 'transcript') return !!selectedFile('video')
      if (f.name === 'de-videoAlt')
        return !!(selectedFile('video') && (selectedFile('photo') || selectedFile('camera')))
      if (f.name === 'photo') return !hasPhoto
      if (f.name === 'location' && kind === 'story') return true
      return f.required || important.includes(f.name)
    })
    .sort((a, b) => important.indexOf(a.name) - important.indexOf(b.name))
}

export function fieldHelp(name: string) {
  const key = name.replace(/^(de|en|el|de-CH)-/, '')
  const help: Record<string, string> = {
    campaign:
      'Verknüpft die Geschichte mit einer Spendenaktion. Sie erscheint dort als Bericht. Für einen normalen Beitrag wähle „Ohne Aktion“.',
    byline: 'Dieser Name steht öffentlich beim Beitrag.',
    source: 'Optionaler Link zur Originalquelle. Bei eigenen Texten leer lassen.',
    alt: 'Beschreibe kurz das Bild für Menschen, die es nicht sehen können.',
    caption: 'Dieser Text erscheint sichtbar unter dem Foto.',
    headline: 'Kurze Einleitung vor dem Namen der Katze.',
    available: 'Erlaubt neue Patenschaften für diese Katze.',
    listed: 'Zeigt das Profil im öffentlichen Katzenverzeichnis.',
    featured: 'Bevorzugt diesen Eintrag bei der automatischen Auswahl für die Startseite.',
    target: 'Spendenziel in CHF für die Fortschrittsanzeige.',
    purpose: 'Erkläre, wofür die Spenden eingesetzt werden.',
    transcript: 'Untertitel mit Zeitmarken, beginnend bei 00:00.',
  }
  return help[key]
}

export const views = [
  ['', 'Heute', 'home'],
  ['katzen', 'Katzen', 'paw'],
  ['inhalte', 'Inhalte', 'image'],
  ['posteingang', 'Posteingang', 'chat'],
  ['beitraege', 'Beiträge', 'heart'],
  ['verlauf', 'Verlauf', 'settings'],
] as const
export const tasks = {
  newCat: ['Katze anlegen', '/katzen/neu', 'Profil', 'review'],
  profile: ['Profil bearbeiten', '/katzen', 'Katze', 'review'],
  update: ['Update schreiben', '/entwuerfe', 'Katze und Empfänger', 'review'],
  instagram: ['Instagram prüfen', '/instagram', 'Quelle und Zuordnung', 'manual'],
  page: ['Webseite ändern', '/seiten/verein', 'Seite und Sprache', 'review'],
  story: ['Geschichte schreiben', '/inhalte/neu', 'Text und Rechte', 'review'],
  campaign: ['Spendenaktion anlegen', '/aktionen/neu', 'Ziel und Frist', 'review'],
  campaigns: ['Aktion prüfen', '/aktionen', 'Aktion', 'manual'],
  reply: ['Privat antworten', '/posteingang', 'Gespräch', 'protected'],
  payment: ['Zahlung prüfen', '/beitraege', 'Vorgang', 'protected'],
  memorial: ['Lebensstatus prüfen', '/katzen', 'Katze', 'protected'],
  restore: ['Version vergleichen', '/verlauf', 'Version', 'manual'],
  capture: ['Offline erfassen', '/offline', 'Gerät', 'protected'],
  device: ['Zweites Gerät einrichten', '?device=1', 'Anfrage', 'protected'],
  drafts: ['Entwürfe öffnen', '/entwuerfe', 'Aufgabe', 'manual'],
} as const
export type Intent = keyof typeof tasks
export const intents = Object.keys(tasks) as Intent[]
// Commands never leave the browser. Writing assistance has its own explicit consent boundary.
export function classify(input: string): Intent | 'queue' | null {
  const text = input.trim().toLocaleLowerCase('de')
  const rules: [RegExp, Intent | 'queue'][] = [
    [/zahlung|beitrag|beiträge|abgleich|kündig|paypal|twint|iban|rechnung/, 'payment'],
    [/verstorben|gestorben|gedenk|lebensstatus|abschied/, 'memorial'],
    [/antwort|frage|posteingang/, 'reply'],
    [/passkey|schlüssel|gerät/, 'device'],
    [/aufgaben|noch offen|zu tun/, 'queue'],
    [/instagram|import/, 'instagram'],
    [/offline|erfassen/, 'capture'],
    [/ältere|wiederherstell|verlauf|version/, 'restore'],
    [/aktion|kampagne/, 'campaign'],
    [/über uns|webseite|seite|verein/, 'page'],
    [/geschichte|aktuelles/, 'story'],
    [/neu.*(katze|kater)|(katze|kater).*anlegen/, 'newCat'],
    [/profil|sichtbarkeit/, 'profile'],
    [/entwürfe/, 'drafts'],
    [/update|neuigkeit|nachricht/, 'update'],
  ]
  return rules.find(([pattern]) => pattern.test(text))?.[1] ?? null
}
export function identify<T extends { name: string; location: string }>(cats: T[], input: string) {
  const words = input.toLowerCase().split(/[^\p{L}\p{N}-]+/u)
  const matches = cats.filter(
    (c) => words.includes(c.name.toLowerCase()) || words.includes(c.name.toLowerCase() + 's'),
  )
  const placed = matches.filter((c) => words.includes(c.location.toLowerCase()))
  return placed.length ? placed : matches
}

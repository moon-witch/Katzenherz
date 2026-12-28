import { taskTopics, tasks, type Intent } from './workspace'

// Only standalone questions. A request to edit a profile or story about help
// must still reach the editor, including when a draft is already open.
export function asksForHelp(input: string) {
  const text = input
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, ' ')
    .trim()
    .replace(/^(?:(?:hallo|hey) )?kai /, '')
    .replace(/^(?:und |bitte )/, '')
    .replace(/ bitte$/, '')
  return [
    /^(hilfe|help|funktionen|funktionsübersicht|alle aufgabenbereiche|what can you do)$/,
    /^was kannst du(?: alles| noch)?(?: für mich (?:tun|machen)| mir anbieten)?$/,
    /^was kann ich (?:dich (?:alles )?fragen|(?:hier|mit dir) (?:alles )?(?:tun|machen))$/,
    /^(?:wobei|wie|bei was) kannst du (?:mir )?helfen$/,
    /^was ist (?:alles )?möglich$/,
    /^welche (?:funktionen|aufgaben|möglichkeiten|optionen|befehle|workflows|fähigkeiten|fragen)(?: sind (?:hier )?(?:verfügbar|möglich)| gibt es| hast du| (?:kannst du|kann ich)(?: dir)? (?:anbieten|übernehmen|nutzen|erledigen|stellen))?$/,
    /^(?:zeig(?:e)?|liste|nenn(?:e)?) (?:mir )?(?:alle |deine |die |die verfügbaren )?(?:funktionen|möglichkeiten|aufgabenbereiche|befehle|beispiele|workflows)(?: auf)?$/,
  ].some((pattern) => pattern.test(text))
}

export const examples = {
  'Katzen & Profile': [
    'Welche Katzen auf Kreta haben keine Paten?',
    'Welche Katzen sind ausgeblendet?',
    'Galerie von Luna sortieren',
  ],
  'Patenschaften & Nachrichten': [
    'Wie viele Paten hat Luna?',
    'Welche Katzen in Athen haben weniger als drei Paten?',
    'Bereite für alle bisherigen Paten von Luna eine persönliche Nachricht vor.',
  ],
  'Website & Medien': [
    'Ich möchte die Galerie der Startseite ändern.',
    'Welche öffentlichen Fotos kann ich wiederverwenden?',
  ],
  'Spenden & Zahlungen': [
    'Zeige die Spendenbescheinigungen',
    'Ich möchte eine Einladung erneut senden.',
  ],
  'Entwürfe & Freigaben': ['Welche Aufgaben sind offen?', 'Zeige mir alle Entwürfe.'],
  'Geräte & Offline': ['Wie richte ich ein zweites Gerät ein?', 'Ich möchte offline erfassen.'],
} satisfies Record<(typeof taskTopics)[number]['title'], string[]>

export const guidance = {
  newCat: 'Name und Ort prüfen, Profil und Fotos ergänzen.',
  profile: 'Text, Fotos oder Sichtbarkeit einer Katze ändern.',
  hiddenCats: 'Verborgene Profile finden und wieder anzeigen.',
  options: 'Orte und Eigenschaften für alle Profile ändern.',
  memorial: 'Todesfall erfassen und Paten begleiten.',
  eraseProfile: 'Nur für Katzen ohne Patenschaften oder Zahlungen.',
  update: 'Neuigkeiten für alle Paten oder eine Person schreiben.',
  drafts: 'Ein begonnenes Update öffnen und fertigstellen.',
  timeline: 'Ein veröffentlichtes Paten-Update zurückziehen.',
  planner: 'Für Katzen ohne Nachricht seit mindestens 30 Tagen.',
  reply: 'Offene Fragen lesen und persönlich beantworten.',
  story: 'Eine neue Geschichte für Aktuelles schreiben.',
  lookup: 'Bestehende Geschichten und Spendenaktionen bearbeiten.',
  homepage: 'Galerie, Hauptaktion und Empfehlungen auswählen.',
  page: 'Texte auf den einzelnen Seiten ändern.',
  media: 'Freigegebene Bilder in einem Entwurf verwenden.',
  instagram: 'Beiträge zuordnen oder von Hand hochladen.',
  campaign: 'Beschreiben, wofür und wie viel Geld nötig ist.',
  campaigns: 'Spendenstand ansehen oder eine Aktion beenden.',
  payment: 'Eine Zahlung anhand ihrer Referenz finden.',
  certificate: 'Person auswählen und das PDF für ein Jahr hinterlegen.',
  migration: 'Patenschaften und frühere Spenden erfassen, dann einladen.',
  invitations: 'Status prüfen, erneut senden oder zurückziehen.',
  exceptions: 'Unstimmigkeiten mit dem Zahlungsanbieter klären.',
  backlog: 'Angefangene Beiträge öffnen, prüfen oder verwerfen.',
  translationQueue: 'Fehlende Übersetzungen ergänzen und prüfen.',
  restore: 'Änderungen ansehen und frühere Fassungen vergleichen.',
  recover: 'Einen früheren Seitentext als Entwurf übernehmen.',
  withdrawal: 'Einen veröffentlichten Beitrag aus dem Verkehr ziehen.',
  capture: 'Updates ohne Empfang vorbereiten und später übertragen.',
  device: 'Die Anmeldung auf einem weiteren Gerät bestätigen.',
} satisfies Record<Intent, string>

const keywords: Partial<Record<Intent, string>> = {
  profile: 'Fellfarbe Galerie Fotos Bilder Steckbrief Katze bearbeiten',
  homepage: 'Galerie Titelbilder Geschichten Hauptaktion',
  update: 'Paten Nachricht Neuigkeiten schreiben',
  reply: 'Posteingang Fragen beantworten',
  story: 'Geschichte Aktuelles Artikel',
  memorial: 'Abschied Gedenken verstorben',
  certificate: 'Spendenbescheinigungen PDF Spendenquittung Mitglied Account zuordnen hochladen',
  payment: 'Beiträge Überweisung',
  migration: 'Spender übernehmen Migration',
  invitations: 'erneut senden zurückziehen',
  media: 'Fotos Bilder Mediathek',
}
export function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss')
}
export function matchesWords(query: string, ...parts: (string | null | undefined)[]) {
  const value = normalize(parts.join(' '))
  return normalize(query.trim())
    .split(/\s+/)
    .every((word) => value.includes(word))
}
export function findCapabilities(query: string) {
  const terms = normalize(query.trim()).split(/\s+/)
  return taskTopics
    .map((topic) => {
      const matches = (value: string) =>
        terms.every((t) => normalize(topic.title + ' ' + value).includes(t))
      return {
        ...topic,
        items: topic.items.filter((id) =>
          matches([tasks[id].label, guidance[id], keywords[id]].join(' ')),
        ),
        questions: examples[topic.title].filter(matches),
      }
    })
    .filter((topic) => topic.items.length || topic.questions.length)
}

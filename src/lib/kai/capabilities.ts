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
function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss')
}
export function findCapabilities(query: string) {
  const terms = normalize(query.trim()).split(/\s+/)
  return taskTopics
    .map((topic) => {
      const matches = (value: string) =>
        terms.every((t) => normalize(topic.title + ' ' + value).includes(t))
      return {
        ...topic,
        items: topic.items.filter((id) => matches(tasks[id].label + ' ' + (keywords[id] ?? ''))),
        questions: examples[topic.title].filter(matches),
      }
    })
    .filter((topic) => topic.items.length || topic.questions.length)
}

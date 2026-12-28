// Kai combines KatzenHerz and AI. The name uses 介 to evoke help, support and mediation.
export const assistantName = 'Kai'
export const assistantLabel = assistantName + ' (介)'

export const views = [
  ['', 'Heute', 'home'],
  ['katzen', 'Katzen', 'paw'],
  ['inhalte', 'Inhalte', 'image'],
  ['posteingang', 'Posteingang', 'chat'],
  ['beitraege', 'Beiträge', 'heart'],
  ['verlauf', 'Verlauf', 'settings'],
] as const
// The registry describes the editor UI. Only the target route can authorise a command.
type Task = {
  label: string
  path: string
  requires: string
  gate: 'review' | 'manual' | 'protected'
  context: 'editor' | 'animal' | 'device'
  model: 'none' | 'shared-only' | 'profile' | 'page' | 'story' | 'campaign'
  commands: readonly string[]
  resume: 'draft' | 'source' | 'record' | 'thread' | 'device' | 'session'
  outcome: string
}
function tool(path: string, label: string, ...commands: string[]) {
  return {
    label,
    path: '/werkstatt/' + path,
    requires: 'Redaktion',
    gate: 'protected',
    context: 'editor',
    model: 'none',
    commands,
    resume: 'record',
    outcome: path,
  } as const
}
export function lookupTitle(input: string) {
  const quoted = input.match(/[„“"«]([^“”"»]+)[“”"»]/)?.[1]
  const title =
    quoted ??
    input
      .replace(/(^|\s)änder(?:n|e)?(?=\s|$)/gi, ' ')
      .replace(
        /\b(ich|möchte|bitte|will|eine?|einen|den|mit|namens|dem|titel|die|der|das|suche?|finde?|änder[ne]?|bearbeite[n]?|aktualisiere[n]?|langtext|story|geschichte|artikel|spendenaktion|aktion|kampagne)\b/gi,
        ' ',
      )
      .replace(/\s+/g, ' ')
      .trim()
  return title.length <= 80 && !/[@/]/.test(title) ? title : ''
}
export const tasks = {
  homepage: tool('startseite', 'Startseite gestalten', 'compose', 'releaseHome'),
  hiddenCats: {
    ...tool('katzen', 'Ausgeblendete Katzen anzeigen', 'filter'),
    path: '/katzen?hidden=1',
  },
  options: tool('auswahl', 'Profiloptionen pflegen', 'addOption', 'maintain'),
  media: tool('medien', 'Fotos wiederverwenden', 'reuse'),
  lookup: tool('suche', 'Artikel oder Aktion suchen', 'filter'),
  withdrawal: tool('ruecknahme', 'Veröffentlichung zurückziehen', 'withdraw'),
  backlog: tool('entwuerfe', 'Alle Entwürfe verwalten', 'archive'),
  recover: tool('seiten', 'Seitenversion wiederherstellen', 'recover'),
  translationQueue: tool('sprachen', 'Übersetzungen prüfen', 'filter'),
  planner: tool('wochenplan', 'Wer wartet auf ein Paten-Update?', 'filter'),
  migration: {
    ...tool('uebernahme', 'Bestehende Spender einladen', 'prepare', 'change'),
    path: '/uebernahme',
  },
  invitations: {
    ...tool('invitations', 'Einladungen verwalten', 'prepare', 'change'),
    path: '/uebernahme?verwaltung=1',
  },
  exceptions: tool('zahlungen', 'Zahlungsfälle klären', 'handoff', 'settle'),
  eraseProfile: {
    label: 'Profil endgültig löschen',
    path: '/katzen',
    requires: 'Katze ohne Zahlungsverlauf',
    gate: 'protected',
    context: 'animal',
    model: 'none',
    commands: ['erase'],
    resume: 'record',
    outcome: 'erased',
  },
  newCat: {
    label: 'Katze anlegen',
    path: '/katzen/neu',
    requires: 'Profil',
    gate: 'review',
    context: 'editor',
    model: 'profile',
    commands: ['save', 'review', 'publish'],
    resume: 'draft',
    outcome: 'profile',
  },
  profile: {
    label: 'Profil bearbeiten',
    path: '/katzen',
    requires: 'Katze',
    gate: 'review',
    context: 'animal',
    model: 'profile',
    commands: ['save', 'review', 'publish'],
    resume: 'draft',
    outcome: 'profile',
  },
  update: {
    label: 'Update für Paten',
    path: '/entwuerfe',
    requires: 'Katze und Empfänger',
    gate: 'review',
    context: 'animal',
    model: 'shared-only',
    commands: ['save', 'note', 'revise', 'review', 'publish'],
    resume: 'draft',
    outcome: 'update',
  },
  instagram: {
    label: 'Instagram prüfen',
    path: '/instagram',
    requires: 'Quelle und Zuordnung',
    gate: 'manual',
    context: 'editor',
    model: 'none',
    commands: ['sync', 'capture', 'review'],
    resume: 'source',
    outcome: 'import',
  },
  page: {
    label: 'Webseite ändern',
    path: '/seiten/verein',
    requires: 'Seite und Sprache',
    gate: 'review',
    context: 'editor',
    model: 'page',
    commands: ['propose', 'discard', 'review', 'publish'],
    resume: 'draft',
    outcome: 'page',
  },
  story: {
    label: 'Blogeintrag schreiben',
    path: '/inhalte/neu',
    requires: 'Text und Rechte',
    gate: 'review',
    context: 'editor',
    model: 'story',
    commands: ['save', 'review', 'publish'],
    resume: 'draft',
    outcome: 'story',
  },
  campaign: {
    label: 'Spendenaktion anlegen',
    path: '/aktionen/neu',
    requires: 'Ziel und Frist',
    gate: 'review',
    context: 'editor',
    model: 'campaign',
    commands: ['save', 'review', 'publish'],
    resume: 'draft',
    outcome: 'campaign',
  },
  campaigns: {
    label: 'Aktion prüfen',
    path: '/aktionen',
    requires: 'Aktion',
    gate: 'manual',
    context: 'editor',
    model: 'none',
    commands: ['close'],
    resume: 'record',
    outcome: 'campaign',
  },
  reply: {
    label: 'Privat antworten',
    path: '/posteingang',
    requires: 'Gespräch',
    gate: 'protected',
    context: 'editor',
    model: 'none',
    commands: ['review', 'send', 'close'],
    resume: 'thread',
    outcome: 'reply',
  },
  certificate: {
    ...tool(
      'bescheinigung',
      'Spendenbescheinigung hochladen',
      'selectAccount',
      'uploadCertificate',
      'removeCertificate',
    ),
    path: '/beitraege/bescheinigung',
  },
  payment: {
    label: 'Zahlung prüfen',
    path: '/beitraege',
    requires: 'Vorgang',
    gate: 'protected',
    context: 'editor',
    model: 'none',
    commands: ['default'],
    resume: 'record',
    outcome: 'provider',
  },
  memorial: {
    label: 'Lebensstatus prüfen',
    path: '/katzen',
    requires: 'Katze',
    gate: 'protected',
    context: 'animal',
    model: 'none',
    commands: ['record', 'retry', 'complete', 'save', 'review', 'publish'],
    resume: 'record',
    outcome: 'memorial',
  },
  restore: {
    label: 'Version vergleichen',
    path: '/verlauf',
    requires: 'Version',
    gate: 'manual',
    context: 'editor',
    model: 'none',
    commands: ['restore'],
    resume: 'record',
    outcome: 'draft',
  },
  capture: {
    label: 'Offline erfassen',
    path: '/offline',
    requires: 'Gerät',
    gate: 'protected',
    context: 'device',
    model: 'none',
    commands: ['transfer'],
    resume: 'device',
    outcome: 'draft',
  },
  device: {
    label: 'Zweites Gerät einrichten',
    path: '?device=1',
    requires: 'Anfrage',
    gate: 'protected',
    context: 'device',
    model: 'none',
    commands: ['approve'],
    resume: 'session',
    outcome: 'grant',
  },
  timeline: {
    ...tool('ruecknahme', 'Update aus Timeline entfernen', 'withdraw'),
    path: '/entwuerfe',
    context: 'animal',
  },
  drafts: {
    label: 'Paten-Entwürfe fortsetzen',
    path: '/entwuerfe',
    requires: 'Aufgabe',
    gate: 'manual',
    context: 'editor',
    model: 'none',
    commands: ['note', 'revise'],
    resume: 'draft',
    outcome: 'draft',
  },
} as const satisfies Record<string, Task>
export type Intent = keyof typeof tasks
export const intents = Object.keys(tasks) as Intent[]
export const taskTopics = [
  {
    title: 'Katzen & Profile',
    icon: 'paw',
    items: ['newCat', 'profile', 'hiddenCats', 'options', 'memorial', 'eraseProfile'],
  },
  {
    title: 'Patenschaften & Nachrichten',
    icon: 'chat',
    items: ['update', 'drafts', 'timeline', 'planner', 'reply'],
  },
  {
    title: 'Website & Medien',
    icon: 'image',
    items: ['story', 'lookup', 'homepage', 'page', 'media', 'instagram'],
  },
  {
    title: 'Spenden & Zahlungen',
    icon: 'heart',
    items: [
      'campaign',
      'campaigns',
      'payment',
      'certificate',
      'migration',
      'invitations',
      'exceptions',
    ],
  },
  {
    title: 'Entwürfe & Freigaben',
    icon: 'check',
    items: ['backlog', 'translationQueue', 'restore', 'recover', 'withdrawal'],
  },
  { title: 'Geräte & Offline', icon: 'settings', items: ['capture', 'device'] },
] as const satisfies readonly { title: string; icon: string; items: readonly Intent[] }[]
// Editing a cat and writing to its sponsors have separate audiences.
export function editsCat(input: string) {
  return (
    !/\b(?:paten|patinnen|patin|pate|nachricht|neuigkeit)\b/i.test(input) &&
    (/\bupdaten\b/i.test(input) ||
      (/\b(?:katze|kater)\b/i.test(input) && /\b(?:bearbeiten|aktualisieren)\b/i.test(input)))
  )
}

// Manual commands stay local. Only explicitly selected public writing requests use the model.
export function galleryRequest(input: string) {
  if (
    !/aktion|geschichte|kampagne|artikel|blog|startseite|homepage|paten|gedenk|löschen|entfernen/i.test(
      input,
    ) &&
    /titelbild|hauptfoto|profilbild|cover|galerie|fotos|bilder/i.test(input) &&
    /wechsel|änder|anpass|sortier|reihenfolge|verschieb|ersetze|tausch|festleg|neu ordnen|als titelbild/i.test(
      input,
    )
  )
    return true
  const text = input.toLowerCase()
  if (
    /paten|patin|neuigkeit|zahlung|rechnung|kampagne|spende|private|posteingang|nachricht|privat|update\b|geschichte|artikel|aktion|instagram|mediathek|startseite|homepage|gedenk|video|antwort|profilbild|titelbild|hauptfoto|ersetzen|löschen|entfernen/.test(
      text,
    )
  )
    return false
  return (
    (/(?:foto|bild)(?:galerie|er|s)?\b/.test(text) &&
      /weiter|zusätzlich|mehr|hochlad|lade.*hoch|hinzu|ergänz|anhäng|galerie|upload/.test(text)) ||
    (/\bgalerie\b/.test(text) && /hochlad|hinzu|foto|bild|seine|ihre|katze|kater/.test(text))
  )
}
// A reply such as “den ganzen Beitrag” is not a request for payment records.
const campaignTopic = /\b(?:spenden)?aktion(?:en)?\b|\bkampagne(?:n)?\b/i
const removeAction =
  /(?:lösch|loesch|entfern|verwerf|verwirf|zurückzieh|zurücknehm|beend|abschlie[ßs]|schlie[ßs]|deaktivier|stopp|ausblend)/i
const moneyTopic =
  /zahlung|abgleich|paypal|twint|iban|rechnung|geldbetrag|spendenbeitrag|mitgliedsbeitrag|buchung|erstattung|transaktion/i
// Check unsupported operations before a keyword such as "Startseite" opens another task.
export function unsupportedRequest(input: string) {
  return /newsletter.*(?:send|verschick|versand)|(?:send|verschick).*newsletter|(?:veröffentlichung|publikation).*(?:planen|terminieren)|(?:zeitgesteuert|automatisch um \d+).*veröffentlichen|(?:adminrechte|redakteursrechte).*(?:vergeben|erteilen|entziehen)/i.test(
    input,
  )
}
export const hideProfile = 'Profil ausblenden'
export function profileRemoval(input: string, previous = '') {
  const subject = /\b(?:(?:katzen)?profil(?:s|e)?|katze|kater)\b/i
  const part =
    /foto|bild|galerie|geschichte|text|absatz|wort|information|angabe|detail|entwurf|eintrag|aktion|kampagne|update|beitrag|konto|passkey|standort|persönlichkeit|name|überschrift|titel|beschreibung|video|startseite|homepage|profiloption/i
  if (
    part.test(input) ||
    /\b(?:nicht|kein\w*)\s+(?:mehr\s+)?(?:lösch|entfern|ausblend)/i.test(input)
  )
    return
  const whole = /\b(?:ganz\w*|komplett\w*|gesamt\w*|vollständig\w*|alles)\b/i.test(input)
  const hide = /ausblend|blende?.*aus\b|verberg|nicht mehr (?:öffentlich|sichtbar|anzeigen)/i.test(
    input,
  )
  const remove = /lösch|loesch|entfern/i.test(input)
  const prior = subject.test(previous) && /lösch|loesch|entfern|ausblend/i.test(previous)
  if (!subject.test(input) && !(prior && (whole || hide || remove))) return
  if (hide) return 'hide'
  if (remove || (prior && whole)) return 'delete'
}
function homePlacement(input: string) {
  return (
    /startgalerie|featured stories/i.test(input) ||
    (/startseite|homepage/i.test(input) &&
      /galerie|geschichte|kartenstapel|story|stories|beitrag|beiträge|aktion|katze/i.test(input))
  )
}
export function removalTarget(input: string, previous = '') {
  if (homePlacement(input)) return
  if (moneyTopic.test(input) || /instagram|privat|passkey|konto/i.test(input)) return
  if (campaignTopic.test(input) && /geschichte|langtext|story/i.test(input)) return
  const post = /\b(?:beitrags?|beiträge)\b/i.test(input)
  if (/\b(?:foto|bild|absatz|satz|wort|überschrift|titel|beschreibung|video)\b/i.test(input)) return
  const whole = /\b(?:ganz\w*|komplett\w*|gesamt\w*|alles|vollständig\w*)\b/i.test(input)
  const removing = removeAction.test(input)
  const followup = whole || /^(ja|genau|richtig|bitte)[.! ]*$/i.test(input)
  const priorRemoval = removeAction.test(previous)
  const campaign = campaignTopic.test(input)
  if (
    (campaign && (removing || priorRemoval || /beitrag/i.test(previous))) ||
    (campaignTopic.test(previous) &&
      (followup || removing) &&
      (post || priorRemoval || removing || campaign))
  )
    return 'campaigns'
  if (post && /timeline|zeitstrahl|paten-update/i.test(input)) return
  if (post && (removing || whole || priorRemoval)) {
    if (/artikel|geschichte|blog|update/i.test(previous)) return 'withdrawal'
    return 'clarify'
  }
}
export function classify(input: string): Intent | 'queue' | null {
  const text = input.trim().toLocaleLowerCase('de')
  if (
    /einladung|einlad.*(erneut|nochmal|noch einmal)|(?:erneut|nochmal|noch einmal).*einlad/.test(
      text,
    ) &&
    !/neue? einladung|einladung (erstellen|vorbereiten)/.test(text)
  )
    return 'invitations'
  if (/neue? einladung|einladung (erstellen|vorbereiten)/.test(text)) return 'migration'
  if (
    /spenden(?:bescheinigung|quittung)|spendenbestätigung/.test(text) &&
    /hochlad|hochgeladen|lade.*hoch|upload|hinterleg|zuordn|hinzufüg|bereitstell/.test(text)
  )
    return 'certificate'
  if (homePlacement(text)) return 'homepage'
  if (campaignTopic.test(text) && /geschichte|langtext|story/.test(text)) {
    if (/anlegen|erstell|neue? (spendenaktion|aktion|kampagne)/.test(text)) return 'campaign'
    return 'lookup'
  }
  const removal = removalTarget(text)
  if (removal) return removal === 'clarify' ? null : removal
  if (
    /update|timeline|zeitstrahl/.test(text) &&
    /lösch|loesch|entfern|ausblend/.test(text) &&
    !/foto|bild|absatz|wort|video|entwurf/.test(text)
  )
    return 'timeline'
  if (/paten.*entw[uü]rf|entw[uü]rf.*paten/.test(text)) return 'drafts'
  if (
    /katz|kater|profile/.test(text) &&
    /ausgeblendet|versteckt|nicht (öffentlich|sichtbar)|verborgen/.test(text)
  )
    return 'hiddenCats'
  if (galleryRequest(text)) return 'profile'
  const rules: [RegExp, Intent | 'queue'][] = [
    [
      /(spender|patin|paten|unterstütz|donor).*(einlad|übernehm|übertrag|migri|import|erfass)|(einlad|übernehm|übertrag|migri|import|erfass|bestehende).*(spender|patin|paten|unterstütz)|spendermigration/,
      'migration',
    ],
    [/rückerstatt|erstattung|zahlungsf[aä]ll|anbieterfall|rückzahlung/, 'exceptions'],
    [
      /zurückzieh|zurücknehm|widerruf|entfern.*(update|geschichte)|veröffentlichung korrigieren/,
      'withdrawal',
    ],
    [
      /wer wartet auf ein paten-update|wochenplan|erste[s]? update|ohne (update|neuigkeit)|überfällige updates/,
      'planner',
    ],
    [/übersetzung|sprachfassungen/, 'translationQueue'],
    [/seite.*(version|wiederherstell|zurücksetz)|wiederherstell.*seite/, 'recover'],
    [/startseite|homepage|hauptaktion|spotlight/, 'homepage'],
    [/entwürfe/, 'backlog'],
    [
      /(?=.*\b(artikel|geschichte|aktion|kampagne|spendenaktion)\b)(?=.*(bearbeit|such|find|änder|aktualisier))/,
      'lookup',
    ],
    [/zahlung|abgleich|kündig|paypal|twint|iban|rechnung/, 'payment'],
    [/verstorben|gestorben|gedenk|lebensstatus|abschied/, 'memorial'],
    [/antwort|frage|posteingang/, 'reply'],
    [/offline|erfassen/, 'capture'],
    [/passkey|schlüssel|gerät/, 'device'],
    [/aufgaben|noch offen|zu tun/, 'queue'],
    [
      /profiloption|auswahlliste|(?:ort|standort|persönlichkeit).*(zusammenführ|umbenenn|stillleg|korrigier)/,
      'options',
    ],
    [
      /mediathek|fotothek|öffentliche fotos|fotos? wiederverwenden|(?:bild|foto).*(wiederverwend|ersetzen)/,
      'media',
    ],
    [/instagram|import/, 'instagram'],
    [/aktuelles|geschichte|artikel|blog/, 'story'],
    [/^(?:zeige? (?:mir )?(?:die )?)?beiträge(?: anzeigen| prüfen)?[.!?]?$/i, 'payment'],
    [/spendenbeitrag|mitgliedsbeitrag|geldbetrag|buchung|transaktion/, 'payment'],
    [/ältere|wiederherstell|verlauf|version/, 'restore'],
    [/aktion|kampagne/, 'campaign'],
    [/über uns|webseite|seite|verein/, 'page'],
    [/neu.*(katze|kater)|(katze|kater).*anlegen/, 'newCat'],
    [/profil|sichtbarkeit/, 'profile'],

    [/update|neuigkeit|nachricht/, 'update'],
  ]
  const intent = rules.find(([pattern]) => pattern.test(text))?.[1] ?? null
  return (!intent || intent === 'update') && editsCat(text) ? 'profile' : intent
}
export function identify<T extends { name: string; location: string }>(cats: T[], input: string) {
  const words = input.toLowerCase().split(/[^\p{L}\p{N}-]+/u)
  const matches = cats.filter(
    (c) => words.includes(c.name.toLowerCase()) || words.includes(c.name.toLowerCase() + 's'),
  )
  const placed = matches.filter((c) => words.includes(c.location.toLowerCase()))
  return placed.length ? placed : matches
}

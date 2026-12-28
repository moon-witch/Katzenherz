import type { Message } from './chat'

// Receipts are local UI history. Never copy request bodies, tokens or recipient data into them.
export function receipt(step: string, text: string): Message {
  return { role: 'assistant', local: true, step, text }
}

const areas: Record<string, string> = {
  katzen: 'Katzenprofil',
  inhalte: 'Geschichte',
  aktionen: 'Spendenaktion',
  seiten: 'Webseite',
  gedenken: 'Lebensstatus',
  entwuerfe: 'Paten-Update',
  posteingang: 'Privates Gespräch',
  beitraege: 'Zahlung',
  instagram: 'Instagram-Beitrag',
  verlauf: 'Version',
  offline: 'Offline-Uploads',
}

export function selection(path: string) {
  const [route, query] = path.split('?')
  const params = new URLSearchParams(query)
  const [, area, id, sub] = route.split('/')
  if (area === 'katzen' && id === 'paten') return
  if (area === 'werkstatt' && id === 'auswahl' && params.has('field')) return
  if (area === 'werkstatt' && params.has('entity'))
    return receipt('Eintrag ausgewählt', 'Prüfe die Angaben vor dem nächsten Schritt.')
  if (
    area === 'werkstatt' &&
    ['q', 'kind', 'days', 'lang', 'field', 'prior'].some((key) => params.has(key))
  )
    return receipt('Auswahl aktualisiert', 'Hier sind die passenden Einträge.')
  if (params.has('task'))
    return receipt('Entwurf ausgewählt', 'Du kannst das Update jetzt weiterbearbeiten.')
  if (area === 'verlauf' && params.has('event'))
    return receipt('Aktivität ausgewählt', 'Du kannst den Vorgang jetzt prüfen.')
  if (area === 'verlauf' && params.has('revision'))
    return receipt('Version ausgewählt', 'Vergleiche die Änderungen vor dem Wiederherstellen.')
  if (area === 'verlauf' && params.has('entity'))
    return receipt('Verlauf geöffnet', 'Hier findest du die zugehörigen Versionen.')
  if (area === 'entwuerfe' && id === 'neu' && params.has('animal'))
    return receipt('Katze ausgewählt', 'Bitte prüfe die Zielgruppe für das Update.')
  if (params.has('device'))
    return receipt('Gerätefreigabe geöffnet', 'Prüfe die Anfrage auf deinem zweiten Gerät.')
  if (sub === 'seite')
    return receipt('Gedenkseite ausgewählt', 'Der Entwurf bleibt bis zur Freigabe privat.')
  if (area === 'beitraege' && id === 'bescheinigung') return
  if (!areas[area] || !(id || params.has('post') || params.has('event'))) return
  if (id === 'neu') return
  return receipt(areas[area] + ' ausgewählt', 'Du arbeitest jetzt am ausgewählten Eintrag.')
}

export function confirmed(area: string, action: string, data: FormData): Message | undefined {
  if (area === 'uebernahme') {
    if (action === 'prepare')
      return receipt('Entwurf gespeichert', 'Prüfe die Angaben und die Einladung vor dem Versand.')
    if (action === 'change' && data.get('op') === 'withdraw')
      return receipt(
        'Einladung zurückgezogen',
        'Die Einladung ist ungültig. Die Angaben bleiben als Entwurf erhalten.',
      )
    if (action === 'change')
      return receipt(
        'Eintrag aktualisiert',
        'Den aktuellen Stand findest du unter „Einladungen verwalten“.',
      )
  }
  switch (action) {
    case 'selectAccount':
      return receipt('Account ausgewählt', 'Prüfe die Zuordnung vor dem Hochladen.')
    case 'uploadCertificate':
      return receipt(
        'Spendenbescheinigung bereitgestellt',
        'Das PDF ist jetzt im Mitgliederbereich verfügbar.',
      )
    case 'removeCertificate':
      return receipt('Upload entfernt', 'Der Download ist nicht mehr verfügbar.')
    case 'erase':
      return receipt('Löschung bestätigt', 'Das Profil ist nicht mehr verfügbar.')
    case 'compose':
      return receipt('Vorschau vorbereitet', 'Prüfe die Zusammenstellung vor der Freigabe.')
    case 'releaseHome':
      return receipt('Startseite freigegeben', 'Die Auswahl ist jetzt öffentlich.')
    case 'addOption':
      return receipt('Auswahl gespeichert', 'Die Option steht für alle Profile zur Verfügung.')
    case 'maintain':
      return receipt(
        'Auswahlliste aktualisiert',
        data.get('operation') === 'retire'
          ? 'Die Option wird nicht mehr angeboten. Bestehende Profile bleiben unverändert.'
          : 'Die Änderung ist für alle betroffenen Profile freigegeben. Entwürfe bleiben privat.',
      )
    case 'reuse':
      return receipt(
        'Foto übernommen',
        'Die Änderung ist ein Entwurf. Prüfe Bildrechte und Übersetzungen.',
      )
    case 'capture':
      return receipt('Beitrag erfasst', 'Prüfe jetzt die Zuordnung und das Ziel.')
    case 'filter':
      return receipt('Auswahl aktualisiert', 'Hier sind die passenden Einträge.')
    case 'withdraw':
      return receipt(
        'Zurückgezogen',
        'Der bisherige Inhalt ist gesperrt. Eine Korrektur braucht eine neue Freigabe.',
      )
    case 'archive':
      return receipt('Entwurf verworfen', 'Veröffentlichungen bleiben unverändert.')
    case 'recover':
      return receipt(
        'Seitenversion übernommen',
        'Der neue Entwurf ist noch nicht öffentlich. Bitte prüfe alle Sprachen.',
      )
    case 'handoff':
      return receipt(
        'Übergabe dokumentiert',
        'Warte auf den bestätigten Anbieterbeleg. Es wurde kein Geld bewegt.',
      )
    case 'settle':
      return receipt('Abgleich abgeschlossen', 'Der bestätigte Beleg ist dem Fall zugeordnet.')

    case 'publish':
      if (area === 'entwuerfe')
        return receipt(
          'Update freigegeben',
          'Das Update ist für die geprüfte Zielgruppe verfügbar.',
        )
      if (area === 'katzen')
        return receipt('Profil freigegeben', 'Die geprüften Änderungen wurden übernommen.')
      return receipt(
        (area === 'gedenken' ? 'Gedenkseite' : areas[area]) + ' veröffentlicht',
        'Die freigegebene Fassung ist jetzt öffentlich.',
      )
    case 'send':
      return receipt('Antwort gesendet', 'Deine Antwort bleibt im privaten Gespräch.')
    case 'discard':
      return receipt('Entwurf verworfen', 'Die veröffentlichte Fassung bleibt unverändert.')
    case 'close':
      return area === 'aktionen'
        ? receipt('Aktion abgeschlossen', 'Die Aktion nimmt keine weiteren Spenden an.')
        : receipt('Gespräch abgeschlossen', 'Die Unterhaltung bleibt zum Nachlesen erhalten.')
    case 'sync':
      return receipt('Abruf angefordert', 'Prüfe den Verbindungsstatus und die offenen Beiträge.')
    case 'review':
      if (area === 'instagram')
        return data.has('ignore')
          ? receipt('Beitrag übersprungen', 'Es wurde kein Entwurf erstellt.')
          : receipt('Zuordnung bestätigt', 'Prüfe jetzt den Entwurf und die Zielgruppe.')
      if (area === 'posteingang')
        return receipt('Antwort entworfen', 'Prüfe deine private Antwort und den Empfänger.')
      return receipt(
        'Prüfung abgeschlossen',
        'Du hast die Angaben bestätigt. Prüfe jetzt die Vorschau.',
      )
    case 'record':
      return receipt('Todesfall erfasst', 'Die Meldung ist privat. Prüfe die offenen Aufgaben.')
    case 'complete':
      return receipt('Nachsorge dokumentiert', 'Der gewählte Schritt ist gespeichert.')
    case 'restore':
      return receipt('Version wiederhergestellt', 'Der neue Entwurf braucht eine eigene Freigabe.')
    case 'approve':
      return receipt('Gerät bestätigt', 'Die Registrierung ist fünf Minuten lang möglich.')
    case 'retry':
      return receipt('Kündigung erneut angefordert', 'Prüfe den Status später erneut.')
    case 'default':
      if (area === 'beitraege')
        return data.get('retry') === 'stop'
          ? confirmed(area, 'retry', data)
          : receipt('Zahlung abgeglichen', 'Prüfe das Ergebnis im Vorgang.')
  }
}

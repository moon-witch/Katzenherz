// Dashboard entries must represent a finished task. Keep intermediate steps
// and read-only Kai operations in the editor's personal history.
const completed: Record<string, string> = {
  'certificate-upload': 'Spendenbescheinigung bereitgestellt',
  'certificate-remove': 'Hochgeladene Spendenbescheinigung entfernt',
  'direct-sent': 'Einladung versendet',
  'direct-confirmDelivery': 'Einladungsversand bestätigt',
  'direct-withdraw': 'Einladung zurückgezogen',
  'direct-remove': 'Einladungsentwurf gelöscht',
  'direct-contact': 'Kontaktdaten aktualisiert',
  'direct-assign': 'Direkte Patenschaft hinzugefügt',
  'direct-term': 'Direkte Patenschaft aktualisiert',
  'direct-pause': 'Direkte Patenschaft pausiert',
  'direct-transfer': 'Überweisung erfasst',
  'direct-end': 'Direkte Patenschaft beendet',
  'payment-release': 'Fehlgeschlagene Zahlung abgeschlossen',
  'payment-resume': 'Zahlungseinzug wieder freigegeben',
  'payment-reviewed': 'Zahlungsfall geprüft',
  'profile-deleted': 'Profil endgültig gelöscht',
  'profile-published': 'Profil veröffentlicht',
  'profile-withdrawn': 'Profil zurückgezogen',
  'update-published': 'Update veröffentlicht',
  'question-answered': 'Private Frage beantwortet',
  'question-closed': 'Gespräch geschlossen',
  'private-stop': 'Lebensstatus geändert',
  'followup-completed': 'Persönliche Rückmeldung abgeschlossen',
  'kai-releaseHome': 'Startseite freigegeben',
  'profile-option-added': 'Profiloption hinzugefügt',
  'kai-maintain': 'Profiloption geändert',
  'instagram-connect': 'Instagram verbunden',
  'kai-withdraw': 'Veröffentlichung zurückgezogen',
  'kai-archive': 'Entwurf verworfen',
  'kai-settle': 'Anbieterbeleg bestätigt',
  'page-discard': 'Seitenentwurf verworfen',
  'page-publish': 'Webseite veröffentlicht',
  'campaign-close': 'Spendenaktion abgeschlossen',
}
const history: Record<string, string> = {
  'profile-draft': 'Profilentwurf gespeichert',
  'direct-draft': 'Einladungsentwurf gespeichert',
  'direct-invite': 'Einladungsversand gestartet',
  'direct-failed': 'Einladungsversand fehlgeschlagen',
  'direct-uncertain': 'Einladungsversand ungeklärt',
  'direct-accepted': 'Einladung angenommen',
  'sponsorship-amount': 'Eigenen Monatsbeitrag geändert',
  'sponsorship-name': 'Öffentlichen Namen für Patenschaft geändert',
  'sponsorship-remove': 'Öffentlichen Namen für Patenschaft entfernt',
  search_cats: 'Katzen gesucht',
  preview_affected_sponsors: 'Betroffene Patenschaften ermittelt',
  list_pending_tasks: 'Offene Aufgaben abgerufen',
  prepare_annual_certificates: 'Vorschau der Spendenbescheinigungen erstellt',
  get_payment_history: 'Zahlungsverlauf abgerufen',
  investigate_payment: 'Zahlungsdetails abgerufen',
  preview_publication: 'Veröffentlichung in der Vorschau geöffnet',
  get_cat: 'Katzenprofil abgerufen',
  list_sponsors: 'Patenschaften einer Katze abgerufen',
  get_sponsorship: 'Patenschaft abgerufen',
  prepare_invitation: 'Einladung in der Vorschau geöffnet',
  prepare_farewell: 'Abschied vorbereitet',
  'editor-verified': 'Anmeldung bestätigt',
  'key-added': 'Schlüssel registriert',
  'enrol-authorised': 'Gerät freigegeben',
  'key-revoked': 'Schlüssel gesperrt',
  'revoke-sessions': 'Sitzungen beendet',
  suspend: 'Redaktionszugang gesperrt',
  'profile-restored': 'Profil als Entwurf wiederhergestellt',
  'retry-cancellation': 'Kündigung erneut angefragt',
  'payment-recheck': 'Zahlung erneut geprüft',
  'retry-stop': 'Zahlungsstopp erneut angefragt',
  'settlement-review': 'Abgleich angefordert',
  'mandate-cancel': 'Patenschaft gekündigt',
  'mandate-revoke': 'Patenschaft widerrufen',
  'stage-catalogue': 'Katzenprofil importiert',
  'stage-example': 'Beispielprofil übernommen',
  'stage-story': 'Geschichte importiert',
  'stage-regional': 'Bericht importiert',
  'stage-page': 'Webseite importiert',
  'source-draft': 'Profilentwurf importiert',
  'offline-draft': 'Offline-Entwurf übertragen',
  'instagram-draft': 'Instagram-Beitrag als Entwurf übernommen',
  'page-propose': 'Webseitentext entworfen',
  'kai-compose': 'Startseite vorbereitet',
  'kai-adjust': 'Profiloption im Entwurf ersetzt',
  'kai-reuse': 'Öffentliches Foto im Entwurf verwendet',
  'instagram-capture': 'Instagram-Beitrag manuell erfasst',
  'kai-recover': 'Seitenversion als Entwurf übernommen',
  'kai-handoff': 'Übergabe an Anbieter dokumentiert',
  'page-review': 'Webseite geprüft',
}
for (const [prefix, title] of Object.entries({
  story: 'Geschichte',
  campaign: 'Spendenaktion',
  memorial: 'Gedenkseite',
})) {
  completed[prefix + '-publish'] = title + ' veröffentlicht'
  for (const [step, verb] of Object.entries({
    save: 'als Entwurf gespeichert',
    review: 'geprüft',

    restored: 'als Entwurf wiederhergestellt',
  }))
    history[prefix + '-' + step] = title + ' ' + verb
}
const actions = { ...history, ...completed }
export const completedActions = Object.keys(completed)
export const historyActions = Object.keys(actions)
export function activity(action: string) {
  const label = actions[action]
  const icon = /^(key-|editor-|enrol-|suspend|revoke-)/.test(action)
    ? 'lock'
    : /^(profile|stage-catalogue|source-draft)/.test(action)
      ? 'paw'
      : /^(question|update|offline|instagram)/.test(action)
        ? 'chat'
        : /^(direct|sponsorship|campaign|mandate|settlement|payment|retry)/.test(action)
          ? 'heart'
          : /^(memorial|private-stop|followup)/.test(action)
            ? 'care'
            : 'image'
  return { label, icon } as const
}
export const filters = {
  profile: 'Profile',
  story: 'Geschichten',
  campaign: 'Aktionen',
  private: 'Private Beiträge',
  memorial: 'Gedenken',
}

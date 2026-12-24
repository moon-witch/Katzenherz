const actions: Record<string, string> = {
  'editor-verified': 'Anmeldung bestätigt',
  'key-added': 'Schlüssel registriert',
  'enrol-authorised': 'Gerät freigegeben',
  'key-revoked': 'Schlüssel gesperrt',
  'revoke-sessions': 'Sitzungen beendet',
  suspend: 'Redaktionszugang gesperrt',
  'profile-deleted': 'Profil endgültig gelöscht',
  'profile-published': 'Profil veröffentlicht',
  'profile-withdrawn': 'Profil zurückgezogen',
  'profile-restored': 'Profil als Entwurf wiederhergestellt',
  'update-published': 'Update veröffentlicht',
  'question-answered': 'Private Frage beantwortet',
  'question-closed': 'Gespräch geschlossen',
  'private-stop': 'Lebensstatus geändert',
  'followup-completed': 'Persönliche Rückmeldung abgeschlossen',
  'retry-cancellation': 'Kündigung erneut angefragt',
  'payment-recheck': 'Zahlung erneut geprüft',
  'retry-stop': 'Zahlungsstopp erneut angefragt',
  'settlement-review': 'Abrechnung geprüft',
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
  'kai-releaseHome': 'Startseite freigegeben',
  'profile-option-added': 'Profiloption hinzugefügt',
  'kai-maintain': 'Profiloption geändert',
  'kai-adjust': 'Profiloption im Entwurf ersetzt',
  'kai-reuse': 'Öffentliches Foto im Entwurf verwendet',
  'instagram-capture': 'Instagram-Beitrag manuell erfasst',
  'instagram-connect': 'Instagram verbunden',
  'kai-withdraw': 'Veröffentlichung zurückgezogen',
  'kai-archive': 'Entwurf verworfen',
  'kai-recover': 'Seitenversion als Entwurf übernommen',
  'kai-handoff': 'Übergabe an Anbieter dokumentiert',
  'kai-settle': 'Anbieterbeleg bestätigt',
  'page-discard': 'Seitenentwurf verworfen',
  'page-review': 'Webseite geprüft',
  'page-publish': 'Webseite veröffentlicht',
  'campaign-close': 'Spendenaktion abgeschlossen',
}
for (const [prefix, title] of Object.entries({
  story: 'Geschichte',
  campaign: 'Spendenaktion',
  memorial: 'Gedenkseite',
})) {
  for (const [step, verb] of Object.entries({
    save: 'gespeichert',
    review: 'geprüft',
    publish: 'veröffentlicht',
    restored: 'als Entwurf wiederhergestellt',
  }))
    actions[prefix + '-' + step] = title + ' ' + verb
}
export function activity(action: string) {
  const label = actions[action] ?? 'Redaktionelle Aktivität'
  const icon = /^(key-|editor-|enrol-|suspend|revoke-)/.test(action)
    ? 'lock'
    : /^(profile|stage-catalogue|source-draft)/.test(action)
      ? 'paw'
      : /^(question|update|offline|instagram)/.test(action)
        ? 'chat'
        : /^(campaign|mandate|settlement|payment|retry)/.test(action)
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

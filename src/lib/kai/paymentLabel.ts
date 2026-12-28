const labels: Record<string, string> = {
  pending: 'Bestätigung ausstehend',
  paid: 'Bezahlt',
  cancelled: 'Gekündigt',
  revoked: 'Einzug widerrufen',
  failed: 'Fehlgeschlagen',
  refunded: 'Erstattet',
  review: 'Prüfung nötig',
  ambiguous: 'Widersprüchliche Meldungen',
  'unexpected-cancellation': 'Unerwartete Kündigung',
  'duplicate-stop': 'Kündigung bereits erfasst',
  superseded: 'Durch einen neueren Stand ersetzt',
  'unknown-event': 'Unbekannte Meldung',
  duplicate: 'Bereits erfasst',
  'on-hold': 'Einzug pausiert',
  'late-period': 'Verspätete Zahlung',
  'awaiting-rate': 'Wechselkurs fehlt',
  'awaiting-prior-payment': 'Vorherige Zahlung noch offen',
  unmatched: 'Ohne Zuordnung',
  mismatch: 'Betrag oder Konto abweichend',
  refund: 'Erstattung',
  dispute: 'Einspruch',
  'conflicting-reference': 'Referenzkonflikt',
  'late-or-unexpected': 'Unerwartete Zahlung',
}

export function paymentLabel(value: string) {
  return Object.hasOwn(labels, value) ? labels[value] : value
}

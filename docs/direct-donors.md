# Bestehende Spender einladen

## Für Pascale

1. Öffne **Kai → Spenden & Zahlungen → Bestehende Spender einladen** oder wähle den gleichnamigen Link unter **Beiträge**. Suche zuerst nach der E-Mail-Adresse, damit du niemanden doppelt erfasst.
2. Wähle **Person erfassen**. Trage Name, persönliche E-Mail-Adresse und Sprache ein. Telefon und Postadresse sind freiwillig. Nutze das geschützte Formular für persönliche Daten und lass Bankdaten weg.
3. Erfasse jede Patenschaft mit Katze, Ort, Monatsbetrag in CHF und Beginn. Vergleiche bei gleichen Namen auch die letzten Zeichen der Profil-ID. Lass das Enddatum offen, solange die Patenschaft weiterläuft.
4. Erfasse frühere Spenden einzeln mit Datum und Betrag. Die Person sieht später auch den eingetragenen Zweck. Der Monatsbetrag einer Patenschaft erzeugt keine rückwirkenden Zahlungen.
5. Wähle **Entwurf speichern und prüfen**. Prüfe vor allem die Adresse und die Zuordnung der Katzen. Du kannst einen Entwurf später über die Übersicht öffnen und ändern.
6. Lies die Vorschau, bestätige die Angaben und wähle **Einladung senden**. **Eingeladen** bedeutet, dass der Mailserver die Nachricht angenommen hat. **Verbunden** bedeutet, dass die Person die Verknüpfung bestätigt hat.

Einladungen gelten 14 Tage. Du kannst sie zurückziehen, korrigieren oder erneut senden. Eine bereits zugestellte E-Mail bleibt im Postfach. Der Zugang hängt von der aktuellen Freigabe und der bestätigten E-Mail-Adresse ab. Bei einem Versandfehler prüfe zuerst die Adresse. Pro Adresse sind drei Versandversuche pro Stunde möglich.

## Für die eingeladene Person

Öffne den Link aus der Einladung und melde dich mit genau der eingeladenen E-Mail-Adresse an. Nach der Anmeldung wählst du **Mit meinem Account verbinden**. Im Mitgliederbereich findest du deine bisherigen Patenschaften und Spenden. Wenn du bereits angemeldet bist und keine Einladung siehst, prüfe die verwendete Adresse.

Die Verknüpfung löst keine Zahlung aus. Für einen Wechsel zur Onlinezahlung klärst du zuerst mit Pascale, bis wann du bereits bezahlt hast. Einen Dauerauftrag musst du selbst bei deiner Bank stoppen. Der Wechsel erfolgt für jede Katze einzeln. Wir schlagen deinen bisherigen Monatsbetrag vor, mindestens CHF 15. Du kannst einen anderen Betrag ab CHF 15 wählen und ihn später unter **Meine Patenschaften** für den nächsten Monat ändern. Erst die bestätigte erste Zahlung schliesst den Wechsel ab.

Ab CHF 50 pro Monat kannst du auf dem Katzenprofil mit einem selbst gewählten Vornamen oder Spitznamen erscheinen. Diese Entscheidung triffst du selbst. Der Name bleibt auch bei einer späteren Reduktion oder Kündigung sichtbar. Du kannst ihn unter **Meine Patenschaften** jederzeit ändern oder entfernen.

## Release notes

- Apply the [complete migration chain](../migrations/) before starting the web and worker images. Test with synthetic records using `pnpm build` and `pnpm e2e direct.spec.ts --project=chromium`. The test uses an isolated database, a virtual passkey and Mailpit.
- Verified editors can manage these records. The protected task keeps form values out of model requests and chat receipts. The invitation email contains a normal member link. Its recipient must verify the matching address and confirm the current invitation. Duplicate email addresses and duplicate cat assignments are blocked. Existing online sponsorships for the same cat require review before connecting.
- Local and staging invitations go to their private Mailpit inboxes. Production invitations and sign-in codes use the web service’s SMTP configuration with implicit TLS on port 465. Set `KH_STAGE=production`, the canonical HTTPS `ORIGIN` for katzenherz.ch or www.katzenherz.ch, and `KH_MAIL_HOST`, `KH_MAIL_USER`, `KH_MAIL_PASSWORD`, `KH_MAIL_FROM` via deployment secrets. Verify delivery to an authorised test mailbox before using real addresses.
- Local and staging checkouts use simulated payments. The online switch will need a live checkout and provider reconciliation before launch. The site cannot cancel a bank standing order. Historical donations appear separately from provider settlements and do not create receipts or count towards campaign totals.
- To end a direct arrangement, open the connected record and confirm **Direkte Patenschaft beenden**. Access through the direct arrangement lasts through the selected day in Zurich. Earlier updates from the covered period remain accessible. Existing online mandates have their own cancellation flow.

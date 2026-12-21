# Information architecture

Use the [developer handoff](developer-handoff.md) and [approved screen map](screen-map.md) for implementation details.

## Public navigation and old links

| Existing entry | Proposed destination | Continuity rule |
|---|---|---|
| / | Startseite | Cat photography → mission → individual cats → people in Switzerland and Greece. Keep donations and news accessible |
| /blog and /blog/page/1–3 | Unsere Katzen | Editorial selection followed by regular listings. Search, filters including Mitfutter-Katzen, sorting, favourites and explanation of shared sponsorship |
| /blog/{slug} | Profile, memorial or sponsorship guide | Review each mapping against the [page inventory](assets/website/pages.json). Require confirmed identity and published destination. Unknown records get a helpful unavailable page with search and contact |
| /kreta | Unsere Arbeit → Chania auf Kreta | Piroska, colonies, neutering and dated public stories |
| /elefsiaathen | Unsere Arbeit → Peristeri bei Athen | Dora, protected accommodation and medical care. The old slug is unreliable geography |
| /spenden | Spenden | Guest donations and campaigns via PayPal or TWINT, contact for existing payments |

Keep Über uns (Pascale and team), Unsere Arbeit, Helfen (monthly sponsorships, gifts and donations), Aktuelles (public stories) and Kontakt independently editable. Confirm info@katzenherz.ch, [Instagram](https://instagram.com/katzenherz2020) and [Facebook](https://www.facebook.com/KatzenHerz-114828713773990) before release.

On phones keep Unsere Katzen, Spenden and Mein Bereich within thumb reach. Put association navigation and language choice in the menu. Desktop uses a compact header with direct donation and account links. Preserve explicit deep links. Use de, de-CH, en and el, retaining selected navigation around labelled German fallback content.

## Protected areas

Mein Bereich opens on a personal homepage with a greeting, animal cards, recent updates, impact and shortcuts. Each card links directly to the cat’s timeline.

- Mein Bereich → Übersicht → Patenschaften → Katze → Verlauf, persönliche Nachrichten, private Fragen. Sibling sections cover Favoriten, Geschenke, Spenden & Wirkung, Zahlungen & Kündigung, Benachrichtigungen and Konto.
- Administration → Chat, Entwürfe & Uploads, Instagram, Inhalte & Übersetzungen, Posteingang, Beiträge & Zahlungsfälle, Gedenkfälle and Verlauf. Keep inbox and financial data outside model context.
- Installed launch opens chat for verified editors and the homepage for others. Offer “Zur Website” and a staff-only “Zum Adminbereich”. Preserve drafts and protect private views on return.

### Editorial navigation

Briefing → Instagram-Eingang → Zuordnung prüfen → Entwurf → Prüfung → Vorschau & Zusammenfassung → Jetzt veröffentlichen. Other editorial tasks enter the same approval flow from their drafts. Keep the final action outside chat. After success, link to the published result with the appropriate access checks.

### Task conversations

From the chat briefing, start a new task or resume a conversation by title, status and last activity. Link an editorial task to its animals, location, draft revisions and uploads. Tasks involving the same cat stay independent. The private inbox and payment exceptions open directly in their protected views.

## Confirmed gallery and navigation direction

Follow C’s story-led gallery with the simplified desktop header. On phones keep Unsere Katzen, Favoriten, Spenden and Mein Bereich in a persistent bottom bar above the safe area. Keep secondary destinations in the menu. Preserve search by name, Geschlecht, Alter, Besonderheiten and Standort, with name and age sorting. The personality controls in D are excluded from the selected direction.

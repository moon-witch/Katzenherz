# Reference prototypes · 21 December 2026

These interactive samples predate the current application. See [current journeys](../developer-handoff.md) for later decisions.

[Developer handoff](../developer-handoff.md) · [Interactive component library](../library.html) · [Route and acceptance map](../screen-map.md)

[Compare all 46 designs](review.html) · [Public pages](review.html#group-1) · [Supporter area](review.html#group-2) · [Administration](review.html#group-3)

Open the review in a browser with the relative assets and scripts intact. Select a screen, expand either capture or open the responsive prototype. Each of the 40 extensions has a 1440 × 960 desktop and 390 × 844 phone capture. They show the first viewport. Scroll the interactive version for the rest. The six approved core screens follow the directory.

The [visual comparison tool](../../../ops/checks/visual-review.mjs) uses a later [homepage study](journey.html) and its [desktop](journey-1440.png) and [phone](journey-390.png) captures for the home row. Keep these alongside the original 46 prototypes.

## Review journeys

- **Giving** — Start with [Helfen](site.html?view=help). Choose a guest donation or open the gift flow and enter the demo code **214365**. Set a term, edit the card, choose delivery, review the total and simulate payment. Open the invitation to see the recipient experience. The print action opens the browser print dialog for PDF export.
- **Supporter** — Start from [Patenschaften](site.html?view=plans). Visit the timeline, personal message and private thread. Check the impact calculation, then cancel one agreement. Compare the effective end of paid access with the seven-day failed renewal window. Use a fresh tab for the default two-cat fixture after testing the new supporter journey.
- **Editing** — Start with [Instagram](site.html?view=imports). Compare source, location and portrait, then continue to Cali’s draft. Changing the audience invalidates prior approvals. For [public content](site.html?view=pages), check each language or explicitly confirm the German fallback. Inspect the preview and summary before the final simulated publication.
- **Sensitive cases** — Open the [memorial checklist](site.html?view=farewell). Confirm the private record, resolve the pending cancellation, review the gift and complete both contact checks. Only then is the public draft available. Miro is fictional and the photo illustrative. The [public memorial](site.html?view=memorial) has no animal sponsorship action.
- **Recovery** — Try [interrupted uploads](site.html?view=offline), storage warnings and sign-out. Reconnection requires a simulated passkey and finishes with a draft. The private inbox and provider records are independent of chat.

## Implementation notes

The common shell is site.html. catalog.js indexes the views, site.js builds navigation, more.js holds public story layouts and shared controls, and giving.js, account.js and office.js contain the example journeys. site.css extends core.css. Keep these files together for local review. Query strings are prototype navigation only. They are never a permission check.

Use the compact public header, persistent phone dock and an account or editorial side rail above 1020 px. At smaller sizes the rail becomes a menu button. At 760 px and below stack print frames, text and controls vertically. Keep checkout, safety checks and account records level. Use the rose action for the next deliberate step. Keep audience, amount, dates and status as readable text. Print only the gift card.

**Boundaries** — All 46 views are local German design studies. The four-language review demonstrates locale selection, editing and fallback. Complete localisation, physical device and assistive technology validation remain separate. Fictional copy, prices for sample campaigns, contacts, rights and image descriptions require editorial review. The video view demonstrates an unavailable clip with a still and transcript. No video was present in the archive. Selected demo state lives in browser session storage. Use sample values only. AI suggestions, provider replies, passkeys, invitations, access policies, offline storage, upload progress, publishing and messages are simulations. Independent examples do not share a live ledger or content store. No external service, installable build or production app is included.

**Verification** — Chromium layout checks at 320, 390, 768, 1024 and 1440 px covered page content, image loading and horizontal overflow. Phone and desktop walkthroughs covered gift purchase and claim, guest retry, cancellation isolation, imports, public review, memorial gates, inbox response and upload recovery.

### Verein & Hilfe

| Prototype | Desktop | Phone |
|---|---|---|
| [Über uns](site.html?view=about) | [1440](about-1440.png) | [390](about-390.png) |
| [Unsere Arbeit](site.html?view=work) | [1440](work-1440.png) | [390](work-390.png) |
| [Chania auf Kreta](site.html?view=crete) | [1440](crete-1440.png) | [390](crete-390.png) |
| [Peristeri bei Athen](site.html?view=athens) | [1440](athens-1440.png) | [390](athens-390.png) |
| [Helfen](site.html?view=help) | [1440](help-1440.png) | [390](help-390.png) |
| [Aktuelles](site.html?view=news) | [1440](news-1440.png) | [390](news-390.png) |
| [Eine Geschichte](site.html?view=story) | [1440](story-1440.png) | [390](story-390.png) |
| [In Erinnerung](site.html?view=memorial) | [1440](memorial-1440.png) | [390](memorial-390.png) |
| [Kontakt](site.html?view=contact) | [1440](contact-1440.png) | [390](contact-390.png) |
| [Einmal spenden](site.html?view=donate) | [1440](donate-1440.png) | [390](donate-390.png) |
| [Spendenaktion](site.html?view=campaign) | [1440](campaign-1440.png) | [390](campaign-390.png) |
| [Patenschaft schenken](site.html?view=gift) | [1440](gift-1440.png) | [390](gift-390.png) |
| [Anmelden](site.html?view=login) | [1440](login-1440.png) | [390](login-390.png) |
| [Geschenk einlösen](site.html?view=claim) | [1440](claim-1440.png) | [390](claim-390.png) |
| [App installieren](site.html?view=install) | [1440](install-1440.png) | [390](install-390.png) |
| [Seite nicht gefunden](site.html?view=missing) | [1440](missing-1440.png) | [390](missing-390.png) |

### Mein Bereich

| Prototype | Desktop | Phone |
|---|---|---|
| [Patenschaften](site.html?view=plans) | [1440](plans-1440.png) | [390](plans-390.png) |
| [Verlauf](site.html?view=timeline) | [1440](timeline-1440.png) | [390](timeline-390.png) |
| [Videobericht](site.html?view=video) | [1440](video-1440.png) | [390](video-390.png) |
| [Persönliche Nachricht](site.html?view=note) | [1440](note-1440.png) | [390](note-390.png) |
| [Private Fragen](site.html?view=questions) | [1440](questions-1440.png) | [390](questions-390.png) |
| [Favoriten](site.html?view=saved) | [1440](saved-1440.png) | [390](saved-390.png) |
| [Spenden & Wirkung](site.html?view=impact) | [1440](impact-1440.png) | [390](impact-390.png) |
| [Meine Geschenke](site.html?view=gifts) | [1440](gifts-1440.png) | [390](gifts-390.png) |
| [Zahlungen](site.html?view=billing) | [1440](billing-1440.png) | [390](billing-390.png) |
| [Zahlung nachholen](site.html?view=retry) | [1440](retry-1440.png) | [390](retry-390.png) |
| [Benachrichtigungen](site.html?view=alerts) | [1440](alerts-1440.png) | [390](alerts-390.png) |
| [Konto](site.html?view=settings) | [1440](settings-1440.png) | [390](settings-390.png) |

### Redaktion

| Prototype | Desktop | Phone |
|---|---|---|
| [Entwürfe & Uploads](site.html?view=tasks) | [1440](tasks-1440.png) | [390](tasks-390.png) |
| [Instagram](site.html?view=imports) | [1440](imports-1440.png) | [390](imports-390.png) |
| [Katzen verwalten](site.html?view=animals) | [1440](animals-1440.png) | [390](animals-390.png) |
| [Profil bearbeiten](site.html?view=edit) | [1440](edit-1440.png) | [390](edit-390.png) |
| [Website & Sprachen](site.html?view=pages) | [1440](pages-1440.png) | [390](pages-390.png) |
| [Posteingang](site.html?view=inbox) | [1440](inbox-1440.png) | [390](inbox-390.png) |
| [Beiträge & Zahlungen](site.html?view=funds) | [1440](funds-1440.png) | [390](funds-390.png) |
| [Zahlungsfall](site.html?view=cases) | [1440](cases-1440.png) | [390](cases-390.png) |
| [Aktion bearbeiten](site.html?view=fundraiser) | [1440](fundraiser-1440.png) | [390](fundraiser-390.png) |
| [Gedenkfall](site.html?view=farewell) | [1440](farewell-1440.png) | [390](farewell-390.png) |
| [Verlauf](site.html?view=history) | [1440](history-1440.png) | [390](history-390.png) |
| [Offline arbeiten](site.html?view=offline) | [1440](offline-1440.png) | [390](offline-390.png) |

## Core screens

[Compare all screens](review.html) · [Begin the supporter journey](home.html) · [Open the editor](admin.html)

Open the HTML with its relative assets intact. Each prototype adapts to viewport width. The gallery is the approved foundation. The first five extensions share the existing logo, local typography, warm surfaces and fixed monthly price. The earlier directions below remain available for comparison.

| Screen | Prototype | Desktop | Phone | Full phone |
|---|---|---|---|---|
| Homepage | [Open](home.html) | [1440](home-1440.png) | [390](home-390.png) | [Full](home-full.png) |
| Gallery | [Open](stack.html) | [1440](stack-1440.png) | [390](stack-390.png) | [Full](stack-full.png) |
| Animal profile | [Open](profile.html) | [1440](profile-1440.png) | [390](profile-390.png) | [Full](profile-full.png) |
| Monthly checkout | [Open](checkout.html) | [1440](checkout-1440.png) | [390](checkout-390.png) | [Full](checkout-full.png) |
| Supporter dashboard | [Open](dashboard.html) | [1440](dashboard-1440.png) | [390](dashboard-390.png) | [Full](dashboard-full.png) |
| Admin chat | [Open](admin.html) | [1440](admin-1440.png) | [390](admin-390.png) | [Full](admin-full.png) |

## Walkthrough

1. Open the homepage. Meet the cats, open Pirate’s card, change photos and save a favourite. The two prints on the homepage introduce the gallery. The full interactive stack lives in the gallery so visitors can start browsing there. Its search, sex, age, special needs, location and sorting controls remain intact.
2. Follow Pirate into checkout. The linked route demonstrates email verification with code **214365**. Direct checkout opens at payment for a returning supporter. Select PayPal or TWINT and confirm recurring permission. Simulate a definitive failure or confirmation after the pending state. Only confirmation opens the active sponsorship. Dates use a fixed demo clock of 21 December 2026.
3. The direct dashboard example has two sponsorships. Switch between Pirate and Cali to see their updates. Try a private question, payment history and notification settings. The checkout handoff instead demonstrates a first sponsorship. The amount is the sum of active commitments. It does not measure a specific medical outcome.
4. Open the admin chat and switch between tasks. On a phone use **Aufgaben**. Tap **Online** to simulate going offline. Replace the photo to queue it, then use **Offline** to simulate reconnection and reauthentication. Changing a photo clears its rights confirmation and alternative text in every language.
5. Choose **Prüfen**. Verify the animal, location and rights. Review each language and confirm it separately. Changing the German source invalidates every approval. Inspect the proposed post, change languages and jump to the recipient summary. Only **Jetzt veröffentlichen** simulates publication. Compare the [review](admin-review.png), [phone confirmation](admin-preview-390.png) and [desktop confirmation](admin-preview-1440.png).

## Handoff

- The gallery uses stories.css, post.css and stack.css. connections.js routes the selected animal to the new screens. The extensions share core.css and core.js. supporter.js and editor.js model local interactions. See [journey requirements](../../product-plan.md) for production contracts.
- Keep print frames and stamps around personal photos. Use level, quiet surfaces for payment and review. Display headings use Georgia with Caveat accents. Controls and body copy use Nunito. The palette follows the gallery with paper #fffbf5, ink #293f34, rose #a3344c and beige #f5e9d8.
- Above 1020 px use the full header or admin task rail. At 1020 px and below use the public bottom bar or the admin task switcher. Up to 760 px stack reading and payment columns and put the profile price shortcut next to the name. The admin composer occupies its own row in the dynamic viewport. Keep it above the keyboard and safe area.
- Chromium checks covered layouts at 320, 390, 768, 1024 and 1440 px, and the two journeys at 390 and 1440 px. Physical keyboard, screen reader, installed PWA and real payment testing remain development work.
- These local studies use archived public photos and illustrative updates, translations, private accounts and recipient counts. Confirm copy, rights and current eligibility before launch. The chat uses prepared examples and accepts task notes. No live AI, authentication, payment, mail, media transfer or publishing. The offline queue and editor drafts last only while the page is open. Favourites use session storage for review. The extended studies now include settings, giving and agreement flows.

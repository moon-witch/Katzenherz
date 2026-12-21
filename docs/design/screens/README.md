# Responsive screen library · 21 December 2026

[Developer handoff](../developer-handoff.md) · [Interactive component library](../library.html) · [Route and acceptance map](../screen-map.md)

[Compare all 46 designs](review.html) · [Public pages](review.html#group-1) · [Supporter area](review.html#group-2) · [Administration](review.html#group-3)

Open the review in a browser with the relative assets and scripts intact. Select a screen, expand either capture or open the responsive prototype. Each of the 40 extensions has a 1440 × 960 desktop and 390 × 844 phone capture. They show the first viewport. Scroll the interactive version for the rest. The six approved core screens follow the directory.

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

# Core screens · 21 December 2026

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

- The gallery uses stories.css, post.css and stack.css. connections.js routes the selected animal to the new screens. The extensions share core.css and core.js. supporter.js and editor.js model local interactions. See [journey requirements](../user-flows.md) for production contracts.
- Keep print frames and stamps around personal photos. Use level, quiet surfaces for payment and review. Display headings use Georgia with Caveat accents. Controls and body copy use Nunito. The palette follows the gallery with paper #fffbf5, ink #293f34, rose #a3344c and beige #f5e9d8.
- Above 1020 px use the full header or admin task rail. At 1020 px and below use the public bottom bar or the admin task switcher. Up to 760 px stack reading and payment columns and put the profile price shortcut next to the name. The admin composer occupies its own row in the dynamic viewport. Keep it above the keyboard and safe area.
- Chromium checks covered layouts at 320, 390, 768, 1024 and 1440 px, and the two journeys at 390 and 1440 px. Physical keyboard, screen reader, installed PWA and real payment testing remain development work.
- These local studies use archived public photos and illustrative updates, translations, private accounts and recipient counts. Confirm copy, rights and current eligibility before launch. The chat uses prepared examples and accepts task notes. No live AI, authentication, payment, mail, media transfer or publishing. The offline queue and editor drafts last only while the page is open. Favourites use session storage for review. Implement authenticated saves, durable IndexedDB recovery and server-side authorization separately. The extended studies now include settings, giving and agreement flows.

---

# Gallery review · 01

Open either HTML file in a browser with the adjacent assets directory intact. Switch directions via the footer or mobile menu. These are local design studies with no external requests.

| Direction | Interactive | Desktop | Phone | Full phone gallery |
|---|---|---|---|---|
| A · Sonnenlicht | [Open A](index.html) | [1440](a-1440.png) | [390](a-390.png) | [Full](a-full.png) |
| B · Fotoalbum | [Open B](b.html) | [1440](b-1440.png) | [390](b-390.png) | [Full](b-full.png) |

A uses one close portrait and overlapping filters, following the [customer reference](../../references/gallery.png). B uses overlapping prints, paper textures and warmer feature cards. A depends on a photo with enough space for its crop. B accommodates portrait originals but uses smaller faces in the introduction. Both preserve the logo and use local Caveat and Nunito from Google Fonts with licences in assets/fonts.

Try searching for Cali, filtering for Mitfutter-Katzen, sorting by age, selecting hearts and opening a portrait. Search includes partial names. Favourites last until reload. Profile and sponsorship dialogs are previews. Other navigation is illustrative. No sign-in, publishing, live payment or production code.

11 example listings use [archived images](../assets/website/README.md). Ages, eligibility, featured order and sample descriptions require editorial confirmation. The unnamed cat uses a CSS crop of its existing graphic. Replace with an approved original for release. No sponsor data is used.

Chromium checks cover 320, 390, 768 and 1440 widths, search, reset, category filtering, favourites and profile opening. Review the German layouts before testing other locales, screen readers and physical phones. These checks do not establish WCAG conformance.

## Gallery review · 02

| Direction | Interactive | Desktop | Phone | Full phone gallery | Monthly amount |
|---|---|---|---|---|---|
| C · An deiner Seite | [Open C](c.html) | [1440](c-1440.png) | [390](c-390.png) | [Full](c-full.png) | [Preview](c-sponsor.png) |
| D · Herzenskatzen | [Open D](d.html) | [1440](d-1440.png) | [390](d-390.png) | [Full](d-full.png) | [Preview](d-sponsor.png) |

**C** opens with a quiet moment between a cat and a caregiver. The editor’s three featured stories advance only on request. A named action and fixed CHF 15 monthly price stay together. The trade-off is less immediate access to the rest of the gallery. Test whether a visitor can describe Pirate’s story, the recurring commitment and the first step to supporting a different cat.

**D** opens with a choice of temperaments. Desktop uses a persistent side menu, mobile a thumb-accessible bottom bar. The first mobile result gets a larger portrait. Test whether visitors can find a quiet cat, save it and return from favourites. Temperament filters are a proposal. A volunteer would need to confirm them before use. The sidebar is a navigation study, not a change to the agreed public sitemap.

Use the same tasks in both studies. Ask visitors to distinguish a one-time donation from sponsoring, explain who else can sponsor, and identify the monthly commitment before continuing. Record comprehension and friction separately from visual preference. No conversion effect has been measured.

The designs share the [gallery fixtures](gallery-data.js) with A and B. Photos and paraphrased stories come from the archived site, including [Pirate](https://www.katzenherz.ch/blog/pirate). Titles, ages, temperament labels and featured order are illustrative. No live accounts or charges. The preview shows the fixed CHF 15 monthly price before sign-in. Favourites reset on reload.

Chromium checks covered both at 320, 390, 768, 1024 and 1440 px, including image loading, page width, search, category filtering, sorting, favourites, story opening, price confirmation and return from the sign-in preview. The older demos were checked for successful loading. Real-device and accessibility testing remain outstanding.

## Gallery review · 03

| Direction | Interactive | Desktop | Phone | Full phone gallery |
|---|---|---|---|---|
| E · Ein Brief aus Athen | [Open E](e.html) | [1440](e-1440.png) | [390](e-390.png) | [Full](e-full.png) |
| F · Postkarten aus Griechenland | [Open F](f.html) | [1440](f-1440.png) | [390](f-390.png) | [Full](f-full.png) |

Both adapt C’s individual story and personalised sponsorship action. E pairs a warm paper surface with a volunteer’s account and previous/next buttons. F uses a blue airmail card and a visible choice of three portraits. Switch to the same cat in both to compare the presentation. Neither advances automatically. Both show the monthly price and expected updates before the visitor opens the sponsorship summary.

The stories paraphrase the association’s archived accounts. There are no direct volunteer quotations. Treat headline wording, age and availability as review material. The demo shows a fixed monthly price, stops before sign-in and keeps favourites only while the page is open.

Ask a visitor to find another story, explain the monthly commitment and save a cat while browsing on a phone. Compare the time it takes to notice another portrait with the ease of reading one uninterrupted story. The placement of controls is a design hypothesis. No conversion effect has been measured.

## Gallery review · 04

| Variation on E | Interactive | Desktop | Phone | Full phone gallery | Third story |
|---|---|---|---|---|---|
| G · Doras Katzenbuch | [Open G](g.html) | [1440](g-1440.png) | [390](g-390.png) | [Full](g-full.png) | [Azhar](g-azhar.png) |
| H · Herzpost | [Open H](h.html) | [1440](h-1440.png) | [390](h-390.png) | [Full](h-full.png) | [Azhar](h-azhar.png) |

G pairs a mounted photograph with a volunteer story across two journal pages. The olive branch and ribbon frame the image. Turn pages using arrows. H shows the photograph as a postage stamp over a folded envelope with a heart seal. Portrait buttons let visitors jump directly between featured animals. The envelope and seal are decorative. Both open with Pirate and use the same three stories, images and prices for comparison.

The E gallery filters, mobile bottom bar and desktop header carry through. Check whether visitors notice the next story, recognise the monthly price and understand what updates they receive. The animal details remain design fixtures pending review. Chromium checks at 320, 390, 768, 1024 and 1440 px covered page width, all three stories, profiles, price confirmation, filters, name search, favourites and sorting. These are local simulations. No payment or authentication request is sent.

## Gallery review · 05 · Interactive postcard stack

[Open the stack](stack.html) · [Desktop](stack-1440.png) · [Phone](stack-390.png) · [Full phone gallery](stack-full.png)

Start with Pirate. Drag left to reveal Onkel, drag right for Azhar, or select either exposed photo directly. Tap the front card to read more. The arrows and portrait buttons offer the same selection without dragging. Left and right keys work while focus is inside the stack. The three photos wrap around manually. There is no autoplay.

- Allow vertical scrolling and pinch zoom. Horizontal movement starts after 7 px of intent. Release beyond 16% of the card width, capped at 68 px, to change cards. Short or cancelled gestures return to the current photo.
- Reorder the prints over 480 ms. Reduced motion skips the transition and tilt. Reserve the height of the longest story so the button stays in place. Announce the selected story and its position to assistive technology.
- Keep the selected photo, story, profile, favourite state and sponsorship target together. Switching cards never saves a favourite or starts a payment.
- Verified at 320, 390, 768, 1024 and 1440 px in Chromium using mouse, simulated touch and keyboard controls. Physical device and assistive technology checks are outstanding. Same illustrative content and simulated payment boundaries as E.

### Revision · full desktop postcards

[Desktop](stack-1440.png) · [Short laptop](stack-1280.png) · [Tablet](stack-768.png) · [Mobile](stack-390.png)

At 761 px and wider the photograph, headline, story, impact, price and actions move as a unit. The front card stays upright when at rest. Rear cards expose only edges and photographic details. Their controls are inactive until selected. Use the exposed edges, arrows or named portraits to switch cards. Click the foreground photo or “Geschichte lesen” to open the story. At 760 px and below keep the compact photo deck. Headings and section labels use normal capitalisation throughout the prototypes.

Checked at 320, 390, 768, 1024, 1280 and 1440 px in Chromium. Simulated touch at 390 and 1024 px covered forward, reverse and incomplete gestures. No physical-device or conversion study has been run.

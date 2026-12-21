# Katzenherz website and mobile design direction

The customer selected this generated desktop concept to guide the look and feel of “Unsere Katzen”. The [original image](references/gallery.png) is preserved for design reviews. The mobile layout and interaction details below are proposals for the first prototype.

![Desktop concept with a reclining cat, a search panel and eight cat cards in four columns](references/gallery.png)

## What to preserve

- **First impression.** A compact cream header leads straight into a wide photograph. The cat’s face on the right balances the handwritten title and short introduction on the left. Keep the title and copy as selectable, translatable text. Use a short handwritten note as an optional accent.
- **Gallery.** A raised ivory search panel overlaps the bottom of the photograph. The first row of cats follows immediately. Use four equal columns on wide screens, small consistent gutters and soft corners. Treat the dark outer frame as presentation around the mockup.
- **Cat cards.** Lead with a landscape portrait cropped around the eyes. Follow with the name, sex if known, age, location, a short character detail and a visible special-needs label when relevant. Align the rose sponsorship buttons across each row. Let longer translations wrap.
- **Typography and colour.** Use loose handwriting for the title and short names where legible. Keep body text and controls in a clear sans serif with Greek support. Use dark brown text on warm ivory, pale blush for decoration and a deeper rose for actions. Check contrast against the actual background behind each label.
- **Assets.** Use approved association branding, real animal photos and verified stories for launch. Treat the generated wordmark, tagline, animal identities and copy as placeholders.

## Mobile proposal

On narrow phones, keep the header compact and place the title and introduction above a shallow photo if the text would obscure the cat. Remove the decorative note first. Keep search visible and group secondary controls behind a labelled button with the active filter count. Show removable filters and a clear reset action.

Start with one card per row on narrow phones. Add columns as space allows, up to four. Check that the first cat is visible without scrolling at 390 × 844. Avoid horizontal scrolling and clipped names at 320 px.

## From browsing to sponsorship

The photo and name open the public profile. “Patenschaft übernehmen” opens the sponsorship flow with the animal selected. Show “Ab CHF 15 pro Monat” beside the action and explain shared sponsorship before payment. Keep “Spenden” visually distinct in the header for visitors making a one-time contribution. A memorial card links to the remembrance page and has no payment action.

## Prototype review

At 320, 390, 768 and 1440 px, test a long Greek name, an unknown age, a missing portrait, an animal with special needs and an empty result set. Check keyboard focus, touch targets, text contrast and filter restoration after visiting a profile. Ask a prospective supporter to find a cat, explain the monthly cost and locate the one-time donation option without prompting.

## Gallery controls

Keep “Katze suchen” visible. Offer Geschlecht, Alter, Besonderheiten and Standort together with “Sortieren nach”. Start with name and age as sort options in both directions. Keep unknown ages visible at the end of age sorting. On phones, put the controls in a sheet with a result count and an explicit apply button. Restore the query, filters, order and scroll position after opening a profile.

Place a heart button on the photo with a contrasting background, an accessible name specific to the cat and an explicit saved state. Selecting it as a visitor prompts sign-in and resumes the intended save. Keep the same state on the card, profile and “Mein Bereich → Favoriten”. Saving a cat never starts a sponsorship or grants timeline access.

## Mobile admin chat

Launch the installed PWA directly into chat for signed-in admins. Put “Zur Website” in the header and “Zum Adminbereich” in the public menu for staff. Offer the homepage, Über uns, Unsere Arbeit, Helfen, Aktuelles and Kontakt as separate editing targets. Use the same colours and familiar typography with a compact header, a visible draft status and a composer that stays above the phone keyboard. Keep the selected cat and location visible when editing. Use a single column for reviewing photos, wording and translations.

A volunteer attaches a photo from their phone and writes “Luna in Athen hat heute zum ersten Mal wieder gespielt. Bitte als Update für ihre Paten vorbereiten.” If there are two possible matches, show their portraits and locations. After selection, show the proposed update, audience, language and recipient count. The volunteer can correct it in chat, edit directly, preview as a sponsor and explicitly publish. Sending a chat message never publishes.

Test this journey one-handed with the keyboard open. Show upload progress, retry and confirmation. Make it easy to return to drafts and switch between the public website and admin workspace without losing work.


### Offline capture

While offline, keep the composer and camera or library picker available. Label a queued draft “Auf diesem Gerät gespeichert” only after the device confirms storage. Show queued files with size, progress, remove and retry controls. If storage is full, explain which files were not saved. On reconnect, sync the draft and show “Bereit zur Prüfung”. Keep publication a separate explicit action.

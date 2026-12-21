# KatzenHerz design system · 1.0

The [46 approved designs](screens/review.html) establish composition and emotional tone. [Open the library](library.html) for interactive examples, component contracts, screen links, swatches and contrast results. [Developer handoff](developer-handoff.md) covers implementation order and acceptance.

## What stays consistent

1. Lead discovery with an identifiable animal, a concrete observation from a caregiver and one way to help. Keep names and eyes visible. Put “CHF 15 pro Monat” beside the commitment. Distinguish shared sponsorship from adoption or exclusivity.
2. Use a little physical detail around memories. The gallery stack, crooked print, handwritten note and location stamp belong to a photo or story. Keep instructions, payment summaries, statuses and editorial decisions horizontal.
3. Give each area a distinct purpose within one brand. Public pages lead with photography. The supporter area leads with the animal and audience. The editor leads with the current task, its status and the next human decision.
4. Use direct, calm German in the familiar form. Examples include “Pirate kennenlernen”, “Privat fragen” and “Zur Vorschau”. Write a specific remedy for errors. Avoid guilt, urgency tricks, invented testimonials, unsupported impact claims and all-uppercase headings in every language.
5. The approved price is exactly CHF 15 per cat per month. A monthly form has no amount field. The independent single-donation flow can accept another amount. Keep gift totals and terms together.

## Token contract

[design-tokens.json](design-tokens.json) is the source. [design-tokens.css](design-tokens.css) is a generated, namespaced, reset-free export for handoff. The local JSON format uses CSS-ready string values grouped by role. A whole value in braces references another group and key. For example, button.bg resolves to action.primary and then palette.rose. Select semantic or component variables in views. Restrict raw palette values to token definitions. Version the contract when renaming keys.

Convert group.key to --kh-group-key. Numeric breakpoints are CSS pixels for build-time queries. Use them directly in media rules because runtime custom properties cannot set media conditions. Sizes in rem are based on a 16px browser default. Keep the root at 100%. The export also zeros interaction durations under reduced motion. Import fonts separately from the approved local files. The [build utility](build-design.mjs) resolves aliases, checks references and generates the visual index.

| Role | Token | Value | Use |
|---|---|---|---|
| Page | surface.canvas | #fffbf5 | Continuous cream paper |
| Raised | surface.raised | #ffffff | Fields, editor sheets, private entries |
| Feature | surface.feature | #f5e9d8 | Homepage, mission, offer and impact panels |
| Photo | surface.photo | #fffef9 | Warm print edge |
| Deck | surface.deck | #f8eedf | Front story card |
| Rear cards | surface.deck-left, surface.deck-right | #e5e9d9, #f3d9ce | Sage and blush depth |
| Gift | surface.gift | #f4e5cf | Printable personal card |
| Ink | text.primary, text.secondary | #293f34, #546157 | Main and supporting text |
| Action | action.primary, hover, pressed | #a3344c, #87223c, #711b33 | White text and symbols on solid backgrounds |
| Selection | surface.selected, border.selected | #fbeeea, #a3344c | Selected option with check or pressed state |
| Quiet | surface.private, surface.highlight | #edf1e8, #f7e5df | Lock label, soft illustrated circle |
| Lines | border.panel, border.divider | #e8dfd3, #deded2 | Decorative separation only |
| Controls | border.control, border.focus | #77776f, #086b9b | Identifiable outlines and keyboard ring |
| Success | status.success, success-bg | #245739, #edf1e8 | Confirmed result |
| Warning or offline | status.warning, warning-bg | #75460e, #fff0cc | Needs attention, locally queued |
| Error | status.error, error-bg | #922738, #ffedf0 | Blocking failure with remedy |
| Information | status.info, info-bg | #244c68, #e9f4fc | Pending, informative guidance |

The state colours, stronger field border, two-tone focus treatment and explicit subdued disabled surface are implementation refinements for states absent or inconsistent in the studies. Keep the reference palette for the main compositions. Do not copy accidental contrast or legibility issues. Use one rose primary per decision. On a rose surface use white text. On photography move copy to a solid surface or a tested opaque caption plate.

## Typography

Use local variable [Nunito](assets/fonts/Nunito.ttf) and [Caveat](assets/fonts/Caveat.ttf) with font-display swap. Preserve [Nunito licence](assets/fonts/Nunito-OFL.txt) and [Caveat licence](assets/fonts/Caveat-OFL.txt). Use system Georgia with Times New Roman and generic serif fallbacks for editorial headings. Allow platform line breaks to vary. No synthetic script bold or faux italics.

| Sample role | Token | Size at default scaling | Weight, leading and tracking |
|---|---|---|---|
| Homepage welcome | size.welcome | 44–78px fluid | Georgia 400, 1.06, −.045em |
| Gallery story | size.deck, size.deck-phone | 40–64px, 32–44px | Georgia 400, 1.04, −.045em |
| Public title | size.page, size.page-phone | 43–66px, 34–43px | Georgia 400, 1.06, −.045em |
| Account or admin | size.account | 38–54px, phone page scale | Georgia 400, 1.06, −.045em |
| Accent and cat name | size.accent | 1.22em of title | Caveat 600, 1, −.035em |
| Section | size.section | 27–40px | Georgia 400, 1.13, −.04em |
| Private entry | size.entry | 28px, phone 24px | Georgia 400, 1.13 |
| Print caption | size.caption | 22–32px | Caveat 600, 1 |
| Subheading | size.heading | 21px | Nunito 800, 1.4 |
| Lead and body | size.lead, size.body | 18px and 16px | Nunito 500, 1.55 |
| Action and input | size.body | 16px | Nunito 750 or 500, 1.5 |
| Metadata and help | size.label, size.small | 15px and 14px | Nunito 700 or 500, 1.5 |
| Dock only | size.dock | 12px | Nunito 750, 1.4 |

Keep paragraphs near 64ch. Use sentence case. Never clip descenders on handwritten names. Wrap long names, allow a second caption line, then reduce decoration. Use tabular figures for comparable currency totals. Keep CHF attached with nonbreaking spacing. Numeric examples in prose use German source copy. Format using the active locale. Render Greek accents in the display serif, retaining rose emphasis. Use a verified Greek-capable system sans fallback for body and a licensed embedded equivalent for server-generated PDFs. Verify accents, final sigma, names in mixed scripts and line heights before shipping.

## Rhythm and geometry

Space keys describe the pixel equivalent at default scaling. Prefer 4, 8, 12, 16, 24, 32, 48 and 64. Use 6 for label gaps, 10 for photo frames, 14 for phone entry padding, 18 between form groups, 22 between desktop gallery columns, 30 between rows and 42 or 68 for mobile or desktop narrative sections. Use the smallest spacing within a related group. Increase spacing at changes of topic. [Responsive rules](responsive-behaviour.md) specify grids and exceptions.

| Element | Geometry | Elevation |
|---|---|---|
| Photo print | 3px corners, 10px edge, caption below | shadow.print or shadow.pinned |
| Media and fields | 10px image, 12px field, 12px inner padding | No shadow |
| Choices and entries | 16px choice, 18px entry | Flat choice, shadow.entry |
| Sheet and story panel | 22px sheet, 24px hero, 16px mobile sheet padding | shadow.sheet or flat paper |
| Dialog | 26px corners, 26px padding, 18px on phone | Native top layer over surface.backdrop |
| Button or favourite | Full pill, circular icon target | Flat primary, shadow.floating over media |
| Gallery | 12px desktop card, 18px phone backing | shadow.deck |
| Dock | Full bleed with safe-area padding | shadow.dock |

Use local stacking contexts for album and card movement. Layer tokens order content, deck, controls, sticky rail, dock and toast. Native dialogs sit above all of them. Present dialog errors inside the dialog.

## Logo, imagery and icons

- Use the [complete original mark](assets/website/branding/logo.png) with aspect ratio intact. The approved desktop slot is 124 × 80px. Centre the artwork, trim only empty source margins and leave clear space around the lettering. The logo links home. Avoid recolouring, recreating or adding text to it.
- Select actual approved photos with visible personality, not stock substitutes. The [archive](assets/website/README.md) is research material. Confirm identity, location, photographer, consent, attribution and permitted audience per asset. Never transfer archive directories or historical sponsor information into a public build.
- Store focal X and Y as fractions and author alt text per use. Preserve eyes, ears and identifying characteristics across ratios. Use object-fit cover with a reviewed alternate crop when necessary. Photos of the same cat must keep the same record identity throughout checkout and account views. Avoid retouching medical features.
- Reserve width and height before loading. Offer responsive variants near 320, 480, 720, 960, 1280 and 1600px without upscaling. Prioritise the visible hero, lazy-load below-fold media and avoid downloading all originals. Use the workflow’s protected delivery for private assets. Use a poster, captions and transcript for clips.
- Use the existing outline SVG language from [gallery data](screens/gallery-data.js) and [shared icons](screens/core.js). Normalise to a 24-unit viewBox with 1.75 stroke, round caps and joins. Render 17px inline, 21px standard, 26px feature. Use currentColor. Reserve filled hearts for saved items. The stamp is ornamental. A lock must include audience text.

## Motion

Use the feedback token for 200ms colour and hover transitions, 260ms for replacing story copy, 300ms for a maximum 1.035 image zoom and 480ms for a deliberate deck turn. Default ease-out, deck cubic-bezier(.27,.58,.29,1). Animate transforms and opacity only for movement. Keep controls in place, cancel superseded animations and avoid autoplay, confetti, parallax or infinite pulses. Under reduced motion switch content immediately, remove lifts and zooms and keep announcement and selection semantics unchanged.


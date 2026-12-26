# Accessibility acceptance · WCAG 2.2 AA

This is the implementation target. The studies are visual references. Automated checks here cover specified colour pairs and catalogue consistency. Certification requires rendered component, page, content and manual journey tests.

## Contrast and non-colour cues

[Token pair results](library.html#contrast) show computed sRGB luminance ratios. Compare the unrounded value. Require at least 4.5:1 for normal text and 3:1 for large text and meaningful control boundaries, graphics and focus indicators. Use 4.5:1 for all tokenised body and heading colours including script. Do not rely on a shadow over arbitrary photographs. Test the actual composite or move text onto solid paper. Light separators are decorative only.

| Pair | Ratio | Decision |
|---|---|---|
| Pine on cream canvas | 10.98:1 | Default text |
| Secondary on canvas | 6.32:1 | Metadata, hints |
| Rose on feature beige | 5.56:1 | Links, names |
| White on rose | 6.66:1 | Primary action |
| Focus on feature beige | 4.89:1 | Keyboard outline |
| Control border on white | 4.51:1 | Input perimeter |

Underline inline links. Show selected options with a check or indicator, a labelled lock for private content, upload count plus text, and field-level errors that remain visible. Include a plain text equivalent of every amount, progress meter, status and cutoff. Verify forced colours with system outlines. Do not disable user colour preferences globally.

## Testable criteria

| Concern and WCAG references | Implementation and manual check |
|---|---|
| Structure · 1.3.1, 1.3.2, 2.4.1, 2.4.2, 2.4.6 | Unique localised page title and h1. Skip link reaches main. Use labelled header, navigation, main and footer. Distinguish duplicate nav landmarks. DOM order matches the meaningful visual sequence. Lists and tables retain semantics. |
| Photos and icons · 1.1.1, 1.4.5 | Describe the moment and identity if relevant. Example “Pirate legt den Kopf in Doras Hand.” Avoid duplicate alt in named links, mark decorative stamps and tape hidden. Logo link has an accessible home name. No critical text embedded in a bitmap. |
| Media · 1.2.1–1.2.5 | Caption speech and meaningful sound. Provide transcripts and audio description for visual information absent from audio, as applicable. A poster or transcript alone cannot replace required captions or audio description. Check keyboard controls, pause and seek. No autoplay. |
| Reflow · 1.3.4, 1.4.4, 1.4.10, 1.4.12 | Both orientations. Check 200% text size and 320px reflow. Apply 1.5 line spacing, 2em paragraph spacing, .12em letter spacing and .16em word spacing without loss. Include print captions, financial values and Greek. |
| Keyboard · 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 | Tab and Shift+Tab traverse each visible action once. No positive tabindex. Focus is visibly outlined and unobscured by bars, keyboard or overlays. Use 3px focus and 3px offset, plus a contrasting inner halo on photos. Modal contains focus while open and restores it on dismiss. After route changes focus the page heading or main. |
| Touch · 2.5.1–2.5.4, 2.5.7, 2.5.8 | Design target at least 44 × 44 CSS px for controls, including thumbnail buttons, chips and close. AA minimum 24 × 24 subject to exceptions. Provide buttons for all dragging. Activate on release. No motion-only actions. Accessible names contain visible text. |
| Forms · 1.3.5, 3.2.1, 3.2.2, 3.3.1–3.3.4, 3.3.7, 3.3.8 | Explicit labels, legends, autocomplete and optionality. Do not submit on focus or locale selection. Reuse earlier inputs when safe. Allow code paste, autofill, password managers and accessible recovery. No puzzles. Provide error summary links and field messages via aria-describedby and aria-invalid. Preserve prior valid values. |
| Status · 4.1.2, 4.1.3 | Use native buttons, checkboxes, select, progress and dialog first. Use aria-pressed for the heart and aria-current for active navigation. One polite region announces settled search counts, selected animal and confirmed actions. Mark busy regions. Avoid announcing every token or upload byte. Alert urgent blockers once. |
| Time and motion · 2.2.1, 2.2.2, 2.3.1 | No cycling deck or flashes. Respect reduced motion in CSS and JavaScript. Explain session and code expiry and offer extension or recovery where permitted. Do not make a toast the only way to retry, undo or read a payment result. |
| Language and help · 3.1.1, 3.1.2, 3.2.3, 3.2.4, 3.2.6 | Use de, de-CH, en or el at the root and lang=de for fallback blocks. Translate control names, errors and announcements. Keep menu order, help placement and consistent labels across screens. |

## Critical journey checks

- **Discover** — With touch gestures unavailable, change the featured animal, open it, return, filter by location and restore selection. Inactive cards are absent from keyboard and screen-reader navigation except their explicit selection controls. Saving a favourite does not move focus into unrelated UI.
- **Pay or give** — Read back animal, purpose, full amount and currency, term or cadence, cancellation and recipient before commitment. Allow corrections. Financial changes, invitation replacement, deletion and cancellation have explicit review. Provider returns announce pending, confirmed or failed once. Test code expiry without losing checkout intent.
- **Private** — Switch between animals and verify the heading, image alt, link destinations and permissions change together. Remove a saved item and place focus on the next entry or empty heading. Verify sign-out, browser back and unauthorised deep links with a screen reader.
- **Edit** — Use keyboard-only media selection. Announce attachment count and actionable errors. Review language changes, accessible alternatives, audience and recipient counts without dragging. Jump to the summary and back. A changed revision disables publish with a stated reason. Confirm the result and distinguish scheduled from delivered email.
- **Recover** — Simulate offline capture, storage failure, session mismatch and resumption. No hidden message announces private data on the lock screen. Pending uploads show progress and pause reasons. Test account change before any resume.

## Evidence required before release

Run an accessibility scanner on all screen families and on open dialogs, validation, loading, offline and failure states. Exercise keyboard-only Chrome and Firefox, Safari with VoiceOver on macOS and iPhone, NVDA with Firefox or Chrome on Windows, and TalkBack with Android Chrome. Include standalone installation, forced colours and reduced motion. Log route, fixture role, language, browser, assistive technology, viewport, steps, expected result and actual result. Resolve blocking issues and retest. Record any third-party payment accessibility constraints separately.


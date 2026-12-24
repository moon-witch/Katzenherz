# Fourth review · 22 December 2026

These comparisons use the same approved archive in a disposable local database, with the production build before and after the fourth review. The previous [deployed evidence](../navigation-review/deployed/README.md) remains the staging baseline. Local checkout shows simulation controls. No staging deployment or content changes accompanied this review.

[1280 × 800 before](before/home1280.png) · [1280 × 800 after](after/home1280.png)

| View | Chromium 1440 × 960 | WebKit 390 × 844 |
| --- | --- | --- |
| Home | [Before](before/home1440.png) · [After](after/home1440.png) | [Before](before/home390.png) · [After](after/home390.png) |
| General giving | [Before](before/give1440.png) · [After](after/give1440.png) | [Before](before/give390.png) · [After](after/give390.png) |
| Favourites | [Before](before/saved1440.png) · [After](after/saved1440.png) | [Before](before/saved390.png) · [After](after/saved390.png) |
| Language picker | [Before](before/language1440.png) · [After](after/language1440.png) | [Before](before/language390.png) · [After](after/language390.png) |
| Current projects | [Before](before/help1440.png) · [After](after/help1440.png) | [Before](before/help390.png) · [After](after/help390.png) |
| Direct project section | [Before](before/anchor1440.png) · [After](after/anchor1440.png) | [Before](before/anchor390.png) · [After](after/anchor390.png) |
| Direct named form | [Before](before/project1440.png) · [After](after/project1440.png) | [Before](before/project390.png) · [After](after/project390.png) |

## Findings and measurements

| Finding | Verified outcome |
| --- | --- |
| Rotated cards | At 1280 × 800 clearance increased from −10 to 22 px. At 1440 × 960 it increased from −5 to 23 px. The German campaign button had 23 and 52 px below it respectively. The 1151 × 800 gap was 25 px. |
| General giving | On desktop the title and form started at x=95 and x=749. They now both start at x=400 in a 640 px column. Both start at x=20 on the phone. The campaign selector, named checkout, payment review and retry paths remain available. |
| Short pages | The favourites gap fell from 340 to 0 px on desktop and from 189 to 0 px on the phone. Account, gift and sponsorship entry, donation and a sampled article reached the bottom or scrolled naturally. |
| Direct links | At 390 px the help heading moved from flush with the header to 16 px below. The local named form moved from 48 px behind the header to 20 px below. The local form has an additional simulation action. The outline and beneficiary remain visible. |
| Campaign headings | Help and both regional pages use the rose Caveat heading. Greek uses the display serif. Project titles retain their own styling. |
| Language selection | The desktop locale now has no inset shadow. The menu and footer show a check. Desktop primary navigation retains its current-section underline. |

## Coverage

- Chromium and WebKit exercised the featured cats, late font loading, hover, return to scroll zero and the four locales. The short desktop layout continues through 940 px height so it also fits immediately above 820 px. The smallest measured bottom clearance for the translated campaign action in the desktop matrix was 6 px.
- Checked the homepage, /katzen, /arbeit/chania, /arbeit/peristeri, /helfen, /aktionen, /aktionen/winter, /spenden, /anmelden, /mein-bereich/favoriten, /schenken, sponsorship entry and an archive story. Tested #arbeit, #aktionen, #ergebnisse, #donation and catalogue history. Direct and legacy archive loads opened the disclosure. Back restored a 1220 px scroll position. In a separate WebKit test, assigning #ergebnisse directly to the URL of an already open help page left extra space above the visible heading.
- Additional widths included 320, 640, 768, 1150, 1151, 1280 and 1920. A 640 × 400 viewport simulated the layout space at 200% zoom on a 1280 × 800 display. Keyboard navigation, reduced motion, narrow form controls and a 390 × 460 keyboard-sized viewport were checked. Browser zoom controls, physical keyboards, device installation and live payments were outside this local verification.

## Implementation

- Deck geometry lives in `src/lib/Deck.svelte` and the locale home page. Guest giving uses `src/lib/components/giving/Checkout.svelte`, `src/lib/giving.ts` and the locale donation route.
- The public shell uses `src/routes/+layout.svelte`, `src/routes/app.css`, `src/lib/components/common/SiteFooter.svelte` and `src/lib/navigation/scrollHeader.ts`. Campaign labels share a class in the help route and `src/lib/components/public/Association.svelte`.
- Regression coverage lives in `tests/browser/association.spec.ts` and `tests/browser/zz-journey.spec.ts`.

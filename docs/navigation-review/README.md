# Public navigation review · December 2026

These are local production-build captures from disposable databases. The catalogue uses the approved archive with 143 cats and 189 stories, including 26 historic appeals. All active projects in the screenshots are test fixtures. No shared editorial records were changed.

| Screen | Chromium 1440 × 960 | WebKit 390 × 844 |
| --- | --- | --- |
| Home opening | [Desktop](home1440.png) | [Phone](home390.png) |
| Regional work | [Desktop](work1440.png) | [Phone](work390.png) |
| Association footer | [Desktop](footer1440.png) | [Phone](footer390.png) |
| Language popover | [Desktop](language1440.png) | [Phone](language390.png) |
| Help without active projects | [Desktop](help-empty1440.png) | [Phone · Chromium](help-empty390.png) |
| One active project | [Desktop](help1440.png) | [Phone](help390.png) |
| Multiple projects with long Greek titles | [Desktop](help-multiple1440.png) | [Phone · Chromium](help-multiple390.png) |
| Past results from legacy link | [Desktop](results1440.png) | [Phone](results390.png) |
| Archive-only news | [Desktop](news1440.png) | [Phone](news390.png) |
| Installation ending | [Desktop](install1440.png) | [Phone](install390.png) |
| Catalogue opening | [Desktop](top1440.png) | [Phone](top390.png) |
| After scrolling to 1,350 px | [Desktop](down1440.png) | [Phone](down390.png) |
| Returning to 935 px | [Desktop](up1440.png) | [Phone](up390.png) |
| Filter open mid-list | [Desktop](filter1440.png) | [Phone](filter390.png) |

[Phone menu](menu390.png) · [Earlier deployed build](../staging-followup/deployed/README.md)

## Acceptance notes

- The logo goes home. Cats, news, help and association precede favourites, account and giving on desktop. The compact navigation keeps the four dock actions.
- Home links directly to the featured campaign. The regional work section links to Chania and Peristeri. The old work overview opens this section. Regional pages retain their sample cats and filtered catalogue links.
- Help combines open projects, ways to give and past results. The former campaign overview opens the projects section. Historic archive links expand the results disclosure. Detail pages retain the named donation form and explicit alternative.
- News labels the archive and preserves source attribution. The footer provides contact, installation and the local language picker. Transaction and account pages omit the appeal.
- The catalogue test measures header, search, toolbar and dock bounds in both engines, checks jitter, opens the filter mid-list, restores focus on cancellation and exercises page-two Back. Editor and supporter tests use synthetic credentials, Mailpit and simulated payment events.
- Public install copy is independent of administrator access. The authenticated editor launch and unauthenticated access checks remain in the browser suite.

## Browser checks

The populated catalogue returned 143 records. At 1,350 px down the controls met the top of the viewport. At 935 px on return they met the lower edge of the header at 68 px on the phone and 94 px on desktop. The 60 px phone dock remained at the bottom.

Chromium and WebKit covered Greek home, catalogue, help and installation at widths 320, 390, 640, 768, 1150, 1151, 1280 and 1440. The smaller 640 × 400 viewport represents the space available at 200% zoom on a 1280 × 800 display. At 390 × 460, keyboard traversal reached all four filters and both actions above the dock using Tab in Chromium and Option-Tab in WebKit. These checks simulated reduced space. Browser zoom controls were not exercised directly.

The screenshots use browser viewports. Physical installation, hardware passkeys, real phone keyboards, screen-reader speech and live payments were outside this local verification.

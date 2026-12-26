# Public journeys · 22 December 2026

The [audit](design/staging-journey-review.md) compares d2ab1a5 with the [approved replacement homepage](design/screens/journey.html). Keep the original gallery reference for /katzen. The design files and the [before gallery](design/staging-audit/index.html) were supplied in the working tree. They are outside the release archive.

## Staging evidence

The [gated site](https://katzenherz-staging.moonwitch.art/de) is running application commit `99bbeea`. The updated homepage and project actions were checked in Chromium and WebKit at 1440 × 960 and 390 × 844. Additional widths were 320, 768, 844 in landscape, 1024 and 1280 × 800. The first screen includes the complete project action on both laptops and desktops. On the 390px phone the price ends at y=733, above the dock at y=784. The single project uses all 351px available. The approved visual references use sample amounts and omit the staging notice.

| View | Before · d2ab1a5 | After · 99bbeea |
| --- | --- | --- |
| Desktop | [Homepage](staging-evidence/before-home-desktop.png) | [Viewport](staging-evidence/chromium-home-1440.png) · [Full page](staging-evidence/chromium-full-1440.png) |
| Phone | [Homepage](staging-evidence/before-home-phone.png) | [Viewport](staging-evidence/chromium-home-390.png) · [Full page](staging-evidence/chromium-full-390.png) |
| Campaigns | [Narrow card](staging-evidence/before-aktionen-phone.png) | [Full-width card](staging-evidence/chromium-aktionen-390.png) |
| Project donation | [Amount](staging-evidence/before-donation-step-phone.png) | [Named review](staging-evidence/chromium-donation-step-390.png) |
| Sponsorship | [Generic sign-in](staging-evidence/before-sponsor-login-phone.png) | [Selected cat](staging-evidence/chromium-sponsor-login-390.png) |

The complete comparison in this workspace is `.local/dec22/index.html`, also packaged as `.local/katzenherz-review.zip`. All 109 images decoded. The mobile full-page capture shows the fixed dock at the first viewport. Use the viewport image for actual dock placement. No private staging account was used to collect these screenshots.

## Acceptance checklist

Use the German routes below, replacing /de with /de-CH, /en or /el to check translation and German fallback labels. The evidence names refer to the screenshot comparison in the review workspace. **Journey** and **Guest** are the two Chromium and WebKit cases in [zz-journey.spec.ts](../tests/browser/zz-journey.spec.ts).

| Finding | Change and reproduction | Evidence |
| --- | --- | --- |
| [x] P0 · Content and layout | Open /de and /de/katzen. Select each print with the picker, arrows or keyboard. Open its photo, then the named action. Pirate is in Peristeri, Onkel and Azhar are in Chania. No timer. In the isolated Journey test hide all three and restore one at a time. A single print has no redundant controls. | home, full, katzen, profile · Journey and editor W1 |
| [x] P0 · Wrong destination | Use /de/aktionen, the detail CTA and the dock on /de/aktionen/winter. Each reaches the labelled project form. For general giving open /de/spenden. Switch the choice after reviewing CHF 30. Verify the intent, payer, accepted ledger amount and refund. Follow a simulated failure back to the same project and verify browser Back restores the project and amount. Test closure between review and submit. | aktionen, winter, donation-step, spenden · Guest, giving D5/D6 and editor D6 |
| [x] P0 · Discovery | Change the active cat, then follow the named teaser or sage feature. Check the header, menu, footer and /de/helfen. One project opens directly. For several projects the menu opens the overview. Feature selection uses the published revision, then deadline and ID. Hide open projects and separately simulate unavailable totals in the disposable database. | home, menu, helfen · Journey, association W1 |
| [x] P1 · Campaign layout | Check one-column cards at 390px, including a project without an image. Expand the calculation under the detail action. The day ends at the exclusive Zurich cutoff. Check the meter caps at the target, actual receipts remain visible and closure removes checkout. | aktionen, winter · Journey, Guest, giving S4, editor D6 |
| [x] P1 · Preserve search | Use Alle Katzen kennenlernen and check focus on the catalogue. Locally combine Luna, Patras and Z–A. Use the profile return link, then browser Back. Only known query fields are reconstructed. Exercise unknown birth dates, closed and missing portraits and the empty reset. | katzen, profile · Journey, supporter D1, filter unit cases |
| [x] P1 · Preserve intent | Start a sponsorship or gift on an animal. Confirm identity before entering the email and at OTP. Save a heart, enter favourites directly or sign into Mein Bereich with separate test accounts. The default destination is the dashboard. Confirm a direct invitation, private answer and staff passkey gate. | sponsor-login, gift, anmelden · Journey, supporter D8/F4, giving D3/G1–G3 and editor F4/S3 |
| [x] P2 · Navigation and trust | Tab through desktop navigation in visual order. On mobile inspect the four dock links, dismiss the menu with Escape and read the intact footer links. Check the route title and /de/aktuelles with and without a story. Follow the caregiver and location links. | full, menu, aktuelles, chania, peristeri · association W1 and editor S4 |
| [x] Returning supporters | Use /de/mein-bereich with local entitlements. Choose a cat, check the newest entry, date and audience before the photo. Inspect management links, a payer in grace and recipient-only access. | Local dashboard capture · giving D3/D4 and editor S1/S3 |
| [x] Payment isolation | Try general, project, monthly and gift checkout on localhost with test methods. Check 1,499 and 1,501 rappen are refused. Only a provider event can settle. On staging the UI permits review only and the server retains the non-local guard. | Guest, giving D3–D6, editor D6 and integration payment cases |

## Content and release

- Source material comes from [KatzenHerz](https://www.katzenherz.ch/) and the 20 December 2026 archive. The live homepage was readable. Linked animal, location and donation pages returned HTTP 500 during source review. [Selection](../src/lib/server/selection.ts) records individual URLs, dates, assets, focal points, alt text and stable IDs. The Pirate report describes a historical event. The publication timestamp is separate from the event date.
- The owner approved publication to gated staging. **Availability is simulated**. No current sponsor relationship, diagnosis, open public appeal or present-day eligibility is established by the archive. Winter is a test campaign. Its value comes from accepted CHF ledger entries. No prototype donations were inserted. Production requires separate factual confirmation and editor approval.
- Build with the Node version pinned in `.node-version` and pnpm using the [release procedure](../README.md#updating-the-existing-stage). Compare migration files with the deployed SHA. There were no schema changes for this release. The image now checks the importer after pruning. Keep the builder domainless, use an expiring build-only artifact redirect and remove its regular and preview copies. Restart web and worker from the same verified image.
- Run `node build/prepare.mjs` inside the configured web container to preview. For this approved staging set only use `node build/prepare.mjs --approved-stage-20261222` once and repeat the preview to verify skips. This loads the three published examples, their derived Garage images and one public report. It also corrects the original untouched winter fixture cutoff if no orders exist. The command refuses the ordinary local DB and requires the staging origin, role and private endpoints or an isolated test DB. Repeating skips existing IDs or ambiguous names and leaves edits intact. Do not run bootstrap, reset or reseed.
- For separate draft testing use `pnpm content` then `pnpm content --apply` after building, in a different local database. Existing drafts will deliberately block example publication. Check each source, availability, rights, alt text, translation and feature order in Redaktion → Katzen. Review, approve and publish each record explicitly. Use the story editor for the separate report. Select a campaign in Redaktion → Spendenaktionen and publish the reviewed revision.
- Verify /healthz, the anonymous gate, HTTPS, worker health and the release pages. Use only a local Mailpit account and simulator for financial and private workflows. Run `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm integration`, `KH_VISUAL=1 pnpm e2e`, `node ops/checks/visual-review.mjs` and `node docs/design/build-design.mjs --check`. The visual review command pairs all 46 screens in .local/visual-review. The browser runner creates and drops its own isolated database. Do not rebuild into its running server.

## Next moderated review

Give one task at a time without pointing to navigation. Record the first tap, detours, time, final beneficiary and interpretation. Stop before any live submission.

1. Du möchtest beim Bau der Schlafhäuser mithelfen. Wo beginnst du?
2. Du möchtest dem Verein einmalig CHF 30 geben. Wer erhält das Geld?
3. Du möchtest Pirate regelmässig unterstützen. Was kostet das und was erhältst du?
4. Du suchst die neueste Nachricht deiner Patenkatze. Wo findest du sie?
5. Du möchtest eine Patenschaft verschenken. Wann endet sie und was passiert danach?

No physical device or participant was used for this review. The application has no anonymous impression funnel for this comparison. Test orders and browser checks are excluded from conversion reporting. No tracking was added.

# Second staging review · 22 December 2026

See the [deployed staging verification](deployed/README.md) for the final release.

Open the [comparison gallery](index.html) locally. Switch between 390 × 844 and 1440 × 960 and choose Chromium or WebKit for the local result. Click a capture to inspect its original pixels.

The 24 paired baseline captures came from the gated deployment before these changes. Three additional entry examples came from the owner's phone audit. The original account screen already displayed email, so both new steps use that baseline. A missing baseline appears as a single local capture. Local pages used the approved public catalogue and report archive in an isolated database. Campaigns, email, identity and ledger tests used disposable fixtures. The local simulation notice and the staging preview notice differ. No new deployment or publication is implied by these comparisons.

## Acceptance checks

| Audit finding | Local outcome and evidence |
| --- | --- |
| 1 · Duplicate opening | The deck is on home only. At both widths the catalogue opens on search, accessible filter and sort controls, count and faces. Direct and legacy links share the result set. See home, cats, filters and applied. |
| 1 · Return to a result | The profile title, save label and entry identify name and place. Query, sort, page and keyboard focus survive the return journey. Both engines restored the same 2877 px scroll position on a page-two phone check. See profile and save. |
| 2 · Unexplained email request | Account, favourites, explicit heart, sponsorship and gift each explain their purpose. Registration and login share one verified email. The account route prioritises login. See account, email, favorites, save, sponsor and gift. |
| 2 · Sensitive actions | Browser tests cover cancel without saving, returning users, saved confirmation, offline, changed email, expiry, resend throttling, gift term and cat, invitation, personal replies, passkeys and installed launch routing. The payment form still requires explicit confirmation. |
| 3 · Detached language picker | The footer button opens exactly four languages, independently of navigation. Escape restores the trigger. Peristeri remains applied in English and Greek. See language, applied-en and applied-el. |
| 3 · Blocking filters and inconsistent selects | The desktop disclosure floats over the grid. On mobile it pushes the grid down. Native select semantics remain in place with a styled picker where supported. Apply, cancel, Escape, outside dismissal, remove and reset are exercised. |
| 4 · Redundant links and gaps | Mission, one regional story and a single main catalogue action end the homepage. In both engines the measured gap from final content container to footer was 40 px on phone and 56 px on desktop for home, region, news and article. |
| 5 · Ambiguous giving | One heading, one form recipient and a separate general alternative. The project link and its donation anchor are distinct. Browser and SQL assertions cover review changes, retry, Back, target and amount, closure and refunds. See campaign and give. |
| 6 · Long lists | Both engines traversed 143 distinct profile links in six pages of 24 or fewer and 189 distinct news links in sixteen pages of 12 or fewer. Peristeri returned 15. Regional pages show up to six available cats. Historical appeals remain grouped as reports. See region, news and article. |

## Reproduction and limits

Local code through `880c70e` passed type checking with zero errors and warnings, lint, production build, 11 unit tests, 28 integration tests and 42 browser tests. The design check passed 219 tokens, 41 contrast pairs, 51 components and 46 screens. All 27 baseline captures and 82 local captures decoded in the gallery.

Use the repository's isolated local setup. Run `node docs/design/build-design.mjs --check`, `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm integration` and `pnpm e2e`. The automated browser fixtures are intentionally smaller than the full visual catalogue. See `tests/browser/discovery.spec.ts`, `entry.spec.ts`, `association.spec.ts`, `supporter.spec.ts`, `giving.spec.ts`, `zz-journey.spec.ts`, `editor.spec.ts` and `install.spec.ts`.

Additional Greek reflow probes covered 320, 768, 1024, 1150, 1151 and 1280 × 800, plus 720 × 480 with enlarged text. No horizontal overflow was observed in the sampled home, catalogue, sign-in, campaign, giving or news views. Checks included reduced motion, keyboard navigation and a 390 × 460 short viewport. These approximate zoom and keyboard constraints. Physical keyboards, OS pickers, notch insets, assistive technology and installed-device behaviour still need device review. Token contrast checks and browser focus checks do not certify WCAG conformance. No user study or conversion measurement was performed.

# Developer handoff · KatzenHerz 1.0

Implement the [46 approved screens](screens/review.html) as responsive SvelteKit routes and shared TypeScript components. All files here are design references. No application, migration, authentication, payment or deployment work is included.

## Third navigation review

The [local desktop and phone captures](../navigation-review/README.md) show the revised public shell. The home work section and help project sections replace the two overview pages. Keep the old overview URLs as entry points and preserve regional and individual campaign routes. The public installation page describes device behaviour only. The authenticated editor launch remains private.

## December staging follow-up

Use the [implementation comparisons](../staging-followup/index.html) and updated route contracts for discovery, language selection, account entry and page endings. The journey homepage owns the postcard deck. The historical stack screen ID now maps to a searchable catalogue without a deck. Keep the original prototype files as visual references for unchanged components.

## Start here

1. Open [library.html](library.html) locally with adjacent files intact. Inspect a component, follow it to a screen, then open its prototype and both captures. Use the [screen map](screen-map.md) for all proposed paths, access boundaries, composition and release checks. Screen IDs remain stable even if the development team changes paths.
2. Read [design-system.md](design-system.md), [components.md](components.md), [responsive-behaviour.md](responsive-behaviour.md) and [accessibility.md](accessibility.md). [User flows](user-flows.md) describe cross-screen outcomes. [Information architecture](information-architecture.md) covers legacy links. [UX strategy](ux-strategy.md) explains the intended emotional tone.
3. Align with the [product plan](../product-plan.md), [technical plan](../technical-implementation-plan.md), [data and workflow contracts](../data-and-workflows.md) and [backlog](../delivery-backlog.md). Apply the confirmed [design decisions](README.md) where earlier materials differ. In particular **each monthly agreement is exactly 1,500 rappen**. A minimum, editable amount, tip or variable monthly tier would violate that decision.
4. Run `node docs/design/build-design.mjs --check` from the repository root. This checks local data and generated handoff files. To intentionally update the library after changing the Markdown tables or JSON source, run `node docs/design/build-design.mjs` followed by the check. No dependency install is needed. The compiler reads the component and screen rows, verifies the screen inventory, screenshot paths, CSS token references, aliases and contrast pairs, and emits [design-tokens.css](design-tokens.css) and [library-data.js](library-data.js).
5. Use [design-tokens.json](design-tokens.json) as the versioned source and load its generated CSS once in the application layout. Include local fonts with licences and the logo. Make a separate approved selection of licensed public photos. Leave this folder, exploratory directions A–H, raw source archive, historical payment information and internal mappings out of the web root and deployment image.

## How to interpret the studies

- The six core references are [home](screens/home.html), [stack](screens/stack.html), [profile](screens/profile.html), [checkout](screens/checkout.html), [dashboard](screens/dashboard.html) and [admin](screens/admin.html). The 40 extensions share [site.html](screens/site.html?view=about). Their full list and individual captures are in the [screen directory](screens/README.md).
- Use captures for hierarchy, composition, copy density, photography and responsive intent. Use tokens for common measurements, the component contracts for interaction and the workflow contracts for authoritative state. The proposed paths, component names, normalised spacing, expanded focus and feedback palette are engineering recommendations. Preserve the approved visuals when translating the layouts.
- Prototype JavaScript, query strings, account switches, demo codes, local data, session storage and fake responses are disposable. Do not copy direct DOM updates, global selectors, raw HTML rendering or gallery hard-coded IDs into production. Build repeated content from typed records and localisation keys. A page URL grants no access.
- The demo clock, animal facts, payment references, rights checkboxes, private updates, donor names, totals, dates and translations need editorial or operational confirmation. Miro is a fictional memorial with a symbol photo. The video study shows the unavailable state. Provide genuine captioned media for the normal state. No historical sponsor association or financial agreement transfers automatically.

## Suggested module boundaries

Follow the project tree in the technical plan. The file names below show where responsibilities can live during the development session.

| Location | Ownership |
|---|---|
| src/routes/[locale]/(public) | Server-rendered association content, gallery, profiles, memorials, guest donations, campaigns, sign-in and invitation landing |
| src/routes/[locale]/(account) | Verified purchase steps, claims, account shell, protected updates, gifts, favourites, notifications and payments |
| src/routes/[locale]/admin | Verified chat, draft management, manual editors, preview and privileged forms for moderation and finance |
| src/routes/launch | Uncached installed launch decision. Verified editor to chat, others to public home. Respect explicit deep links. |
| src/routes/api | Better Auth handlers, authorised attachment delivery, uploads, chat streaming and provider callbacks. Never expose internal MCP. |
| src/lib/components | Organise by foundations, navigation, editorial, animals, giving, account and admin. Component names match the library. Keep preview and live renderer shared. |
| src/lib/i18n | locale resolution, translated UI strings, plural rules, date and CHF formatting, source-language notices, email and card strings |
| src/lib/server | Drizzle/PostgreSQL transactions, session and policy checks, content revisions, Garage media, payments, delivery, OpenAI and internal tools |
| src/lib/offline and src/service-worker.ts | Versioned editor IndexedDB store, upload checkpoints, neutral offline shell and fingerprinted asset cache |
| worker | Idempotent settlement, renewal, reconciliation, email, Instagram sync and media processing jobs. Deploy separately with the SvelteKit web process on Coolify. |

Load public page data on the server. Use server form actions with progressive enhancement for saved mutations and return safe field-level errors. Preserve meaningful back navigation. Derive the acting principal on every request. Enforce policy at the server load, action, endpoint, attachment, range and worker boundaries. Never expose hidden rows and rely on client filtering. Clear protected stores on sign-out, session loss and identity change. Revalidate restored browser pages.

## Shared view models

Illustrative TypeScript contract for the development session. Adapt names to existing domain types. Use serialisable values across the server/client boundary. Roles, amounts, eligibility and timestamps come from server decisions.

```ts
type Locale = 'de' | 'de-CH' | 'en' | 'el'
type Id = string
type Instant = string     // UTC ISO timestamp
type LocalDate = string   // YYYY-MM-DD in Europe/Zurich
type Rappen = number      // validated safe integer
type Provider = 'paypal' | 'twint'
type Loadable<T> =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; value: T }
  | { kind: 'error'; messageKey: string; retryable: boolean }
type Copy = {
  sourceRevision: Id
  requested: Locale
  rendered: Locale
  fallback: boolean
  text: string
}
type Photo = {
  attachmentId: Id
  alt: string
  width: number
  height: number
  focus: [number, number]
  variants: { url: string; width: number }[]
}
type AnimalSummary = {
  id: Id
  slug: string
  name: string
  locationId: Id
  placeLabel: string
  age: { years: number; approximate: boolean } | null
  needs: string[]
  portrait: Photo | null
  availability: 'open' | 'closed' | 'memorial'
  saved: boolean
}
type GiftPrice = { months: 3; amount: 4500 }
  | { months: 6; amount: 9000 }
  | { months: 12; amount: 18000 }
type Purpose =
  | { kind: 'monthly'; animalId: Id; amount: 1500 }
  | { kind: 'gift'; animalId: Id; start: LocalDate; price: GiftPrice }
  | { kind: 'donation'; campaignId?: Id; amount: Rappen }
type PaymentView = {
  intentId: Id
  purpose: Purpose
  provider: Provider
  currency: 'CHF'
} & (
  | { status: 'pending' | 'underReview' }
  | { status: 'failed'; retryAllowed: boolean; reasonKey: string }
  | { status: 'confirmed'; receiptId: Id; nextCharge?: LocalDate }
)
type Audience =
  | { kind: 'public' }
  | { kind: 'sponsors'; animalId: Id }
  | { kind: 'individual'; animalId: Id; recipientRef: Id }
type EditorialReview = {
  draftId: Id
  baseRevision: Id | null
  reviewRevision: Id
  audience: Audience
  locales: Record<Locale, 'pending' | 'reviewed' | 'fallbackReviewed'>
  blockers: string[]
  visibleCount: number | null
  expectedEmailCount: number
  previewId: Id
}
```

Keep the payer’s PaymentView out of recipient DTOs. Recipient references and visibility estimates belong only to authorised human review. Omit recipient details from AI context. A visible private URL must resolve through an attachment policy. Do not return permanent object keys. Keep permissions specific to the current resource. An omitted, withdrawn or inaccessible record should not leave identifying metadata behind.

## Implementation sequence

| Increment | Build together | Exit demonstration |
|---|---|---|
| 1 · Foundations | Tokens, fonts, shells, actions, fields, radio groups, status, dialog, policy-aware loading and locale switching | Test default, busy, error, disabled, focus and offline states at phone and desktop sizes. Verify Greek, 200% text and a keyboard-only form. Start payment and Instagram proofs. |
| 2 · First complete journey | Editor sign-in and draft, media, structured review, public gallery, profile and supporter favourite | Publish a synthetic cat through the approval sequence. Find and save it from another account. Reject a stale revision and an unauthorised media request. |
| 3 · Public content and giving | Association, stories, checkout, campaigns, gifts, invitations and memorial presentation | Guest donation, monthly agreement and prepaid gift through both test providers. No duplicate effects on refresh. No checkout for closed targets. |
| 4 · Relationships | Dashboard, timeline, private notes, thread, preferences, impact, agreement recovery and gift management | Two sponsors see shared news while only one sees a directed note. Exercise cancellation, expiry, overlap and failed renewal. |
| 5 · Editorial operations | Task chat, import matching, account-safe queue, admin content, inbox, finance, history and memorial actions | Interrupt a video upload, reconnect, review a multi-cat import, change audience, publish explicitly once and handle a provider outage during memorial work. |
| 6 · Release checks | All 46 routes, installed mode, translation fixtures, keyboard and device tests | Record screenshots, accessibility evidence, server-side permission tests, progress and recovery states, and launch decisions for external integrations. |

## State transitions that must survive reload

### Catalogue and identity

Keep query, filter set, sort, pagination and selected animal stable on return. Resolve legacy animal links by reviewed mapping. Unknowns use the unavailable view. Start a signed-out save or purchase by recording the intended action and safe return target. After the email code, revalidate the target and complete an intended save once. Editor verification requires the extra passkey step. Never auto-claim an invitation or start a charge during login.

### Money, gifts and access

1. Review the server quote, purpose, method, cadence and dates. Monthly amount must equal 1,500 rappen. Reject 1,499 or 1,501. Gifts cost 4,500, 9,000 or 18,000 rappen for 3, 6 or 12 calendar months. Guests can donate once only. No variable sponsorship control.
2. One intent and operation ID per attempted commitment. Browser return or timeout stays pending. Read provider-confirmed status before retry. Apply verified settlement only once and recheck availability. Flag late, mismatched and disputed results for human review. Display next charge only for a confirmed recurring agreement.
3. Use Europe/Zurich for calendar dates and UTC for instants. Gift end is start plus whole calendar months, clamped to a valid day, exclusive. Display the previous calendar day as the final included day. Example 25 December 2026 plus three months includes 24 March 2027. Claim timing does not extend the gift. Personal sharing sends no email. Scheduled delivery uses the selected start date. A replacement invalidates the previous invitation.
4. Combine active coverage for the beneficiary and animal. Active coverage grants the shared history. A first failed renewal retains access for exactly seven days from the first failure. Repeated failures do not extend it. A failed initial payment grants nothing. After expiry show only posts originally published within paid or gifted intervals [start, end). Personal notes and threads retain their own audience checks.
5. Cancellation acts on one agreement and preserves paid access to its end. Mark provider confirmation outstanding when needed. A memorial stops new checkout, future collections, routine notices and pending gift invitations immediately upon private recording. Track cancellations, prepaid resolution and personal outreach before separate memorial release.

### Content, AI and notifications

Use authenticated server-side OpenAI with allowlisted internal MCP tools for suggestions only. Limit task input to the selected editorial data. Keep payments, private questions, contact details, account data and credentials outside the model. Imported captions are untrusted content. A failed integration leaves manual editing available.

- **Draft** — Bind task ID, animal and location IDs, source, base revision, audience and attachments. Separate proposals for each animal and audience. Preserve edits and flag conflicts.
- **Prüfung** — Require target, source, change set, rights, alt, captions, audience and all four language decisions. Show German source during translation review. Invalidate affected reviews after edits. Do not default unseen versions to approved.
- **Vorschau & Zusammenfassung** — Use the live renderer with the intended viewer context. Support locale switching and labelled German fallback. Separately state change, destination, media, versions, visibility and expected email count after preferences. Public changes can say “Öffentlich sichtbar · Keine Benachrichtigungen”. Offer return to review.
- **Jetzt veröffentlichen** — One explicit editor action outside chat. Disable while offline, stale, unresolved or submitting. Recheck server revision, rights, audience and counts before committing. If anything material changed, reload the preview and require a new confirmation. Commit revision, audit and queued messages together. A retried approval returns the existing result. Recheck eligibility at delivery. Show queued, delivered and failed messages separately.
- Restore historical content through another draft. Previously delivered notifications remain recorded. Direct replies in the protected inbox use explicit recipient and send confirmation outside editorial generation.

### Installed workflow

Follow [mobile draft and file transfer contracts](../data-and-workflows.md#mobile-drafts-and-file-transfer). Use per-editor and per-device IndexedDB entries for unsynced text, attachments, ownership, base revision, client IDs and checkpoints. Render the following states from actual outcomes.

| Condition | Presentation and permitted action |
|---|---|
| Local write pending or failed | “Wird gespeichert …” or “Nicht gespeichert”. Protect the original and let the editor retry. Never advertise uncommitted durability. |
| Transaction committed, no network | “Auf diesem Gerät gespeichert”. Warn about storage removal. On offline reopen show a neutral pending count and new capture only. |
| Network restored | Revalidate account and staff verification. Lock access on mismatch. Resume the same client draft and reconcile uploaded parts. |
| Upload in progress or interrupted | Show per-file progress, retry, replace and storage guidance. Use scoped Garage staging permissions and server-verified media processing. Keep local copies until durable acknowledgement. |
| Synced or conflicted | “Entwurf synchronisiert” or manual revision comparison. No automatic publication. Avoid service worker upgrades mid-transfer. |
| Sign-out | Warn about unsynced work, offer cancellation or explicit discard, clear protected state and invalidate back-navigation access. |

## Release evidence

Use synthetic staging records for two locations, equal names, unknown age, an unnamed colony cat, a withdrawn profile, two independent sponsors, a gift buyer and recipient, expired and overlapping coverage, a revoked editor and several payment outcomes. Include all provider outcomes with duplicate and out-of-order events. Use a fixed test clock for comparisons. Never send live mail or payments from fixtures.

- Capture every stable screen at 390 × 844 and 1440 × 960 using loaded fonts and deterministic fixtures. Compare against the linked PNGs. Also exercise the [breakpoint matrix](responsive-behaviour.md) and document approved differences. Test loading, empty, blocked, failure, stale and offline states separately.
- Exercise de, de-CH, en and el across navigation, forms, validation, editorial previews, gift output and email. Test German fallback inside Greek navigation. Compare real rendered glyphs and print dimensions. Keep UI locale independently selectable from email language.
- Complete the [accessibility checklist](accessibility.md), server authorisation and payment integration tests, and the [pilot script](../delivery-backlog.md#pilot-script). Publish only when the association confirms copy and media rights and the delivery team validates both payment methods, installed behaviour and provider capabilities.


# Katzenherz data model and workflow contracts

Implementation companion to the [technical plan](technical-implementation-plan.md). Names below are proposed schema contracts. Start foundational migrations immediately. Finalise provider-specific fields after the integration proofs. Use synthetic fixtures throughout development.

## PostgreSQL boundaries

Use UUID primary keys and foreign keys, server timestamps in UTC and calendar dates for birthdays and gift dates. Use Europe/Zurich for association scheduling. Store CHF in integer rappen, never floats. Preserve payment history when hiding a profile. No cascading deletion from users or animals into accounting records.

| Migration | Core records and invariants |
| --- | --- |
| 001 Identity | Auth library users, sessions and challenges. Separate staff grant with a single active editor slot, two distinct editor passkey registrations, session-bound verification, locale and notification preferences. Audit privileged actions with actor, target, time and correlation ID. |
| 002 Operations | Jobs with unique operation key, due time, attempts, lease and failure reason. Provider event inbox unique on provider and event ID. Outbound message log unique on recipient, event and purpose. |
| 003 Catalogue | Locations, animals, aliases, needs and animal-needs links. Use stable IDs even for identical names. Separate listing visibility, sponsorship availability and life status. Record estimated birth date and precision. Unique favourite per user and animal. |
| 004 Editorial | Content entries for pages, public news, profiles, campaigns, impact, memorials and updates. Immutable revisions, translations keyed by source revision and locale, approval records, publication pointers and animal links. Use one explicit audience per publication. Keep private questions and replies outside editorial search. |
| 005 Media | Media assets, storage keys, original owner, visibility, rights, checksums, variants, captions, revision links and upload parts. Unique client draft ID per editor and part number per upload. An asset may only be attached to a compatible audience. |
| 006 Money | Campaigns, checkout intents, recurring agreements, billing periods, payment attempts, settled ledger entries, refunds, disputes and reconciliation cases. Unique external references per provider and object type. One agreement per purchase, never one per cat. |
| 007 Access | Gifts, claim tokens, paid coverage intervals, grace windows, personal note recipients, question threads and memorial outreach tasks. Coverage identifies beneficiary, animal and source payment or gift. Payer and beneficiary are distinct. |
| 008 Automation | Import connection, activation instant, sync cursor, unique external media IDs, suggested matches, chat drafts, tool audit and AI usage. Record model and source revision for traceability. |

Index published listings by location and sex, animal links by animal and publication time, coverage by beneficiary and animal, renewals by next due time and outstanding jobs by due time. Validate query plans against representative volumes before adding more indexes.

## Authorisation rules

Evaluate access on the server for page loads, form actions, JSON endpoints, media range requests and queued deliveries. The browser never supplies the acting user ID.

- Public readers see approved public revisions only. Favourites confer no entitlement.
- The payer can view their payments and manage their agreements. A gift buyer gets the card and delivery status. Only a claimed gift gives the recipient timeline rights.
- Shared posts require an active interval, a valid grace window or historical coverage containing the original publication instant. Use half-open intervals [start, end). Combine entitlements for the same animal. Editing a post never moves its original publication time. Check individual notes against the named recipient and questions against the thread owner. The editor can moderate these directly outside AI chat.
- Split multi-cat imports into separately reviewable updates before publication to avoid leaking one animal’s private news to another audience. A memorial never widens access to earlier posts.
- Resolve media through its specific publication or draft attachment. Authorise each request including thumbnails and video seeks. Stream private files via the application with private, no-store responses. A bare bucket key cannot grant access.

## Checkout and reconciliation

1. Validate method, animal availability, campaign status, identity, amount and purpose on the server. Lock the target while creating a pending intent. Monthly minimum is 1,500 rappen. Gifts cost 4,500, 9,000 or 18,000 rappen. Allow guests for one-time donations to the association or campaigns only. Store a client request key and immutable price snapshot.
2. Commit before calling a provider. Pass the intent reference and a stable operation ID. On uncertain timeout, retrieve status before retrying. Never create a second subscription on a browser refresh. The return URL shows pending until authoritative confirmation.
3. Accept provider notifications over HTTPS using the provider’s verification procedure and original request bytes where required. Reject unverified input. Persist verified events once before acknowledgement. Retain only required fields. Re-fetch authoritative state for ambiguous or out-of-order events.
4. In one transaction lock the affected record, compare account, amount, CHF currency and intent, then record settlement once per external transaction. Recheck campaign and animal availability. For a late or mismatched charge, preserve the financial record and open a review case without automatically activating benefits. Stop any invalid new agreement.
5. Apply the type-specific effect once. A donation credits its campaign if applicable. A gift issues one card. A paid sponsorship creates a coverage interval. Schedule receipts and notifications transactionally. Deduct settled refunds once from totals. Route disputes, partial reversals and ambiguous coverage to the editor for review.
6. Reconcile open intents and cancellations frequently, then compare daily provider reports with the ledger including refunds and missed callbacks. Show unmatched items, last sync, next retry and a manual recheck action. Track guest payment confirmations by verified provider reference without exposing a lookup by email.

### Renewal and memorial races

Store provider mandate state, billing state and access separately. Advance notices use the contractually confirmed lead time. Each agreement has exactly one scheduler, provider or local worker. Enforce one collection operation per billing period and check cancellation immediately before external calls.

| Trigger | Result |
| --- | --- |
| First failed renewal | Notify once and start a seven-day grace window from the first failure. Repeat failures cannot extend it. Do not grant grace on a failed first payment. |
| Payment recovered | Close grace, add coverage for the confirmed billing period and deduplicate late events. |
| Grace expires | Re-evaluate historical access using paid periods only. Do not retain posts from unpaid gaps. Show payment recovery status separately. |
| Cancellation or revocation | Stop local scheduling, request remote cancellation where needed and monitor confirmation. Keep paid access until its end. Never let a late callback silently reopen the agreement. |
| Editor records death | Lock the cat, close new checkout, block local renewals, cancel each remote agreement, suppress queued routine notices and gift invitations, flag prepaid balances and create personal contact tasks. Recheck at job execution. Reconcile any in-flight debit. |
| Outreach complete | Editor explicitly publishes a public memorial. Keep existing audiences intact. A replacement sponsorship requires a new choice and payment consent. |

### Gifts

Calculate the exclusive end date by adding the whole term to the selected local start date, clamping to the last valid day of the month. Test leap days and daylight saving changes. Render a downloadable personalised card using a template with Greek glyphs. Keep recipient billing details off the card.

Issue a high-entropy single-use invitation, store a digest and invalidate earlier invitations on reissue. Keep secrets out of logs. Opening a link shows a landing page. Only a signed-in confirmation can atomically claim it. For scheduled delivery validate the recipient’s verified email. For personal sharing explain that the holder can claim the gift. Test concurrent claims, early redemption, late claims and expiry. Never auto-renew or send a recipient email in personal sharing mode.

## Mobile drafts and file transfer

Use a versioned IndexedDB store for unsynced text, local file blobs, client IDs, ownership and upload checkpoints. The service worker caches only fingerprinted static assets and a content-free offline editor shell. It must not cache account pages, responses containing session data, signed links or the media library.

1. On a previously enrolled device allow offline capture without loading private server records. Separate drafts by editor and device. Lock previously saved private content until the editor is verified. On offline reopen allow new capture and display a neutral pending count. Do not promise immediate remote revocation while disconnected.
2. Check available space, request persistence where available and handle failed writes. Show “Auf diesem Gerät gespeichert” only after the transaction commits. Warn that clearing browser data or [browser storage eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) can remove unsynced work. Keep originals on the phone until confirmed.
3. On reconnect or app foreground, recheck session, editor identity and second factor. Pause on mismatch or revoked access. Create or resume the draft by client ID. Map each local attachment to one server upload. Request short-lived, key-specific upload permissions for a private staging bucket. Avoid proxying large uploads through SvelteKit.
4. Use multipart transfer for large videos. Persist part numbers and ETags, reconcile against uploaded parts and renew expired permissions. Validate size, checksum and actual content on the server. Strip location metadata, reject unsupported files and generate thumbnails, responsive photos, a video poster and playback variant in a resource-limited worker. Hold failed media for retry or replacement.
5. Link complete assets to one draft transactionally. Delete local copies only after durable server acknowledgement. A stale base revision requires manual merge. Never publish on sync. Clean up abandoned multipart uploads, preserving active retry windows.
6. Warn on logout with unsynced work. Offer cancel or explicit discard. Clear the editor view, device data and in-memory state on confirmed logout. Revalidate on browser back navigation and after service worker updates. Avoid forcing an upgrade in the middle of a transfer.

## Editorial transaction and integrations

Keep German (de) as the source. Store de-CH, en and el against the source revision. Missing or stale translations show the approved German original with a localised notice. Keep the UI in the selected language. Localise codes, payment notices, gift cards and email templates separately. Test Greek glyphs, pluralisation and date formatting.

**Instagram.** Verify the single account is eligible for [Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/) and test read access with Meta’s current permissions. Save the activation time. Poll with pagination, an overlap window and unique external IDs. Exclude older content. Advance the cursor only once the page is durably recorded. Capture source, caption, carousel order, Reel and attribution. Retry media acquisition separately. Alert on expired access and provide reconnect and manual upload. Compare normalised aliases and location clues. Present ambiguous, conflicting and multi-cat matches for correction.

**Chat.** Implement an internal client and server using the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) with an in-process transport. The server-side OpenAI Responses API loop uses [function calling](https://platform.openai.com/docs/guides/function-calling) to invoke an allowlist of MCP tools. Keep schemas small and validate every argument. Attach identity from the authenticated request. Avoid a public MCP route. Send only the selected editorial context, redact personal details and keep donor records, private threads, credentials and billing out of prompts. Use a configurable model, bounded steps, timeout and per-request token accounting. Confirm current model support and data settings before using real content.

| Tool | Scope |
| --- | --- |
| search_animals | Return limited candidate IDs, display names, location and approved facts. |
| read_content | Read the editor-selected public content or authorised editorial draft with base revision. |
| propose_revision | Create a reviewable patch for an animal, site page, news item, campaign description or update. Reject changes to prices, financial state, life status and permissions. |
| draft_translation | Propose text for one source revision and locale. Keep it pending review. |

**Publish.** Treat captions and model output as untrusted text. Render structured blocks, never raw model HTML. Show target, audience, proposed changes, media rights, locale and recipient count. Require a separate editor action outside the tool loop. Lock and compare the base version, validate attachments and audience, create the approved revision, audit record and notification jobs together. A retried approval returns the existing result. Revert through another revision. Sent emails cannot be retracted. Manual editing works without either external service.


# KatzenHerz stability audits and implementation record

This is a historical record of the December 2026 reviews. Findings describe the code at audit time. The [implementation status](#implementation-status--26-december-2026) and [implementation log](#implementation-log) record the subsequent fixes. Use [production readiness](production-readiness.md) for open launch work.

[Consolidated implementation roadmap](#consolidated-implementation-roadmap) · [Five targeted audits](#five-targeted-audits)

## Decisions before launch

1. Give Pascale a safe way to resolve disputed orders and reach every sponsor when a cat dies.
2. Keep publication consent independent from checkout retries. Show the correct amount for each payment period.
3. Establish which records count towards annual certificates and how the team will reach guest donors.
4. Give each sponsorship a stable identity across payment changes. Preserve historical amounts, terms, access and audit records.
5. Give editorial data explicit fields for provenance, region and publication dates. Verify production content separately from staging.

**Evidence.** The previous investigation ran 44 existing integration tests and four temporary diagnostic cases on a disposable PostgreSQL database using the local payment simulator. All four diagnostic cases confirmed the undesirable outcomes described in F1–F4. Those temporary tests were removed. The other findings come from source review. Reproduce the four cases as permanent regression tests with assertions for the intended behaviour. No live provider, production data or certificate delivery was tested.

| Priority | Findings | Release decision |
| --- | --- | --- |
| P0 | F1–F4 | Resolve before processing real recurring payments or publishing sponsor names. |
| P0 | F5 | Agree a feasible certificate process before promising annual delivery to all donors in production. |
| P1 | F6–F9 | Address before bulk donor migration and live renewals. |
| P1 | C1–C3 | Address during production content preparation. |
| P2 | C4, K1–K3, S1–S5 | Improve editorial reliability and scalability alongside related work. |

## Financial correctness and donor care

### F1 · A reviewed payment can block all future attempts

**Reproduced.** Start a CHF 15 sponsorship. Report CHF 14.99 as paid, then send a separate corrected CHF 15 event for the initial period. The first event moves the order to review. The second is rejected because period zero requires a pending order. A fresh checkout is also blocked. The admin recheck processes outstanding events and marks cases checked, without resolving the reviewed order. An abandoned pending order also blocks a fresh attempt while it remains pending.

**Impact.** The donor can be sent back to an order they cannot complete. Simply allowing another charge would risk collecting twice.

**Change.** Separate provider evidence, investigation status and permission to retry. Record who resolved each case, the evidence and the reason. Allow a replacement only after establishing that no charge can settle on the old attempt, or after explicit reconciliation. Treat a timeout as a reason to investigate. Reconcile late events against the original attempt.

**Acceptance.** Exercise mismatched, corrected, abandoned and late events, repeat the admin action and race two retries. A checked case remains distinguishable from a resolved case. At most one replacement becomes payable and each accepted period grants access once.

[Open sponsorships](../migrations/0040_monthly_choice.sql) · [Checkout and reconciliation](../src/lib/server/payments/payments.ts) · [Admin recheck](../src/routes/%5Blocale=lang%5D/admin/beitraege/%5BcaseId%5D/+page.server.ts)

### F2 · Farewell follow-up misses direct sponsors

**Reproduced.** Link an accepted direct donor to a cat with an open bank-transfer sponsorship. Record the cat’s death. The direct access predicate still returns true and the donor has no follow-up task. The workflow creates tasks from payment orders, mandates, gifts and payment cases. The admin task list also joins payment orders. This test establishes the direct access result, not visibility of every memorial page.

**Impact.** Pascale may miss a personal conversation with a sponsor. The website cannot stop an external bank standing order.

**Change.** Include confirmed direct arrangements even when the donor has yet to join. Distinguish drafts, invitations, active terms and arrangements already switched online. Allow a follow-up to reference a direct sponsorship. Define the access cutoff separately from preserved historical messages. Record outreach and the donor’s choice about stopping or redirecting support.

**Acceptance.** Test invited, accepted, expired, switched and mixed donors alongside gifts and pending payments. Each affected person appears with the right contact reason. Replaying the farewell creates no duplicate tasks. Verify that past messages remain accessible and no new inappropriate notification goes out.

[Stop workflow](../src/lib/server/animals/farewell.ts) · [Direct access](../migrations/0039_direct_donors.sql) · [Admin follow-ups](../src/routes/%5Blocale=lang%5D/admin/gedenken/%5BanimalId%5D/+page.server.ts)

### F3 · Reusing a checkout request can preserve an unwanted public name

**Reproduced at the service boundary.** Submit CHF 50 with a display name. Repeat the same request key and payment details with the name omitted. The earlier order is returned. Confirming payment publishes the original name. The duplicate request comparison omits recognition consent. This scenario requires reuse of a key and does not establish how often it occurs in the browser.

**Change.** Define explicit opt-in, no change and withdrawal operations. A retry with conflicting instructions must surface a conflict or apply an explicitly confirmed newer preference. Store a consent version and verify it at publication. Keep the donor’s ability to retain a previously earned acknowledgement through a reduction or cancellation. A withdrawal must remain effective even after delayed callbacks.

**Acceptance.** Test duplicate submissions, changed names, withdrawal before payment, payment after withdrawal, rejoining and concurrent edits. Verify the public profile as a signed-out visitor. Never publish an account name or payment amount by default.

[Checkout comparison and publication](../src/lib/server/payments/payments.ts) · [Consent management](../src/lib/server/payments/sponsorship.ts) · [Public profile](../src/routes/%5Blocale=lang%5D/katzen/%5Bid%5D/+page.server.ts)

### F4 · Original price is used to investigate later payments

**Reproduced.** Start at CHF 15, set the next amount to CHF 50 and submit CHF 15 for a due renewal. The incorrect amount is rejected, but the reason is recorded as late-or-unexpected because the rejection branch compares against the original order. The admin search and case heading also use the original amount. Event rows can consequently disagree with the heading.

**Change.** Expose four distinct values in a shared payment query.

| Value | Authoritative evidence |
| --- | --- |
| Original contribution | Immutable checkout snapshot |
| Expected contribution for a period | Agreement version effective for that period |
| Amount actually received or refunded | Signed ledger entries tied to that period |
| Next scheduled contribution | Latest agreed future terms and effective date |

Use the same period-specific expectation for acceptance and diagnostic reasons. Label each amount in the admin, member, reminder and activity views. Reconcile refunds against the original paid period, including partial refunds.

**Acceptance.** Test CHF 15 → 50 → 25, old-price renewals, delayed prior-period events, partial refunds, cancellation before an increase and a CHF 45 monthly contribution alongside a CHF 45 gift. Historical totals must remain unchanged after editing future terms.

[Reconciliation](../src/lib/server/payments/payments.ts) · [Admin search](../src/routes/%5Blocale=lang%5D/admin/beitraege/+page.server.ts) · [Kai activity](../src/lib/server/kai/activity.ts) · [Member payments](../src/lib/server/payments/giving.ts)

### F5 · Annual certificate delivery has incomplete donor coverage

**Source review.** The FAQ promises annual delivery to all donors. Guest checkout permits a null payer and uses a browser cookie to retrieve the order. That cookie cannot provide a delivery address. Imported donations are stored separately from provider settlements. A direct monthly commitment alone does not establish that each transfer arrived.

**Change.** Confirm the association’s inclusion rules for donations, gifts, sponsorships, refunds and year boundaries. Offer guest donors a verified way to provide certificate details without creating an account. Establish a process for donors who choose to remain anonymous. Preserve imported payment evidence and reconcile duplicates before creating statements. Give Pascale a review queue for missing contact details, unresolved matches and corrected statements. Record delivery and prevent unintended repeat sends. Align public wording with the agreed process.

**Acceptance.** Reconcile a sample year covering guest, registered, migrated and mixed donors, refunds near midnight in Zurich and a corrected payment. Each eligible transaction appears once. Missing contact information is visible to the team. Test a dry run with delivery disabled.

[Certificate wording](../src/lib/giving.ts) · [Guest checkout](../src/lib/server/payments/giving.ts) · [Contribution totals](../src/lib/server/supporters/impact.ts) · [Migration guide](direct-donors.md)

## Sponsorship architecture

### F6 · A sponsorship has several competing representations

The team must currently combine orders, mandates, coverage, gifts and direct sponsorships to answer who supports a cat. F2 illustrates what happens when one source is omitted. Gift detection now checks the gift record. Keep that correction covered by tests.

**Change.** Give the relationship a stable identifier, cat, payer, beneficiary, type and effective dates. Track the payment arrangement separately. A direct donor switching online retains their history. Gifts retain fixed durations and independent beneficiaries. Start with shared queries for active sponsors, historical access and follow-up recipients. These audiences have different rules.

**Migration check.** Compare old and new results per cat and donor before switching reads. Include cancelled agreements with remaining coverage, overlapping historic contracts, gifts, grace periods and unpaid attempts. Flag ambiguous records for review. Keep ledger entries and provider references intact.

[Access definitions](../migrations/0039_direct_donors.sql) · [Sponsorship views](../migrations/0040_monthly_choice.sql) · [Member coverage](../src/lib/server/supporters/coverage.ts)

### F7 · Commercial terms are repeated in independent places

Gift checkout, sign-in, validation and settlement calculate prices using months multiplied by CHF 15. Monthly minimums and public recognition thresholds occur in TypeScript and SQL. Failure grace periods use 168 hours in several queries. Invitations have their own validity period. Database checks are useful safeguards, but a pricing change needs coordinated updates.

**Change.** Version the relevant product terms. Save the agreed gift price, duration, currency and policy version at purchase. Use the snapshot for later settlement and display. Keep gift pricing independent from the recurring minimum. Add parity tests between application rules and database constraints. Avoid altering old migration files to change current policy.

**Acceptance.** Change a future offer in a test. Already purchased gifts still settle at CHF 45, 90 or 180 and preserve their original dates. Check the recognition boundary at CHF 49.99 and CHF 50 and access immediately before and at the grace deadline.

[Contribution rules](../src/lib/contribution.ts) · [Gift form](../src/routes/%5Blocale=lang%5D/schenken/+page.svelte) · [Gift validation](../src/lib/server/payments/payments.ts) · [Invitation validity](../src/lib/server/supporters/direct.ts)

### F8 · Direct donor records are difficult to maintain after acceptance

The import editor restricts changes to unclaimed drafts or failed invitations. The direct sponsorship key combines donor and cat. That key cannot store two separate historical terms for the same pair. Historical donations are a JSON collection.

**Change.** Let authorized editors correct contact details and record dated changes, pauses, endings and resumptions after acceptance. Keep an audit trail and verify sensitive identity changes. Store each imported donation with its own source reference. Preserve the existing opt-in requirement before moving online.

**Acceptance.** End a term, restart it months later, correct one donation and switch online. Verify the gap, previous amount, historical messages, statement totals and exactly one active arrangement.

[Direct donor service](../src/lib/server/supporters/direct.ts) · [Storage constraints](../migrations/0039_direct_donors.sql)

### F9 · A sent reminder may describe a superseded amount

Renewal scheduling deduplicates by contract and due date. Delivery reads the upcoming amount at send time, which covers a change before dispatch. A change after dispatch leaves the same due date and no replacement reminder.

**Change.** Record the agreement version and amount communicated. Confirm a subsequent change with the new amount and effective date. Suppress stale queued reminders and avoid duplicate confirmations on retries.

**Acceptance.** Test edits before and after sending, consecutive edits, cancellation and repeated worker execution. Compare the final communication with the next expected charge.

[Scheduler](../src/lib/server/payments/renewals.ts) · [Delivery](../src/lib/server/supporters/delivery.ts) · [Amount updates](../src/lib/server/payments/sponsorship.ts)

## Editorial data and production preparation

| ID | Evidence and consequence | Change and acceptance check |
| --- | --- | --- |
| C1 | [Diary](../src/lib/server/diary.ts) and [search](../src/lib/search.ts) derive archive membership from exact source URLs. Pirate’s original date is hardcoded as 2025-10-21. A URL correction can change chronology. | Store original publication date, archive status, import date and source separately. Backfill known records once. Change a URL and verify listing order, article date, archive filter and search metadata remain consistent. |
| C2 | [Regional filters](../src/lib/server/diary.ts) match location text against spelling lists. A story labelled only Rethymno can disappear from the Crete filter. | Give locations a region identifier and translated names. Flag uncertain imports. Verify the same story under Greek, English and German place labels. |
| C3 | [Catalogue](../src/lib/server/catalogue.ts), [filters](../src/routes/%5Blocale=lang%5D/katzen/+page.server.ts) and [sitemap](../src/routes/sitemap.xml/+server.ts) exclude a fixed profile UUID range outside fixture mode. A manually created staging record can fall outside it. | Preserve normal staging previews. Use separate production data, explicit origin and a reviewed import manifest. Preview the launch import and verify that an arbitrary staging-only record and a revised fixture are absent across public pages and sitemap. |
| C4 | [Homepage](../src/routes/%5Blocale=lang%5D/+page.svelte) switches photographs using Pirate’s name. [Introductions](../src/lib/server/introductions.ts) include name and story-prefix overrides. Renaming or editing text can change unrelated presentation. | Store curated introductions and photo choices against stable records with locale-aware fallbacks. Test duplicate names, renamed cats, a replaced cover and a missing translation. |

## Kai and administration

### K1 · A translated answer controls a business decision

[ChatGuide](../src/lib/components/kai/ChatGuide.svelte) compares the listed field with the German string “Nein” before clearing availability. The [field helper](../src/lib/kai/guide.ts) produces this text from checkbox state. A change to display wording can bypass this branch.

Read the boolean directly. Apply the same visibility rule in server validation. Verify that an unlisted cat cannot accept new sponsorships through either editor even after changing labels.

### K2 · Workflow behaviour depends on form layout

The guided editor inspects field names, labels, selected option text and DOM attributes. Some fields are selected or skipped based on which other controls exist. A visual redesign can alter the conversation.

Define typed workflow steps, dependencies, permissions and validation shared by the form and guide. Test semantic outcomes through both interfaces after rearranging the controls. Keep the server responsible for authorization and final validation.

[Guide helpers](../src/lib/kai/guide.ts) · [Guided editor](../src/lib/components/kai/ChatGuide.svelte) · [Task routing](../src/lib/kai/workspace.ts)

### K3 · Give Kai typed MCP tools for business operations

The [assistant service](../src/lib/server/kai/assistant.ts) asks the model for one specified function call. After receiving the arguments, validatedTool creates an MCP SDK client and server connected by an in-memory transport. It registers one tool, validates and echoes the arguments, calls it locally and closes both endpoints. [Translation](../src/lib/server/kai/translation.ts) uses the same helper. The [dialog endpoint](../src/routes/api/admin/dialog/+server.ts) verifies editor access and returns a proposal.

The MCP handler performs no donor lookup, payment review, invitation or publication. Those workflows use application routes and domain services. In-memory transport is a legitimate MCP implementation. The limitation is the responsibility assigned to the registered tool.

#### Recommended architecture

Build a dedicated Model Context Protocol (MCP) server for Kai’s business tools. Keep the existing in-memory transport while Kai and the server run in the same process. No public endpoint is needed. Use ordinary schema validation for writing suggestions that require no application operation.

```text
Kai assistant                         Admin interface
      │                                      │
MCP client and server                 SvelteKit server actions
      │                                      │
      └──────────────────┬───────────────────┘
                         │
              Shared business services
        Permissions, validation and audit records
                         │
                  Database and jobs
```

Extract shared services as part of F1–F9. Both interfaces should call the same service for a given operation. For example, the farewell preview and the final follow-up task creation should use the same sponsor selection rules from F2. Keep SQL, transaction boundaries and business rules in those services. Derive the acting editor from the verified session on every call.

#### Proposed tool catalogue

These are proposed operations. Each tool needs a typed input, a bounded result and explicit permission checks.

| Area | Example tools | Initial scope |
| --- | --- | --- |
| Cats | `search_cats`, `get_cat`, `create_cat_draft`, `prepare_profile_update` | Filter by region and active sponsor count. Prepare edits against a specific profile revision. |
| Sponsors | `list_sponsors`, `get_sponsorship`, `prepare_invitation` | Return counts and opaque references to Kai. Show identities and contact details only in the protected admin UI. |
| Payments | `get_payment_history`, `investigate_payment` | Explain discrepancies using the period-specific amounts from F4. Keep financial changes behind separate approval. |
| Content | `create_article_draft`, `translate_content`, `preview_publication` | Prepare drafts and show changes before release. |
| Administration | `list_pending_tasks`, `prepare_annual_certificates` | Summarize outstanding work and prepare a review batch with exceptions from F5. |
| Farewells | `preview_affected_sponsors`, `prepare_farewell` | Include direct, online and gift relationships. Preview outreach without changing a cat’s status or sending messages. |

#### Approval and privacy

1. Allow the model to request only tools available to the current editor. Check authorization again in the shared service. Keep donor identities, private correspondence and raw payment records out of hosted model prompts and tool results returned to the model.
2. Show the editor the exact change, affected records, recipients and consequences in the protected UI. Require explicit confirmation for sending, publishing, recording a death or changing financial records.
3. Bind approval to the editor, action, reviewed inputs and record versions. Recheck permissions and affected recipients at execution. If anything material changed, request a new preview. The model cannot approve its own proposal.
4. Give each confirmed operation a unique request identifier. Repeated calls must return the existing outcome without sending twice or applying the change twice. Log the actor, operation, affected references and outcome.

#### Rollout and acceptance

- **Read-only pilot.** Ask “Welche Katzen auf Kreta haben momentan weniger als drei Paten?” Verify tool discovery and compare the result with the admin UI using identical region and active sponsor rules. Include a donor who switched from a bank transfer to online payment and verify they count once.
- **Drafts and previews.** Ask “Bereite für alle bisherigen Paten von Luna eine persönliche Nachricht vor.” Disambiguate cats with the same name. Distinguish past sponsors from active sponsors. Verify that opening the preview sends nothing and that private recipient data stays in the admin UI.
- **Confirmed operations.** Start with a single reviewed invitation. Test revoked permissions, a recipient change after preview, concurrent retries and interrupted delivery. Verify one auditable outcome and a safe manual recovery path before expanding to bulk actions.

Throughout rollout, keep the existing manual workflows usable when the model or MCP server is unavailable.

[Admin workflows](assistant-workflows.md) · [Donor invitation route](../src/routes/%5Blocale=lang%5D/admin/uebernahme/+page.server.ts) · [Editorial actions](../src/routes/%5Blocale=lang%5D/admin/werkstatt/%5Btool%5D/+page.server.ts)

## Scalability checks

These are source-level growth risks. No production performance measurements were taken.

| ID | Current behaviour | Proposed improvement and verification |
| --- | --- | --- |
| S1 | [Settlement reports](../src/lib/server/payments/settlements.ts) rebuild historical days to catch late events. | Recompute affected Zurich dates and retain periodic full verification. Compare both reports after a backdated refund. |
| S2 | [Contribution totals](../src/lib/server/supporters/impact.ts) load every matching entry and sum in JavaScript. | Aggregate accepted amounts in SQL and page the detail rows with stable ordering. Verify all-time totals across page boundaries. |
| S3 | [Checkout](../src/lib/server/payments/giving.ts) loads the catalogue to find a single cat. | Query by ID using the same visibility rules. Verify hidden and unavailable cats remain ineligible. |
| S4 | [Payment search](../src/routes/%5Blocale=lang%5D/admin/beitraege/+page.server.ts) limits results to 100 joined event rows. Several rows can belong to one order. | Page orders with a stable cursor and expand their events separately. Verify an older case remains reachable after 100 newer events. |
| S5 | [Imported history](../src/lib/server/supporters/direct.ts) is stored as a JSON list with up to 1,000 entries per donor. | Normalize records during F8. Check source totals, duplicate imports and corrections without rewriting unrelated transactions. |

## Second audit · Operational reliability and recovery

Reviewed 26 December 2026. This pass covers the public lists, offline editor, donor invitations, editorial queues, background jobs, media storage, imports, deployment, recovery and CI. It supplements F1–F9, C1–C4, K1–K3 and S1–S5. The scope was local reliability review and defensive assurance. No live systems were probed. No production incidents or security breaches are inferred.

**Evidence levels.** R1 was reproduced with the actual offline shell in a local JavaScript harness with a simulated form and delayed service worker reply. R3 was demonstrated with a small list model using the actual batch sizes. The remaining items are source-review findings with proposed verification steps. The operational environment may have additional monitoring or backups outside this repository.

| Priority | Findings | Recommended owner and timing |
| --- | --- | --- |
| P0 | R10 | Release owner should demonstrate a complete restore before relying on the system as the only copy of donor records and media. |
| P1 | R1, R2, R4–R9, R11 | Application and operations teams should address these before relying on offline capture, bulk invitations or unattended processing. |
| P2 | R3, R12, R13 | Include in the next public browsing, editorial and import changes. |

### R1 · Saving an offline note can erase later edits

**Reproduced in a local harness.** Submit “First” and type “Second” before the acknowledgement arrives. The [offline form](../src/lib/offline/shell.js) disables the button, captures the first value and later resets the whole form. The save contained “First” and the field containing “Second” became empty. A changed attachment can also be cleared by a whole-form reset.

**Change.** Freeze editing while saving or track a revision for the text and selected files. Clear only the exact revision acknowledged. Keep any later revision visibly unsaved and assign it its own save identity.

**Acceptance.** Delay the reply, edit the note and change a selected file. Confirm that the saved revision can be recovered and every subsequent edit remains available. Repeat with a failed save and a second successful save in Chromium and WebKit.

### R2 · An offline save can succeed while the editor sees a failure

The [service worker](../src/service-worker.ts) saves the draft and then counts pending IDs in a separate operation. Both are inside the same error handler. If counting fails after the write commits, the form receives “Nicht gespeichert”. The [shell](../src/lib/offline/shell.js) also times out after 30 seconds. On retry it reuses the same ID, while [draft storage](../src/lib/offline/drafts.ts) uses an insert that rejects duplicate keys.

**Change.** Return a durable save receipt independent of the pending count. Treat a missing reply as unconfirmed. Reconcile a retry against the saved revision within the same editor and device scope. Never silently accept changed content under an existing ID. Preserve the offline restriction on reading existing notes.

**Acceptance.** Simulate a failed count, lost acknowledgement and delayed commit. Retrying the identical request leaves exactly one draft and reports success. Changed content is preserved separately. An unavailable count displays as unknown.

### R3 · Infinite scroll can skip entries after a catalogue change

[Unsere Katzen](../src/lib/server/album.ts) and [Aktuelles](../src/lib/server/diary.ts) read successive offsets from a changing result set. Both clients remove duplicate IDs. That cannot recover an omitted row.

**Model check.** Start with 48 cats. Read 24, then unlist one of those 24. Reading from offset 24 now begins at the original cat 26. Cat 25 is skipped. The equivalent 12-story batch skips story 13. This was an arithmetic simulation, without an end-to-end browser run.

**Change.** Use a continuation based on the last ordered fields and unique ID. When a sort key or featured placement changes, detect the result revision and offer a refresh while preserving the nearest visible card. Keep normal infinite scrolling and shared links.

**Acceptance.** Between batches, unlist a seen cat, rename another, publish a new lead story and change a filter. Confirm the remaining eligible results can be reached once each and Back restores the expected position.

[Cat list client](../src/routes/%5Blocale=lang%5D/katzen/+page.svelte) · [News client](../src/routes/%5Blocale=lang%5D/aktuelles/+page.svelte)

### R4 · A running job can outlive its ownership period

The [queue](../src/lib/server/jobs.ts) claims work for 60 seconds. Completion and failure updates check the lease ID, but the handler receives only the kind and operation. There is no renewal during long work. With two workers or overlapping releases, another worker can claim a still-running job once its deadline passes. The completion guard cannot undo external work already performed. Individual handlers have different replay protections.

**Change.** Renew ownership during long tasks, stop further work when ownership is lost and make each externally visible operation safe to repeat. Keep existing per-handler checks. Document how workers drain during deployment.

**Acceptance.** Extend the [worker tests](../tests/integration/services.test.ts) with a deliberately delayed synthetic handler and a second worker. Check both a healthy long-running job and a crashed worker. Verify one logical result and safe recovery without real email or payments.

### R5 · A final interrupted attempt can disappear from normal processing

The [queue](../src/lib/server/jobs.ts) increments attempts at claim time and only selects jobs with fewer than five attempts. A process exit between the fifth claim and its completion can leave an expired lease, no completion and no final failure record. Caught failures retain only a generic message. A cleanly exhausted job and an interrupted attempt need different recovery checks.

**Change.** Surface expired final leases and exhausted jobs for every job kind. Track a safe failure category, last progress time and required recovery action. Check the downstream result before replaying uncertain deliveries. Preserve specialist recovery actions such as cancellation retries.

**Acceptance.** Interrupt a disposable fifth attempt, advance the clock and verify it appears in the operator queue. Confirm a reviewed retry or resolution is recorded, without creating a duplicate external effect.

### R6 · Slow work delays unrelated time-sensitive jobs

The [worker loop](../worker/index.ts) awaits one job at a time. Transfer cleanup, settlement scheduling, renewal scheduling and the staging heartbeat also share that loop. A long storage operation can delay a cancellation or reminder even with a healthy database. The [staging health check](../ops/staging-runtime.mjs) observes heartbeat age, which does not establish that each queue is progressing.

**Change.** Measure queue age by job kind, handler duration and last successful schedule. Give payment stops and expiring notices bounded wait times. Separate heavy media processing or reserve capacity for time-sensitive work. Keep bounded concurrency and the ownership protections in R4.

**Acceptance.** Hold a synthetic media job open while a stop and renewal become due. Measure actual start delays against agreed targets. Verify an operator can distinguish a slow job, an idle queue and a stalled scheduler.

### R7 · One failed storage cleanup can hold up later transfers

[Transfer cleanup](../worker/transfers.ts) selects the five oldest eligible rows under database locks and performs [remote cleanup](../src/lib/server/media/multipart.ts) inside one transaction. A failure rolls back the database progress for the whole batch. Storage deletes that already succeeded remain effective. A repeatedly failing oldest row can keep the same group at the front.

**Change.** Claim each transfer briefly, release database locks before storage calls and finalize each result independently. Track per-transfer retry timing and terminal failures. Preserve completed receipts and tolerate already removed temporary objects.

**Acceptance.** Seed six eligible transfers, make the oldest consistently fail and verify the other five eventually clear. Restart after a successful storage delete but before finalization. Confirm that published assets remain untouched.

### R8 · Video processing conflates temporary failures with invalid footage

[Video conversion](../worker/video.ts) returns the same empty result for many conversion errors, including a timeout, and for unsupported footage. The caller marks the upload rejected. Separately, [clip storage](../src/lib/server/media/storage.ts) writes playback and poster objects before the conditional database update. A failed second write or a changed draft can leave files with no attached playback record.

**Change.** Distinguish invalid source, transient processing failure and infrastructure failure. Retry recoverable cases within limits. Track staged output IDs, inspect the affected row count and clean up unattached derivatives after a retention window and reference check.

**Acceptance.** Exercise invalid footage, delayed conversion, a failed poster write and a draft replaced during processing. A valid upload recovers from temporary failure. Losing an update race leaves no permanently orphaned derivative.

### R9 · Direct invitations lose the distinction between failed and uncertain delivery

The [donor invitation action](../src/routes/%5Blocale=lang%5D/admin/uebernahme/+page.server.ts) marks a donor as sending, contacts SMTP during the request and maps thrown errors to failed. A lost acknowledgement can occur after acceptance. A process interruption can also leave the record in sending. [Gift invitations](../src/lib/server/payments/gifts.ts) and [supporter notices](../src/lib/server/supporters/delivery.ts) already distinguish uncertain outcomes.

**Change.** Store a durable invitation attempt with an immutable version, safe delivery reference and explicit uncertain outcome. Provide Pascale with a review and recovery path. Preserve invitation withdrawal and expiry. Explain when an earlier email may already have arrived.

**Acceptance.** Use a local mail stub to simulate refusal, acceptance followed by a lost reply and interruption before the status update. Confirm no automatic duplicate send, no silent claim of successful delivery and a clear next action for each case.

### R10 · The automated restore check verifies only part of the service

[CI](../.github/workflows/check.yml) runs a [PostgreSQL restore exercise](../ops/restore.sh) on a fresh local dump and compares profile counts. This is useful evidence of database restore mechanics. It does not establish whether an independently retained backup can restore donor history, database-to-media references, private originals and public derivatives together. The [backup runbook](../ops/backup/README.md) already describes broader recovery goals. Actual external backup coverage remains unverified.

**Change.** Run an isolated, timed recovery drill from a retained backup with outbound email and payment processing disabled. Verify the recovery point, migration version, accepted ledger totals, active and historical sponsorships, consent states, unfinished jobs and a representative media manifest. Reconcile missing objects before resuming workers. Record the responsible operator and repeat after major storage or schema changes.

**Acceptance.** Compare measured recovery time and data loss with the plan’s proposed four-hour and 24-hour targets. Demonstrate that a missing media object or mismatched financial total fails the drill. Retain a redacted report and document recovery of unsynced device drafts separately.

### R11 · Readiness can succeed with an incomplete release

The [web readiness route](../src/routes/healthz/+server.ts) verifies a small database query involving audit and editorial suggestions. The [staging runtime](../ops/staging-runtime.mjs) runs [migration setup](../ops/stage.ts) separately. A database with those earlier objects can pass this probe while a later release dependency such as the sponsorship views is missing. This is a coverage gap, not evidence that staging is currently misconfigured.

**Change.** Keep the inexpensive liveness probe. Add a release check for the expected migration set and representative runtime queries for the new features. Check worker compatibility and media availability separately. Keep the previous compatible image available until the checks pass.

**Acceptance.** On isolated databases, compare the previous schema and the fully migrated schema against the release manifest. The release gate must identify the missing dependency before traffic switches. Verify a compatible rollback with queued jobs present.

### R12 · Editorial workflow state is coupled to German database labels

The [Kai work view](../migrations/0034_kai.sql) emits “Geschlossen” and “Zurückgezogen”. The [translation queue](../src/lib/server/kai/translationQueue.ts), [photo reuse and selection](../src/lib/server/kai/routine.ts) and [workshop](../src/routes/%5Blocale=lang%5D/admin/werkstatt/%5Btool%5D/+page.server.ts) compare those strings. This dependency spans persisted query definitions and multiple server operations, independently of the guided checkbox issue in K1.

**Change.** Add stable state codes in a forward migration. Move the wording to the UI and share explicit eligibility rules across selection, reuse and translation. Preserve the existing meanings of draft, withdrawn and closed records during rollout.

**Acceptance.** Change the displayed terms and run the editorial workflow in each supported locale. The same records remain eligible for each operation, including closed campaigns and withdrawn stories in historical views.

### R13 · Import checkpoints and stored media can diverge

The [Instagram importer](../src/lib/server/imports/instagramLive.ts) holds a transaction and account row lock while requesting a page, downloading media and storing assets. A later transient error rolls back database inserts and the cursor. Objects already written are outside that transaction. Retrying the page can repeat downloads and processing. The existing source check and page checkpoint are worth preserving.

**Change.** Claim a bounded import batch, stage each item under a durable source and media identity, then finalize database records and advance the checkpoint in a short transaction. Reuse verified staged objects on retry and reconcile abandoned objects separately. Keep the current editorial approval step.

**Acceptance.** Use recorded fixtures. Fail the last download after earlier writes, resume the same page and compare post IDs, media references and object counts. Verify no skipped post, duplicate published item or persistent unreferenced upload.

### Defensive assurance and release evidence

These checks describe evidence to collect before release. They are separate from confirmed defects.

| Area | Evidence to retain |
| --- | --- |
| Recovery and data handling | Timed R10 drill, isolated test destinations, authorized operator sign-off and redacted reconciliation totals. |
| Delivery and audit records | Per-attempt outcome and operator decisions for R5 and R9. Keep donor details, message bodies, credentials and signed media links out of operational reports. |
| Offline data | Device-level recovery instructions, clear confirmation of local versus server storage and tests for pending drafts during application updates. |
| Release integrity | Commit and image identifiers, expected schema version, successful CI result, worker compatibility check and rollback rehearsal for R11. |

## Third audit · Long-term maintenance and defensive assurance

Reviewed 26 December 2026 against the local working tree. This pass focuses on how the team can change, release and operate the site over several years. It adds to the first two audits without changing their priorities. Launch dependencies, observed behaviour and preventive recommendations are distinguished below.

**Verification performed.** All 53 unit tests passed across 21 files. Local checks used dummy configuration, rendered the release recipe and staging service definitions without deploying them, and compared the 41 SQL filenames with the 41 ordered migration journal entries. The journal matched and its timestamps increased. No provider, production account or remote infrastructure was contacted. This review does not certify the deployed environment, dependency versions or compliance. The acceptance checks below are proposed work.

| Priority | Findings | Decision |
| --- | --- | --- |
| P0 | T1 | Before launch, prove delivery for every enabled email purpose or keep the dependent feature unavailable with clear user guidance. |
| P1 | T2–T6 | Make startup, builds, schema upgrades, release identity and import verification repeatable before the next major migration. |
| P1 | T7–T9 | Assign owners for routine updates, data lifecycle and editor recovery before entrusting the service with live donor records. |
| P2 | T10–T12 | Strengthen tests and reduce maintenance cost during ordinary feature work. |

### T1 · A working login email does not establish that other mail will arrive

**Observed.** [Sign-in](../src/lib/server/auth/login-mail.ts) and [direct donor invitations](../src/routes/%5Blocale=lang%5D/admin/uebernahme/+page.server.ts) can use the [production binding](../src/lib/server/auth/launch-mail.ts). Three other workflows call the [isolated Mailpit helper](../src/lib/server/supporters/mail.ts) directly. A local call with a synthetic production configuration returned “Isolated Mailpit required”, consistent with its intended isolation. No email was sent.

| Purpose | Current implementation | Consequence for launch |
| --- | --- | --- |
| Contact form | [Contact action](../src/routes/%5Blocale=lang%5D/kontakt/+page.server.ts) uses Mailpit and a test destination. | The production path returns a delivery error. Confirm a real association inbox before enabling the form. |
| Scheduled gift invitation | [Gift sender](../src/lib/server/payments/gifts.ts) requires Mailpit. | An emailed gift cannot rely on the current worker for production delivery. Keep the personal handover option distinct. |
| Receipts, renewals, failures and private update notices | [Supporter delivery](../src/lib/server/supporters/delivery.ts) requires Mailpit. | A successful order or saved message does not establish that its notification was delivered. |

**Change.** Define one mail policy by purpose and environment. Preserve the isolated local and staging defaults and the existing narrow staging login option. Configure the sender, permitted destination type, template, delivery evidence and recovery owner for each production purpose. Use R9 for uncertain outcomes. Keep private message bodies inside the member area.

**Acceptance.** Exercise every enabled purpose against a synthetic transport in each environment. Verify recipient selection, locale, missing configuration, delayed delivery and visible failure handling. Record a separately authorized delivery rehearsal before enabling real mail. Treat annual certificates under F5 as a distinct future purpose.

### T2 · Worker configuration is validated after work has already started

**Observed.** With only a dummy database URL, the [worker schema](../src/lib/server/config.ts) accepted the configuration while the web schema rejected it. The [worker entry point](../worker/index.ts) later calls the web parser for media operations. [Video processing](../worker/video.ts) and [transfer cleanup](../worker/transfers.ts) do the same. A media job can therefore discover a missing setting only after dispatch. The web parser also requires settings unrelated to an individual storage operation.

**Change.** Define separate database, object storage, mail and optional importer configuration modules. Compose the enabled worker capabilities at startup and pass initialized dependencies into handlers. Expose which capabilities are ready without logging credential values. A worker should consume only jobs it is configured to perform.

**Acceptance.** Run startup checks with a complete configuration, missing storage configuration and intentionally disabled integrations. An unavailable capability must be visible before it consumes a retry. The worker must not require unrelated web-only settings.

### T3 · Staging release generation depends on exact Dockerfile wording

**Observed.** The [release generator](../ops/release-image.mjs) slices the [Dockerfile](../ops/Dockerfile) at literal instruction strings and substitutes text for catalogue packaging, migration copies, the revision label and startup command. The current dry render produced two stages, the packaging command and the revision label. Formatting changes could alter this result without an explicit renderer error.

**Change.** Prefer named Docker build stages and explicit build targets. Until then, assert each required marker occurs exactly once and validate the resulting recipe. Exercise the generated artifact in CI using dummy inputs. Keep the existing source digest verification.

**Acceptance.** A harmless Dockerfile formatting change must either produce an equivalent image or fail with a precise diagnostic. Confirm that the final runtime can start the web, worker and migration entry points and resolve the packaged catalogue.

### T4 · Release identity should survive a rebuild and rollback

**Observed.** Rendering [staging services](../ops/staging-runtime.mjs) with placeholder IDs produced the same local build name ending in `:latest` for migration, web and worker. The generator adds source revision metadata, but the selected tag can be reassigned. R11 checks schema readiness. This finding concerns proving which executable ran each step.

**Change.** Resolve one immutable image identity for the release and record the commit, source archive digest, built image digest or local image ID, migration journal head and previous compatible image. Treat these as distinct identifiers. If the deployment platform requires a local tag, verify its resolved identity before migration and again when starting each service.

**Acceptance.** Rehearse two builds and a rollback on isolated infrastructure. Demonstrate that web, worker and migration used the approved image and that the previous image can be selected unambiguously. Keep credentials and temporary artifact URLs out of release evidence.

### T5 · Schema changes need an upgrade test with existing records

**Observed.** The [CI workflow](../.github/workflows/check.yml) migrates and seeds a local database twice. The [integration runner](../ops/e2e.ts) creates fresh databases. These checks cover installation and reruns. They do not model every transition from an older populated release. The SQL files include objects beyond the [TypeScript table definitions](../src/lib/server/schema.ts), including [profile deletion triggers](../migrations/0036_profile_erasure.sql) and [sponsorship views](../migrations/0040_monthly_choice.sql).

**Change.** Keep an anonymized synthetic fixture at the last supported release. In CI, apply its migrations, insert representative old records, advance to the candidate release and compare business outcomes with a clean installation. Check the migration journal and detect edits to previously released SQL. Add forward migrations for corrections. Give custom views, functions and triggers explicit behaviour tests.

**Acceptance.** Include a direct donor switching online, a historic gift, a pending payment, a withdrawn story and a draft with media. Compare amounts, dates, visibility, follow-up counts and access before and after the upgrade. Document which releases can run together during a rolling update.

### T6 · Catalogue packaging and import rehearsal sit outside routine CI

**Observed.** The repository already has a [catalogue rehearsal](../ops/checks/test-catalogue.mjs) and [asset packer](../ops/pack-catalogue.mjs). The checked-in [main workflow](../.github/workflows/check.yml) does not directly run that rehearsal. The [content preparation command](../src/lib/server/prepare.ts) deliberately restricts these imports to local test databases and isolated staging. The existing rehearsal contains fixed counts and a dated example approval.

**Change.** Run a small representative import fixture on relevant pull requests. Run the full isolated rehearsal for catalogue, import or packaging changes and before a curated release. Store expected counts and editorial approvals against the relevant manifest. Preserve the environment restrictions. Plan production import as a separate reviewed process.

**Acceptance.** Verify that a missing asset is reported by name, an existing editorial draft survives, a second import creates no duplicate records and unrelated campaign totals remain unchanged. Require an editorial explanation for a changed expected count.

### T7 · Establish a repeatable dependency and runtime maintenance cycle

**Preventive recommendation.** The [package manifest](../package.json), [Node version](../.node-version), [Dockerfile](../ops/Dockerfile) and [CI](../.github/workflows/check.yml) currently coordinate the runtime across several files. Frozen installs and the restricted dependency build list are useful controls. The repository does not establish whether automated update reviews or external alerts are already enabled.

**Change.** Assign a maintainer and backup for dependency advisories. Review routine updates monthly and triage urgent vendor notices as they arrive. Include Node, pnpm, framework and authentication packages, database tooling, image processing, FFmpeg, container bases and CI actions. Record the dependency inventory and base-image identity for each release. Keep changes small enough to roll back. Add an automated comparison of the Node and pnpm versions used by local development, CI and container builds.

**Acceptance.** Demonstrate one routine dependency update through frozen install, type checks, tests, production build and a representative runtime smoke test. Verify an intentional version mismatch is reported. Record who decides whether an update is urgent and how exceptions expire. No claim is made here about a particular package being unsafe.

### T8 · Give operational records an explicit retention policy

**Observed.** The [settlement scheduler](../src/lib/server/payments/settlements.ts) creates a distinct synchronization operation every five minutes and a daily settlement operation. At uninterrupted cadence that is 105,120 sync operations in a 365-day year before other job types. The [queue](../src/lib/server/jobs.ts) marks completed rows. Operation identifiers also prevent duplicates. A blanket deletion could remove evidence needed for replay protection.

**Change.** Inventory jobs, delivery attempts, invitation history, editorial suggestions, audit records, financial evidence, abandoned drafts and media. For each category record its purpose, responsible owner, retention trigger, approved duration, backup handling and any records that must be preserved. Separate short-lived diagnostics from durable operation receipts. Start with a read-only age and size report. Obtain the association’s retention decisions before enabling deletion.

**Acceptance.** On synthetic data, produce counts by category and age. Show what a cleanup would retain, including unresolved cases, required financial records and replay protection. Re-run a previously completed operation after simulated archival and verify it cannot send or book twice. Ensure reports contain no raw donor correspondence.

### T9 · Rehearse continuity for the sole editor

**Observed.** The [staff schema](../src/lib/server/schema.ts) intentionally permits one active editor. The [editor handover](../ops/editor-handover.md) describes independent credentials and supervised recovery. Repository review cannot establish when those procedures were last rehearsed. This is a continuity requirement for a deliberate product choice.

**Change.** Document the authorized recovery owner, a backup operator, equipment needed, escalation contacts and how editorial work resumes during device replacement. Preserve the single-editor policy unless the association explicitly changes it. Store recovery materials outside the repository. Include unsynced drafts in the device handover checklist.

**Acceptance.** Rehearse the documented recovery with a test identity and separate devices. Record date, responsible people, elapsed time and outstanding work. Confirm the editor can resume a draft, check donor follow-ups and complete a review. Rehearse again following changes to the authentication provider or operating team.

### T10 · A passing filter unit test exercises a separate implementation

**Observed.** The original filter unit test exercised only the unused `filterCats` helper. Both were removed in package 13a. The [replacement integration test](../tests/integration/catalogue.test.ts) exercises the actual [database queries](../src/lib/server/catalogue.ts). Existing [browser discovery tests](../tests/browser/discovery.spec.ts) provide complementary coverage.

**Change.** Move the edge-case fixtures to integration tests against the actual catalogue query. Retain the helper only if it becomes a deliberately maintained reference implementation with parity checks. Otherwise remove it after equivalent coverage is established.

**Acceptance.** Check age boundaries around birthdays using Zurich dates, missing birth dates, identical names, accented names, combined facets and deterministic ordering across two batches. Compare the index with the displayed card IDs.

### T11 · Critical editor workflows need an explicit browser coverage matrix

**Observed.** [Playwright](../playwright.config.ts) configures Chromium and WebKit. The [test runner](../ops/e2e.ts) selects Chromium for the donor migration and Kai suites. [Editor tests](../tests/browser/editor.spec.ts) rely on Chromium’s virtual authenticator. The two configured projects therefore provide different coverage.

**Change.** Record which workflows have automated desktop, mobile emulation and physical-device evidence. Separate provider-specific authentication setup from browser-independent component tests. Keep realistic sign-in coverage. Add a short physical Safari and installed-app rehearsal for the protected workflows that cannot run under the current virtual authenticator.

**Acceptance.** The release summary identifies runs, omissions and reasons per browser. Verify invitation preview, a saved draft, media selection, keyboard navigation and offline recovery on the devices Pascale uses. Distinguish responsive viewport checks from physical-device checks.

### T12 · Separate Kai’s conversation lifecycle from the admin layout

**Observed.** The [admin layout](../src/routes/%5Blocale=lang%5D/admin/+layout.svelte) spans 2,089 lines in the reviewed tree, including markup and styles. It combines generation, cancellation, local persistence, history, task selection and navigation. The maintenance issue is ownership of asynchronous state across those responsibilities. K2 covers individual form semantics and K3 covers server tools.

**Change.** Extract one responsibility at a time behind typed operations. Start with restoring, saving and abandoning a conversation. Then isolate generation cancellation and route transitions. Keep the layout responsible for composition and focus. Preserve the current UI and stored draft formats during extraction.

**Acceptance.** Write behaviour tests before moving each responsibility. Start a suggestion, switch tasks, return through browser history and restore a saved chat. A delayed result must belong to its original conversation. Verify a cancelled request cannot overwrite the resumed draft.

### Maintenance calendar

| When | Responsible role | Evidence |
| --- | --- | --- |
| Every change | Implementer and reviewer | Relevant regression tests, data migration impact and ownership of changed behaviour |
| Every release | Release owner | Image identity, schema upgrade result, mail capabilities, browser coverage and rollback reference |
| Monthly | Technical maintainer | Dependency decisions, oldest queued work, storage growth, delivery failures and overdue actions |
| Quarterly or after material platform changes | Operations lead and association representative | Timed restore, editor continuity rehearsal and review of data retention decisions |
| Before the annual donor statement run | Association lead | Reconciled totals, exceptions, contact coverage and approval of the dry run in F5 |

## Five targeted audits

26 December 2026. These findings extend the previous 46. The [roadmap](#consolidated-implementation-roadmap) consolidates all work, including earlier recommendations. The priorities in that plan take precedence over earlier scheduling suggestions.

**Evidence.** Ran 44 existing integration tests and seven temporary diagnostics in the project's disposable PostgreSQL environment. All 51 checks completed successfully. Six diagnostics asserted current behaviour that needs correction or an explicit policy decision. One verified an existing concurrency safeguard. The diagnostics used synthetic donors and the local payment simulator. They were removed after the run. The scenarios below specify what to retain in permanent tests. No production data, real payments, provider APIs or outgoing email were used.

### 1 · Business rule consistency

Compared the [product plan](product-plan.md), [donor guide](direct-donors.md), [FAQ](../src/lib/helpFaq.ts), account screens, checkout, SQL views and notification branches. Separate the association's decisions from the technical controls that implement them.

| Rule | Evidence and gap | Proposed authority and test |
| --- | --- | --- |
| Monthly minimum, gift durations and public acknowledgement threshold | F7 covers repeated values across form, server and SQL. CHF 45 is valid for both a monthly amount and a gift. | Store the agreed product and terms version. Test equal amounts with different products and preserve existing gifts after repricing. |
| One active personal sponsorship per cat | F1 and F6 cover open orders. L1 below covers restart while already paid. | Central eligibility query with separate paid-through and next-charge dates. |
| Changes apply on the next payment | F4 and F9 cover display and reminders. | Effective-dated terms shared by billing, reminders and member views. |
| Seven days from first failed renewal | The database uses 168 hours. E1 identifies which failure currently starts that interval. | Use the earliest qualifying occurrence for the period. Test its exact expiry instant. |
| Annual certificates | F5 covers incomplete evidence for guest and imported donations. | Distinguish annual statements from the individual receipt decision in B3. |

#### B1 · Two written policies disagree on public acknowledgement

The product plan says to keep other sponsors’ identities private. The donor guide and [recognition UI](../src/lib/components/giving/PublicName.svelte) permit a lasting, donor-selected public name after qualifying support. The later user-approved opt-in rule needs to be explicit in the product plan so that future changes preserve it.

**Acceptance.** Specify default privacy, qualifying evidence, consent version, permitted display text, withdrawal, cancellation and reduction. Explain that the threshold can be inferred even when the amount is hidden. Test anonymous viewing before qualification, after confirmation, after withdrawal and after a delayed event. Resolve refunds separately under L2.

#### B2 · Gift expiry offers history but no direct continuation action

The product plan requests an invitation to start a separate sponsorship at the end of the gift. [Plans](../src/lib/components/account/Plans.svelte) labels a finished gift as expired and still links to updates. The [received-gift query](../src/lib/server/payments/giving.ts) supplies dates but no continuation eligibility. The reviewed member card has no direct way to start or manage ongoing support for that cat.

**Acceptance.** Preserve fixed, non-renewing gifts. Offer a separate opt-in when an eligible gift ends. For an existing sponsor, link to management. For a memorial or unavailable cat, keep applicable history and omit checkout. Test the final gift day and the following Zurich date.

#### B3 · A signed-in one-time donation has no queued payment receipt

**Reproduced.** With a synthetic member, settle a general CHF 15 donation and count receipt notices for that order. The result was zero. [Reconciliation](../src/lib/server/payments/payments.ts) enqueues receipts in the gift and monthly branches only. An on-screen confirmation is available. T1 concerns whether a queued message can be delivered, a different issue.

**Decision.** Agree whether an individual email is intended for general and campaign donations. If so, create one receipt per accepted entry where a verified destination exists. If not, explain the confirmation channel consistently. In either case keep annual certificates separate and test guest, member and duplicate payment events.

### 2 · Financial integrity and sponsorship lifecycle

Traced order creation, accepted and rejected entries, refunds, mandates, coverage, member history, gift delivery, recognition and direct-to-online switching. The [financial ledger](../src/lib/server/supporters/impact.ts) and [campaign totals](../src/lib/server/content/campaigns.ts) already use signed accepted entries. Preserve that accounting boundary.

#### L1 · Immediate restart can pay twice for the same dates

**Reproduced.** Pay CHF 15, request cancellation, confirm the stop and immediately create and pay another sponsorship for the same donor and cat. Two coverage rows were current at the same instant. The [open sponsorship view](../migrations/0040_monthly_choice.sql) stops considering a cancelled mandate open, while its paid window correctly remains usable. This was a second confirmed purchase in the simulator, not a spontaneous duplicate provider debit.

**Recommendation.** Show the existing paid-through date before rejoining. Prefer scheduling the next collection after that date. If scheduling is unavailable, explain when checkout reopens and offer a separate voluntary donation. Preserve independent gifts and other donors. Recheck under the same lock used at checkout.

**Acceptance.** Exercise cancellation requested, confirmed, restart one second before expiry and restart at expiry. Include two tabs and an already issued gift. Preserve paid history and prevent accidental overlapping monthly charges.

#### L2 · A full monthly refund and recognition follow different rules

**Reproduced.** Settle CHF 50 with voluntary recognition, then refund CHF 50 for that same period. Contributions netted to zero, while the mandate remained active, period access was still present, the donor still qualified for recognition and the name remained published. The [eligibility view](../migrations/0040_monthly_choice.sql) sees the accepted positive charge. [Refund handling](../src/lib/server/payments/payments.ts) creates a review case for animal payments.

**Decision.** Have the association distinguish a goodwill refund, reversed payment, partial adjustment and dispute. Specify effects on the paid period, next collection, donor recognition and annual statement independently. A voluntary reduction or cancellation should continue to preserve an earned public thank-you. Do not silently revoke historical messages or cancel future giving on the basis of a refund alone.

**Acceptance.** Test full and partial refunds, two partial refunds totalling the original amount, refund of an earlier period after an increase, and concurrent gift coverage. Present the unresolved decision to Pascale and retain a signed financial history.

#### L3 · A successful late payment may leave the sponsor overdue

**Reproduced.** First payment on 31 January 2026. A payment for period one occurring on 4 April was accepted. [Renewal logic](../src/lib/server/payments/payments.ts) created coverage from 28 February to 31 March using the original monthly anchor. On 4 April the donor had no current coverage. The April occurrence date represented actual late payment, distinct from a delayed delivery of a February event.

**Decision.** Define when a recovery pays arrears and when it starts a new term. Before collecting, show the dates covered and whether another balance will remain due. A receipt must not imply current coverage when only an old period was settled. Avoid automatic catch-up charges without agreed terms.

**Acceptance.** Test one missed period, multiple missed periods, late notification of an on-time payment, January month ends, leap years and both Zurich clock changes. Compare the portal, payment confirmation, next collection date and retained post history.

### 3 · Database architecture and data integrity

Reviewed SQL migrations alongside the server writes. Existing safeguards include a unique accepted positive entry per order and period, unique event and reference keys, an ordered coverage window and a campaign revision relationship. Preserve them in forward migrations.

#### D1 · A coverage row can refer to the wrong payment period

**Reproduced in a rolled-back transaction.** After one accepted charge, a second coverage row for the next period could reuse the first entry and identical dates. The [payment migration](../migrations/0003_payments.sql) verifies the existence of the order and entry independently. Its primary key prevents a repeated contract-period pair but does not bind that pair to the ledger entry. This demonstrates a database invariant gap. The normal settlement writer supplies matching values.

**Change.** Check existing records for mismatched contracts, periods, reused entries and non-positive or unaccepted evidence. Quarantine discrepancies for review. Bind the coverage entry, order and period through a composite relationship and enforce valid paid evidence at the write boundary. If the agreed model guarantees a single coverage interval per payment, enforce that explicitly.

**Acceptance.** Upgrade representative old data. Reject mismatched evidence, preserve legitimate adjacent periods and independent gifts, and reconcile counts and monetary totals before and after. Keep historical SQL files unchanged.

#### D2 · A migrated sponsorship can have an incomplete switch record

**Source review.** [Direct sponsorship storage](../migrations/0039_direct_donors.sql) records the online order reference and switch time separately. An online order with no switch date is legitimate during checkout. A switch date without an order, or a reference to a different animal, contradicts the intended lifecycle. The individual references do not establish all these relationships. The [checkout service](../src/lib/server/payments/payments.ts) currently coordinates them.

**Change.** Define valid states for direct, switch pending, failed attempt and confirmed online. Require confirmed switch evidence to match the donor, cat and accepted monthly order. Keep failed attempts traceable when a new one is started. Separate the effective switch time from when the callback was processed.

**Acceptance.** Rehearse a failed switch followed by success, a delayed callback, withdrawal before claim and a subsequent cancellation. No donor loses direct coverage because checkout merely started. Compare the migration assistant, member timeline and farewell contacts.

### 4 · Real-world edge cases and concurrency

#### E1 · Out-of-order failures move the grace deadline

**Reproduced.** Process a failed renewal dated 3 March and then an earlier failure dated 1 March for the same period. The sponsor was still in grace on 9 March. [Failure handling](../src/lib/server/payments/payments.ts) retains the first processed failure via coalesce. The product rule starts the clock at the first qualifying failure. With these dates the intended expiry is 8 March at the equivalent time.

**Change.** Retain the earliest valid occurrence for the unpaid period. Ensure a late failure cannot reopen a settled period. If the deadline changes, reconcile the member display and queued messages without issuing duplicate notices.

**Acceptance.** Replay all orders of two failures and a recovery. Check access immediately before and at the 168-hour boundary, including the Zurich daylight-saving transition. Compare the deadline across account and billing views.

#### E2 · Equal timestamps leave business ordering to random identifiers

**Source review.** [Journal synchronization](../src/lib/server/payments/settlements.ts) orders pending events by occurrence and ID. [Admin recheck](../src/routes/%5Blocale=lang%5D/admin/beitraege/%5BcaseId%5D/+page.server.ts) orders only by occurrence. The [settlement branches](../src/lib/server/payments/payments.ts) make initial failure terminal while a failure following an accepted initial payment is superseded. Equal timestamps with conflicting outcomes therefore require an explicit resolution policy. Sorting UUIDs can give a repeatable result without establishing provider intent.

**Change.** Use provider sequence or definitive transaction state where available. Route genuinely ambiguous pairs to one reconciliation case. Make worker, member refresh and administrative replay use the same event selection and resolution rules.

**Acceptance.** Replay equal-time success and failure, payment and refund, and renewal and cancellation in both arrival orders. Verify identical authoritative outcomes or the same review requirement. Preserve the evidence even when one event is superseded.

**Concurrency safeguard confirmed.** Two simultaneous, distinct payment events for the same renewal period produced exactly one accepted ledger charge. The other result was late-or-unexpected. Preserve this test alongside [existing payment races](../tests/integration/payments.test.ts). This checks local acceptance only. Two distinct provider references still need investigation for possible external settlement.

| Additional regression scenario | Existing finding | Required invariant |
| --- | --- | --- |
| Cat dies between checkout and settlement | F2, F6 | No new renewal mandate for a memorial cat. Every unresolved transaction reaches follow-up. |
| Amount change races a reminder or renewal | F4, F9 | One effective agreement version for the period and a matching message. |
| Withdrawal races public name activation | F3 | A withdrawn name remains absent after delayed confirmation. |
| Gift recipient already pays for the same animal | B2, L1 | Independent gift history, no automatic new recurring agreement. |
| Correction arrives after an annual statement | F5, L2 | A traceable adjustment and reviewed replacement statement. |
| Device loses acknowledgement during deployment | R1, R2, R4 | Recover one saved revision without discarding later edits or replaying delivery. |

### 5 · Architecture and technical debt

#### A1 · The payment simulator is part of reporting and operations

**Source review.** A search found references to the local provider events table in 13 TypeScript files across src, worker and ops, including schema and simulator code. [Contribution history](../src/lib/server/supporters/impact.ts), [farewell follow-up](../src/lib/server/animals/farewell.ts), [delivery](../src/lib/server/supporters/delivery.ts), Kai and admin reports read it directly. [Checkout](../src/lib/server/payments/giving.ts) and [gift purchase](../src/routes/%5Blocale=lang%5D/schenken/+page.server.ts) deliberately restrict payment submission to local simulation.

**Change.** Keep that restriction until genuine providers are implemented and verified. Introduce a provider-independent event record containing provider, account, event identity, reference, occurrence, receipt time, amount, currency, period and outcome. Define uniqueness within the provider’s documented identity scope. Keep original evidence and adapter-specific translation separate from financial decisions. Move readers incrementally to shared queries.

**Acceptance.** Replay a synthetic payment lifecycle through two fake adapters with overlapping external reference strings. Confirm independent evidence, identical business decisions and no double counting. Compare the simulator's historic reports before switching readers. Require provider-specific sandbox evidence before live activation.

#### A2 · Member pages share a much larger data load than they display

[Account loading](../src/lib/server/payments/giving.ts) retrieves plans, received gifts, credits, direct records, cats and full contribution history. The [overview](../src/routes/%5Blocale=lang%5D/mein-bereich/+page.server.ts) spreads that result and adds more lookups. The [plans component](../src/lib/components/account/Plans.svelte) renders the individual payment list only in billing mode. S2 addresses aggregation. This finding concerns unnecessary dependencies and data transfer on unrelated routes.

**Change.** Give the overview, sponsorships and billing pages explicit response types and narrow queries. Keep amounts and dates authoritative through shared business queries. Load detail only on the page that uses it. Track query counts and serialized response size for representative long histories.

**Acceptance.** With years of synthetic transactions, verify the overview still displays an accurate total without returning all entries. A failed optional editorial lookup must not prevent donors from reaching their agreements.

#### A3 · Unrelated workflows depend on payment modules

[Supporter updates](../src/lib/server/supporters/updates.ts) imports the generic notice enqueue helper from payment processing. Questions, preferences and account routes import member navigation from [giving](../src/lib/server/payments/giving.ts). [Sponsorship operations](../src/lib/server/payments/sponsorship.ts) combine database changes and SvelteKit form parsing. This makes reusable Kai operations and isolated tests harder to implement.

**Change.** Extract notice scheduling, member navigation and framework-independent sponsorship operations as their next consumers are changed. Keep authorization at the service boundary and reuse the caller’s transaction for writes and queued notices. Keep route redirects and translated error presentation in the application adapters. Avoid a full rewrite.

**Acceptance.** Exercise the same operation through the admin UI and a typed K3 tool in a disposable environment. Compare persisted state, approvals and audit events. Verify that rolling back a business update also rolls back its notification.

## Consolidated implementation roadmap

This is the single delivery order for all 59 findings. Each ID has one primary work package. Related packages share tests and services. A phase can start once its dependencies are satisfied. Independent work in the same phase can proceed in parallel. The earlier audits retain their evidence and acceptance criteria.

**P0** establishes release safety and financial correctness. **P1** completes the operating workflows required for the capabilities being launched. **P2** improves scale and maintainability after the relevant contracts are stable. Any P2 prerequisite of a feature being released moves forward with that feature. The roadmap concerns stability work only. Product launch still depends on the [product plan](product-plan.md), including real payment provider support.

### Decisions to record before implementation

| Owner | Decision | Recommended starting position |
| --- | --- | --- |
| Pascale and association lead | Restart during remaining paid time, late payments and refunds | Preserve the paid term, defer new billing until expiry and show arrears explicitly. Review refund effects individually until a policy is approved. |
| Association lead | Recognition, receipts and annual statements | Keep recognition voluntary and removable. Distinguish immediate confirmation from annual statements. Define eligibility and reachable recipients before promising delivery. |
| Operations lead | Recovery targets, retention and editor continuity | Test the proposed four-hour recovery and 24-hour recovery point. Agree retention by record category and name a recovery owner. |
| Engineering and association lead | Provider readiness and permitted automated actions | Keep live collection disabled until settlement evidence is approved. Start Kai with read-only operations and require human approval for consequential actions. |

### P0 · Protect existing records and correct the financial lifecycle

| Package | Primary findings | Depends on | Work and completion evidence |
| --- | --- | --- | --- |
| 01 · Recovery and release baseline | R10, R11, T3, T4, T5 | None | Release owner rehearses a full restore, populated upgrade and compatible rollback. Match the database, media and running image to one manifest. Block promotion on inconsistencies. |
| 02 · Sponsorship identity and terms | F6, F7, D1, D2 | 01 before migration | Data and payments engineers define shared eligibility and period queries, stable sponsorship identity and versioned terms. Compare old and new results per donor and cat. Investigate discrepancies before adding constraints. |
| 03 · Event evidence and reconciliation | A1, F1, F4, E2 | 02 | Payments engineer separates provider evidence from the simulator, implements period-specific expectations and gives Pascale audited investigation and resolution actions. Replay late and conflicting events without accidental second collection. |
| 04 · Renewal and cancellation transitions | L1, L2, L3, E1, F9 | 02, 03 and approved terms | Payments engineer verifies restart, arrears, refund handling, out-of-order failures and reminder corrections against the same period state. Match balances, access windows, messages and administrative reasons. |
| 05 · Consent and personal follow-up | B1, F3, F2 | 02 | Member and admin teams preserve explicit publication preferences and include direct donors in farewell outreach. Test withdrawal during settlement and repeated memorial processing before publishing names or migrating real sponsors. |

**First implementation slice.** Turn the four original reproductions and seven new diagnostics into permanent tests. Keep the competing-renewal safeguard green. For ambiguous outcomes, record the current observation separately until the association approves the desired rule. Start package 01 in parallel. Use additive migrations, compare both representations, switch readers gradually and retire obsolete writes only after reconciliation.

**P0 exit.** Reconcile opening and closing totals, refunds, coverage periods and outstanding cases on an isolated upgrade. Demonstrate staff recovery of a disputed order and a full service restore. Do not treat local simulation as provider certification.

### P1 · Make daily operation dependable

| Package | Primary findings | Depends on | Work and completion evidence |
| --- | --- | --- | --- |
| 06 · Worker and service boundaries | A3, T2, R4, R5, R6 | 01, shared operations from 02 | Platform engineer validates enabled dependencies before consuming work. Prove long-running ownership, interrupted final-attempt recovery, bounded cancellation delays and transactional notices. |
| 07 · Delivery and confirmations | T1, R9, B3 | 06 and approved receipt policy | Delivery owner verifies each enabled mail purpose, failure reporting and uncertain outcomes in an isolated inbox. Record approved delivery evidence before enabling the corresponding production feature. |
| 08 · Donor management and annual statements | F8, F5, B2 | 02–05, 07 | Donor team rehearses corrections, switch history, expiry continuation and a year-end dry run. Verify imported and online records reconcile once and exceptions reach Pascale. |
| 09 · Editorial launch data | C1, C2, C3, T6, R12 | 01 | Editorial team rehearses a clean import with stable region, archive, provenance and workflow fields. Verify original dates, revised drafts, translations, public lists and sitemap. |
| 10 · Offline capture and media | R1, R2, R7, R8, R13 | 06 for background processing | Editor and media teams test delayed acknowledgements, storage failures and interrupted imports. Recover valid drafts and prevent duplicate or orphaned media. Offline form fixes can begin immediately. |
| 11 · Operational ownership | T7, T8, T9, T11 | Start immediately, verify with 01 and 06 | Technical maintainer and association lead assign update, retention and recovery responsibilities. Record a device handover rehearsal and browser coverage exceptions. Use the maintenance calendar above. |

**P1 exit.** Run guest, member, gift, direct donor, editor and farewell journeys with synthetic records. Verify phone, tablet and desktop behaviour and document any physical-device gaps. Confirm all enabled mail destinations, import approval, operational ownership and provider sandbox results. Require a separate release decision before live deployment.

### P2 · Improve scale and simplify change

| Package | Primary findings | Depends on | Work and completion evidence |
| --- | --- | --- | --- |
| 12 · Financial and account query efficiency | S1, S2, S4, S5, A2 | 02, 03, 08 | Normalize imported entries as part of 08 when required for statements. Then measure and page account and administrative reads, compare incremental and complete settlement reports, and preserve period totals. |
| 13 · Public catalogue and editorial presentation | S3, R3, T10, C4 | 09 for data changes | Public site team tests the actual catalogue query, implements stable continuation and direct lookups, and transfers curated copy into managed records. Verify changing lists, renamed cats and shared links. |
| 14 · Kai and reusable workflows | K1, K2, K3, T12 | 06, 11 and authoritative domain operations | Admin team replaces wording-dependent decisions, separates conversation state and introduces typed MCP reads, drafts and confirmed actions in that order. Verify parity with manual workflows and continued operation without model availability. |

**P2 exit.** Compare measured response sizes, query counts and processing times with pre-change baselines. Demonstrate that changing display text, a future offer or an editor workflow leaves historical business outcomes intact.

### How to close a package

Record the owner, linked finding IDs, approved policy decisions, implementation change, automated regression results, operational evidence and recovery procedure. Mark each package as planned, in progress, verified or deferred with a reason and review date. Evidence collected during an audit does not count as a completed fix.

## Implementation status · 26 December 2026

See [production readiness](production-readiness.md) for remaining implementation, external access, approval and operational gates.

| Package | Owner by role | Status and next evidence |
| --- | --- | --- |
| 01 | Release owner | Local drill verified. Full private media restore and compatible image rollback remain open before promotion. |
| 02 | Data and payments | Verified locally against populated upgrades and synthetic payment evidence. Reconcile imported terms before live cutover. |
| 03 | Payments | Simulator and audited case resolution verified locally. Require provider sandbox certification before collection. |
| 04 | Payments | Renewal, arrears, refund and cancellation rules verified locally. Require provider cancellation and delivery confirmation before launch. |
| 05 | Member and admin | Verified locally. Recheck existing recognition and active direct donors before importing live data. |
| 06 | Platform | Local worker checks verified. Rehearse SIGTERM draining and monitor queue age during the next controlled rollout. |
| 07 | Delivery owner | Invitation recovery verified locally. Guest and member receipts verified in simulation. Live destination approval remains open. |
| 08 | Donor team | Direct maintenance, gift continuation and annual review verified locally. Require Pascale’s sign-off and approved live destination. |
| 09 | Editorial team | Identity, revisions, filters and import rehearsals verified. Review the separate production manifest at cutover. |
| 10 | Editor and media teams | Offline capture, retry, cleanup and import interruption verified in isolation. Check installed devices at handover. |
| 11 | Maintainer and association lead | Inventory and runbooks prepared. Confirm named operators, physical devices, retention decisions and hosted dependency review. |
| 12 | Data and payments | Verified locally. Compare incremental and forced settlement on provider sandbox volumes before collection. |
| 13 | Public site and editorial team | Verified locally. Check curated IDs against the final production archive and watch revision query cost as the catalogue grows. |
| 14 | Admin team | The [Kai guide](assistant-workflows.md#internal-mcp-operations) covers all 16 K3 catalogue tools and the single reviewed invitation. Require a separate approval design and new evidence before expanding delivery scope. |

## Implementation log

The entries below supersede the audit snapshots as changes land. A passing baseline describes the earlier behaviour and does not establish a fix.

### Regression baseline · verified locally

Preserved all eleven diagnostic scenarios in the payment and farewell integration suites. F2 runs inside the existing concurrent farewell case. The other ten run independently. All 54 integration tests passed on a fresh isolated database. Convert the characterization assertions to the intended rules in their owning slices. The underlying application baseline also passed type checks, lint, 53 unit tests and a production build.

### 01 · Local recovery and release gates implemented

The local recovery drill upgrades a populated 0040 fixture, compares financial, consent, job and direct donor aggregates, restores a PostgreSQL dump and a synthetic Garage object separately, and repeats the upgrade. CI runs it with pnpm exec tsx ops/checks/recovery.ts. The initial local drill passed in 837 ms. Release rendering now checks named Dockerfile sections, requires a commit-specific local image tag and checks the requested revision. Migration setup compares journal entries and SQL hashes. Web readiness and worker startup check representative schema dependencies. Updated staging instructions are in the README. Type checking, lint, build and 54 unit tests passed.

Still required before live release under R10 and T4 are a timed restore from production backup volumes with a complete media manifest, recording actual deployed image IDs and a compatible container rollback. The synthetic drill cannot establish those operational facts.

### Confirmed policy changes

Wait for the paid term to end before a new recurring charge. Hold settlements at least one full period late for review. A monthly refund pauses collection for staff review and preserves paid history and recognition. Send one overdue email per missed renewal and cancel if still unpaid two weeks after sending. Preserve the existing seven-day shared timeline grace period.

### 02 · Sponsorship identity and paid evidence

Migration 0041 adds a shared sponsorship view, preserves a direct relationship ID through a confirmed switch and records effective monthly terms. The upgrade rejects mismatched historical coverage and switch evidence. New coverage must match an accepted positive CHF entry by contract and period. Gift prices are independent from monthly offers and settlement uses the original quote. Backfilled terms reflect paid amounts and the known upcoming choice. Earlier unsaved edits cannot be reconstructed.

D1 and D2 now have permanent negative and positive checks. The populated 0040 upgrade, restore and re-upgrade passed in 899 ms. All 55 integration tests, 54 unit tests, lint and type checks passed. The upcoming lifecycle slices will consume the new views.

### 03 · Payment evidence and review

The journal now has a shared event view, separate provider reference namespaces for the two simulated methods and one replay path for staff, workers and members. Simultaneously pending contradictory evidence goes to review. New admin controls distinguish rechecking from an audited resolution, reject stale evidence and require provider confirmation before allowing a new attempt. The original, last paid and next amounts are labelled separately. The F4 diagnostic now verifies the correct mismatch reason.

All 58 integration tests and 54 unit tests passed, with clean lint and types. The populated upgrade exposed a conflict between the paid-entry guard and the new provider metadata backfill. The migration now permits that column alone during backfill and restores the guard within the transaction. Recovery passed in 863 ms. No live adapter was introduced. A1 still requires provider-specific identity and settlement checks before any live collection.

### 04 · Renewal lifecycle and overdue notices

Migration 0043 blocks a second monthly checkout through the paid end date. A full-period-late settlement requires review. Monthly refunds pause further collection until an editor documents a resolution. History and public recognition stay intact. The earliest qualifying failure fixes the grace deadline and an advance reminder can be corrected when the donor changes the amount.

The worker now queues one overdue email per unpaid period. A successful SMTP handoff starts a 336-hour window. At the deadline the worker checks the same period, pending provider events and review holds before queuing the existing cancellation operation. Failed or uncertain handoffs require attention and do not start a timer. An accepted historical notice without a timestamp receives a fresh 14 days from migration. The existing seven-day access rule is unchanged. Verified on the local simulator and Mailpit only.

All 62 integration tests passed including concurrent scans, failed delivery, recovery, early and due deadlines, changed amounts and refund review. The reminder and member journeys passed eight Chromium and WebKit checks. The integration run caught an interaction with immutable editorial delivery history. Timestamp writes are now restricted to payment notifications. The populated recovery drill passed in 1,166 ms.

### 05 · Consent and personal follow-up

Migration 0044 tracks recognition revisions without keeping deleted display names. An old account form cannot republish a withdrawn name. Checkout retries can withdraw their own consent before or after settlement, without removing later account edits. Older published names have no proven checkout origin, so changes to them require the account controls.

Farewells include current invited and accepted bank-transfer sponsors exactly once, with separate manual contact instructions. Drafts, expired terms and completed switches are excluded. Recording a farewell closes ongoing direct access while preserving earlier posts.

All 63 integration and 54 unit checks passed, together with lint and type checks. The expanded recovery drill compared individual entries, coverage intervals and open cases. A CHF 12.50 partial refund against CHF 50 left CHF 37.50 and a collection hold after both upgrades. The drill took 905 ms. Applied migrations through 0044 to the verified local development database. The complete browser run is in progress.

### 06a · Worker startup and service boundaries

The worker now validates the database, secret, media credentials, origin, renewal lead and isolated Mailpit destination before consuming jobs. Storage and multipart clients are constructed once. Migrations need only database configuration. Live delivery remains gated. Member navigation, transactional notices and sponsorship edits now have independent entry points. Form parsing and redirects stay in the route.

All 63 integration and 54 unit checks passed, together with lint and types. The configuration test covers missing storage, an unsupported SMTP destination and valid local and staging configurations. The P0 browser run passed the workspace, direct donor and assistant groups and is continuing through the remaining journeys.

### 06b · Job ownership and cancellation capacity

Workers renew active leases every 15 seconds and fence completion by lease and deadline. Video processing checks for loss of ownership between external steps. A fifth interrupted attempt becomes a distinct review item. The editor dashboard shows terminal failures by job type. Normal workers reserve independent capacity for stops, notices, media and other jobs. The scheduler reports queue delays, slow handlers and a staging heartbeat. One-shot and drain modes stay serial for reproducibility.

On deploy send SIGTERM and allow active handlers to finish before stopping the old container. A lost lease cannot recall an external request already in flight. Inspect the provider or mail log before replay. Never infer delivery from an exhausted job.

All 65 integration and 54 unit checks, types, lint and build passed. Tests include simulated lease loss, renewal beyond the original deadline, a concurrent stop and a fifth interrupted attempt. The first full browser run lacked FFmpeg and the incomplete editor fixture affected later tests. Full runs now check that dependency first and isolate editor data. A fresh run is underway with temporary local FFmpeg.

### 04 follow-up · Evidence arriving before dispatch

When new evidence arrives between scheduling and dispatch, suppress the overdue message until reconciliation. An unpaid agreement can reuse its single suppressed job after the evidence clears. A failed, uncertain or accepted handoff never takes this path. The new race test exposed an incorrect sending timestamp for suppressed messages and now passes. All 66 integration tests, 54 unit tests, types and lint passed.

### 07a · Direct invitation recovery

Migration 0045 records a reference, donor version, handoff outcome and time for each invitation without copying its content or address. Confirmed refusals allow a retry. Ambiguous submissions and interrupted attempts remain locked against a second send. After checking mail logs Pascale can confirm acceptance or withdraw. Recovered access expires from the original attempt. A late reply cannot reverse withdrawal. Pre-upgrade sending records enter review with a newly assigned reference, so match those by the original time and address.

All 69 integration tests and 54 unit tests passed, including lost replies, interruptions, stale confirmation and withdrawal. The Chromium invitation journey passed at 390, 820 and 1440 pixels and matched the message ID in Mailpit to the recorded attempt. Types, lint, build and the 1,076 ms recovery drill passed. Applied 0045 locally. B3 still requires the association’s receipt decision. T1 requires confirmed destinations and release approval before live delivery.

### 06 follow-up · Video capability and full regression results

A build of FFmpeg without libwebp rejected valid uploads during the first editor rerun. Workers now leave videos unclaimed when a required encoder is missing and continue cancellations and other jobs. Restore the codecs and restart the worker. The full browser runner also checks libx264 for generating video fixtures. The existing project binary in .local/bin contains all required codecs.

All 70 integration tests and 55 unit tests, lint, types and build passed. Across clean group reruns all 78 browser checks passed, including 68 site tests, six workspace checks, one direct invitation, one assistant and two editor journeys. The editor journey covered the complete video workflow and farewell. The payment link contrast assertion now targets the link specifically because the contribution form has its own button. Tests used Chromium and WebKit with synthetic records, local email and simulated payments.

### 07b · Guest and member donation confirmations

The association approved an email and on-screen confirmation for both groups. Migration 0046 stores the guest address against the order without making an account. A guest checkout now requires a valid address. A repeat request cannot change its destination. Verified members use their account address. The existing owner-only payment result page shows settlement. One transactional notice per accepted ledger entry covers general and campaign donations. An annual certificate is separate. Older anonymous orders without a destination cannot be emailed retrospectively.

Applied locally. All 72 integration tests and 55 unit tests, types, lint, build and the 1,081 ms restore drill passed. Ten Chromium and WebKit payment and beneficiary checks passed, including an actual guest confirmation in isolated Mailpit. No live mail was sent.

### 01 and 09 · Verified source archive and clean reset

On 26 December all 149 URLs from the current public sitemaps matched the 20 December archive after URL normalization. Checked the ZIP for corruption and verified 1,973 asset sizes and digests. The baseline pins revision 00f35d3, contains 2,000 files including the approved selections and preserves unreviewed sources outside the website. It does not assert byte-for-byte freshness of the live site.

Coolify’s standalone kh-source-archive has no public domain. The local and server archive SHA-256 values matched before and after deployment urhrcp7scpdii3vymzjrtyls. The failed empty Compose probe was removed. The [staging recovery runbook](../ops/backup/README.md) covers the separate read-only restore job. No existing stage was reset.

The local fresh database drill restored 143 profiles, 189 stories, five pages and zero payments and refused a repeat run. The two additional import drills preserved existing edits and skipped duplicate publications. Database and media recovery for real production changes, live rollout and compatible rollback remain separate gates.

### 01 · Production backup activation prepared

Production is empty and the live profile is disabled. [Activation instructions](../ops/backup/README.md) cover the first live release. Daily verified PostgreSQL 17 base copies and continuous WAL archiving use a separate volume. New primary media writes preserve checksummed versions on private storage before publication. No production data was copied. The isolated Docker drill recovered a commit made after the full backup into a second PostgreSQL instance from archived WAL. An initial replication network denial led to using a shared private socket. All 72 integration tests and 56 unit tests, checks and lint passed, including damaged media detection and concurrent writes.

**Post-launch task, release owner.** Add independent off-server retention and a restore rehearsal. The association chose local and Coolify source copies for now. A single server loss could still destroy all live records. The public source archive cannot recover private records.

### 07c · Mail activation

Contact, supporter notices and gift invitations now use the production mailbox binding only on the approved origin. Set KH_CONTACT_INBOX to the association contact destination. Configure the sender and relay in Coolify. Set KH_MAIL_APPROVED=yes only after mail acceptance checks. Missing settings stop production startup. The local and staging sinks remain isolated. Live provider acceptance remains a go-live check. No real messages were sent.

All 72 integration tests, 57 unit tests, 20 Chromium and WebKit delivery and giving journeys, build, types and lint passed.

### 08a · Gift continuation

A received gift offers a separate monthly checkout after the last covered Zurich day. An existing sponsorship links to management, a pending order links to its status and an unavailable or memorial cat keeps history only. No recurring agreement is created by gift expiry. The test caught a reserved PostgreSQL time identifier and passed after the timestamp was named explicitly. All 72 integration tests and 57 unit tests, types and lint passed.

### 08b · Direct donor maintenance

Migration 0047 keeps previous bank sponsorship terms, normalizes accepted donor history and stores new transfer evidence by unique reference. Corrections supersede an entry without deleting it. Editors can correct name, address and phone, end or pause an arrangement on a specific day, restart after a gap and record changed amounts. The verified login identity stays locked. Contact updates and evidence changes require a current version and editor authorization. No maintenance operation authorizes online collection.

All 73 integration checks passed including a gap, preserved messages, duplicate reference, correction and subsequent online switch. The donor browser journey, build, types, lint, 57 unit tests and populated recovery drill passed. Applied 0047 locally.

### P1 08c · Annual review

Migration 0048 and Beiträge → Jahresabschluss group signed accepted CHF entries by recipient and Zurich payment year. Gifts credit the buyer. Current linked transfer evidence counts once. Review pending imports separately. Resolve open cases, changed recipients and cross-year refunds manually. Verify guest identity and suspected duplicate transfers against source documents.

Set KH_STATEMENT_APPROVER to Pascale’s editor user UUID in Coolify only after approving the email text and checking a dry run. Without it the review stays read-only. Closed years require individual sign-off. The worker rechecks evidence, records SMTP acceptance separately from ambiguous or rejected submissions and suppresses automatic retries. Check mail logs for exceptions. Compare prior approvals with corrected totals including rows that disappeared entirely. No live mail issued.

74 integration and 57 unit checks passed, including a simulated buyer, guest, transfer, partial refunds, year boundary, concurrent evidence changes and repeat delivery. Type, lint and populated upgrade/restore passed. Live verification and policy sign-off remain open.

### P1 09a · Workflow state

Migration 0049 exposes stable closed, withdrawn and new_message values. Translation and reuse share the same eligibility rule. Workshop history retains the closed campaign and localizes labels in the component. Deploy the matching application and view together. A never-opened campaign proved invisible by design, so the regression creates a released campaign past its closing time. All 75 integration tests, 57 unit checks, type, lint and populated restore passed.

### P1 09b · Launch catalogue and archive

Migration 0050 preserves source, archive flag, original date, import time and region separately. Unknown regions appear in the editor list for review. Resolve them in story_origin after checking the original. Fixture labels follow animals across revisions. Production web and worker connections select kh.publication=production. Only exact approved profile, memorial and story revisions in publication_manifest qualify for their public lists and sitemap. Before cutover, use a separate production database, compare the proposed entity and revision list with Pascale, record her approved_by identity, and repeat approval for replacements. Keep the staging import commands isolated. The manifest is empty by default. This check covers the catalogue and diary, not an authorization boundary for private media.

CI now packs the archived assets and rehearses both imports against disposable databases. Review source hashes, expected counts and editorial rationale together in ops/checks/catalogue-review.json. Local rehearsal published 140 profiles with 413 photos and retained both existing drafts. The regional run published 187 stories, 94 images and four pages. Both repeats added zero. Verified populated restore, 76 integration tests, 57 unit tests, type, lint and 16 browser checks across Chromium and WebKit. Production curation and sign-off remain open.

### P1 10a · Offline saves

Snapshot text, files and revision before storage permission. A delayed response clears only that revision. Count failures produce an unknown count. On a lost reply, retrying checks the stored scoped record including every file byte, active token and continued existence. No draft content returns to the shell. Four Chromium/WebKit tests covered delayed replies, edits, duplicate attempts, conflicting bytes and device switching. Type, lint and 57 unit tests passed.

### P1 10b · Independent transfer cleanup

Migration 0051 adds expiring cleanup ownership, retry time and failure count. The API rejects attempts to resume retired multipart keys while completed draft receipts remain readable. After five failures inspect storage access and the affected rows, then reset failures and retry_at after repair. The six-transfer test held the oldest back, acquired a fresh row lock during storage access and cleared the remaining five. All 77 integration checks, 57 unit tests, type, lint and populated recovery passed.

### P1 10c · Recoverable video output

Migration 0052 records output IDs before either write. A successful conditional attachment retires the stage. An interrupted or superseded output becomes eligible after 24 hours, with a playback reference check and repeatable storage deletion. Timeout, checksum disagreement and infrastructure faults go through the bounded job retry path. Recognized invalid input and duration violations remain visible as rejected. Passed 79 integration checks (including invalid bytes, injected timeout, failed output, discarded draft and preserved playback), populated recovery, 57 unit tests, type and lint.

### P1 10b follow-up · Multipart binding

The end-to-end web adapter rejected an array passed through the database driver's JSON helper even though direct SQL tests passed. Bind manifest and parts as serialized text and convert explicitly in PostgreSQL. Rebuilt and passed both Chromium editor journeys, including interrupted offline upload and two-device passkey recovery.

### P1 10d · Interruptible Instagram import

Migration 0053 introduces expiring ownership and per-source staging. The worker performs network requests outside database locks, verifies original checksums before reuse and commits private posts individually. Cursor advancement requires the same claim after the page completes. A later failure leaves the cursor for replay. A seven-day sweep handles abandoned assets after checking references. Editorial approval stays separate. Recorded responses proved that a failed second download resumed without reprocessing the first, the account row remained lockable, and cleanup skipped a referenced asset. A second account also exposed an unscoped test cursor assertion which now selects the intended handle. Passed 81 integration and 57 unit checks, type, lint and populated recovery. No live Instagram calls.

### P1 11a · Runtime and update review

The technical maintainer owns monthly dependency reviews. The release owner covers absence and escalates urgent vendor notices the same day. Record affected versions, decision, test evidence, rollback and a review deadline no later than the next monthly review for each exception. Include PostgreSQL, storage, FFmpeg and system packages alongside JavaScript, Node, authentication and CI. Dependabot proposes changes monthly. No automatic merging. Keep one independently reversible update per review.

CI captures the dependency tree, lock hash, tool versions, actions and resolved Node base tag for 30 days. Save the actual deployed image digest and inventory with each release. Run node ops/checks/runtime.mjs locally. Verified Node 22.21.1 and pnpm 10.34.10, deliberate mismatches, frozen lock validation, dependency listing, production build smoke, type, lint and 58 unit tests. Verify the first hosted inventory and first dependency update in CI before relying on alerts.

### P1 11b · Retention inventory

See [monthly record review](../ops/retention.md) for roles, age definitions, protected records, approved temporary storage windows and decisions still open. Verified the read-only CLI locally. A synthetic year-old job remained protected against replay, its identifier was absent from the report and all age buckets reconciled. Passed 82 integration tests, 58 unit tests, type and lint. No general purge enabled.

### P1 11c · Handover and coverage

[Editor handover](../ops/editor-handover.md) covers authorization, alternate credentials, inaccessible local notes, recovery and release evidence. On 26 December 2026 the automated replacement drill passed with virtual Chromium authenticators in 8.3 seconds. The broader editor journey passed in 2.3 minutes. No physical devices or live operators participated. Schedule the real rehearsal and confirm named operators before launch.

Extended the direct donor test through annual review at 390, 820 and 1440 pixels. Verified member refusal, a read-only preview, explicit approval, one accepted submission to Mailpit and no second approval button. The approver is set for disposable tests only and defaults to empty in the validated production Compose overlay. Type, lint and all 58 unit tests passed.

### P1 verification · 26 December 2026

The complete local browser run passed 78 of 80 checks. Chromium and WebKit both identified the old URL-derived archive fixture. Updated the fixture to set archive membership explicitly and verified an undated archived article omits datePublished, then uses a supplied original date with a changed source URL. Both targeted reruns passed. The expanded annual review journey also passed separately. All 80 scenarios now have passing local evidence across the main run and reruns. This is emulation with synthetic data and isolated delivery.

Keep live backups inactive until cutover. Still required for launch are the curated production manifest, provider sandbox and approved mail configuration, operator assignments, physical handover, live volume verification and separate release approval. Independent off-server storage remains a post-launch action.

### P2 12a · S1 and A1

Migration 0054 records changes to event, ledger and case evidence transactionally. The first run and weekly verification rebuild all dates. Other runs process affected Zurich dates and yesterday, preserving untouched check times. New simulator events use provider, account and external identity for replay, separate from the common internal UUID and business reference. Historical receipt times stay unknown. Both local payment methods can reuse an external ID without sharing a booking. Keep real adapters disabled pending provider-specific certification.

A late refund matched the full rebuild across all report rows. Conflicting replay failed, identical concurrent deliveries returned one identity. Passed 83 integration and 58 unit tests, type, lint and populated upgrade/restore.

### P2 12b · S2, S5 and A2

The overview reads a single financial summary plus the direct relationship and cat list. No plan rows, receipt list or imported history leave the financial summary. The synthetic 101-payment overview with no linked donor required three queries in this service and serialized below 1 KiB. Route-level editorial cards and messages remain separate. Agreements omit payment rows. Billing skips the cat and gift lists. Billing and impact aggregate and page in one SQL snapshot with 25 details per page, ordered by occurrence and entry ID. Earlier bank transfers use the normalized current evidence and their own cursor. They remain separately labelled.

Verified 101 tied-date payments, 40 same-day transfers and out-of-scope cursors. Passed 85 integration and 58 unit tests, type, lint, production build and the Chromium direct and monthly journeys.

### P2 12c · S4

The search selects 25 orders by immutable creation time and UUID. It shows a matching reference when supplied and otherwise prefers an open issue within each order. Open the order for its event history. Search parameters survive continuation and a new search clears the cursor. The case review and settlement panels remain separate.

Tested 27 matching orders and 110 newer events on one order. The oldest match was reachable, each order appeared once and a specific earlier reference remained searchable. Passed 86 integration tests, 58 unit tests, type and lint.

### P2 13a · S3 and T10

Checkout validates the UUID and requests one visible, available profile by ID. Removed the independent in-memory filter and its unit test after moving the cases onto the production database query. The 28-profile fixture covers the sixth birthday in Zurich, an unknown age, accented duplicate names, combined facets, both directions, ties and index parity across two batches. Hidden, unavailable and malformed IDs fail closed. Passed 87 integration tests, the remaining 57 unit tests, type and lint.

### P2 13b · R3

Public continuations identify the last record and the revision of the ordered result. The database locates that record in the current filtered order. Album hydration reads the selected IDs in the same repeatable-read snapshot. The revision check still visits matching keys, so measure it before scaling further. A changed order offers a localized refresh and restores the nearest surviving card. Shared page links remain cumulative.

An early refresh race in Chromium led to deferring the reset through navigation. Four Chromium and WebKit checks then passed including unlisting an earlier cat, publishing a story between requests, changing filters, failed requests and Back. The database regression also checks reordering and the former boundary record. Type, lint, build, 87 integration and 57 unit checks passed.

### P2 13c · C4

Migration 0055 stores 96 short introductions and three leads by archive identity and locale. Original source text guards editorial overrides. New copy and unapproved translations use normal fallbacks. The home cover alternative follows the original animal and eligible photo. The seed can run before archive import.

Verified duplicate names, renames, edited source, replacement covers and missing translations. The populated recovery drill, 88 integration tests, 57 unit tests, checks, lint and four Chromium and WebKit journey cases passed. Applied locally.

### P2 14a · K1 and K2

The guide chooses fields in a fixed order by task and uses live file, consent and checkbox state. Labels and DOM position no longer decide consent or visibility. Detailed edits and server form processing use the same sponsorship rule. Public model edits remain restricted by the shared dialog schema. Field constraints and final authorization stay with the existing form and domain validators.

Checks, lint, 57 unit and 88 integration tests passed. Chromium passed Kai and both full editor journeys including moving and renaming the visibility control before hiding the profile.

### P2 14b · T12

ConversationJournal owns save coalescing through Recorder, revision-aware removal, restoration, abandonment and optional reload hints. ConversationJobs cancels and invalidates earlier requests when tasks change, history is restored or the editor leaves. Stored draft formats are unchanged.

Wrote lifecycle regressions before extraction. A delayed result cannot replace the restored draft, failed saves prevent restoration and stale deletion skips file cleanup. Checks, lint, 59 units and six workspace browser cases passed across Chromium and WebKit.

### P2 14c · K3 read-only pilot

Kai handles the German region and sponsor threshold question locally and calls search_cats over an in-process MCP connection. The admin list has a direct route using the same authorized service. Each page contains at most 25 listed profiles, counts and opaque IDs. The query combines started member relationships with unlinked direct invitations and counts a switched person once. Audit records contain filters and the actor. Hosted writing and translation suggestions now use schema validation directly.

Verified discovery, revoked elevation, manual parity, threshold boundaries and switched identity in 89 integration tests. Checks, lint and 59 units passed. The first Chromium run exposed the generic profile component taking precedence over the new static page. Corrected route ordering and reran the Kai journey successfully.

### P2 14d · K3 drafts and previews

Kai resolves the local request to a protected cat chooser. The editor selects an identity by name, location and ID. The preview tool and manual route use the same audience and distinguish former sponsors from current sponsors. They return only counts and a local editable template. Edits are temporary and the preview neither queues messages nor changes profiles. No recipient identity goes to a model.

89 integration tests passed including active-to-former transitions, unchanged notice count and matching manual results. Lint and 59 units passed. Removed a deprecated template tag before the successful build and Chromium journey with two same-name cats in different locations.

### P2 14e · K3 confirmed invitations

Only the confirmed invitation form supplies a delivery capability to send_reviewed_invitation. The normal tool connection cannot discover or call it. Manual and Kai actions share executeInvitation. The session-bound approval covers the editor, action, donor version, contact, terms, history and rendered mail. Execution rechecks elevation, locks the donor and linked animals and checks the reviewed inputs. The unique version identifies the request. An audited claim links to one delivery attempt and message ID. A retry returns the recorded status, including pending or uncertain. Interrupted delivery stays in the existing manual review workflow. No bulk operation is enabled.

Verified session change, revocation after review, recipient edit without a version bump, concurrent manual and MCP confirmation, replay after version rotation, uncertain SMTP handoff and a single audited success. Checks, lint, 59 units, 91 integrations and the Chromium direct migration journey through Mailpit passed.

### P2 14f · K3 planner parity

The weekly update planner assembled its candidates from online payments and gifts only. It now includes started direct terms, groups by member and animal and applies the same current access check as the sponsor search. Unlinked invitations have no member inbox and remain outside the planner. Verified an active linked donor appears once and leaves the plan after expiry. Passed type checks, lint, 59 units, 91 integrations and the populated upgrade, restore and re-upgrade rehearsal.

### P2 exit measurements and recovery

Compared the pre-P2 service implementations at `30ce8c4` on the same disposable migrated PostgreSQL database as the updated services. Used the 101-payment tied-date fixture in [payments.test.ts](../tests/integration/payments.test.ts), without a linked direct donor. Counted PostgreSQL client statements, measured UTF-8 bytes from JSON serialization and took the median of 11 sequential calls after one warm-up per variant. These times describe a local sample. They exclude network and browser rendering.

| Service | Statements before → after | JSON bytes before → after | Median elapsed before → after |
| --- | --- | --- | --- |
| Member financial overview | 6 → 3 | 25,067 → 88 | 2.67 ms → 1.30 ms |
| Unchanged settlement run | 5 → 6 | No response body | 2.39 ms → 1.71 ms |

The overview retained the CHF 1,515 total. Details remain reachable on the paged billing screen. Settlement adds a verification check and limits routine writes to affected dates and yesterday. A first run or weekly full scan costs more. The regression for late evidence compares complete results separately. Contribution terms retain the original amount after changing the next payment. Moving and renaming controls still produces a hidden, unavailable draft and leaves the published record unchanged pending approval.

**Recovery.** For a reporting mismatch, retain evidence, run the existing forced verification path and compare per-day issues before relying on the report. Refresh a stale public list from the nearest remaining entry. Correct curated copy by archive ID and locale through a forward migration. For Kai failures, open the underlying editor task directly. Restore saved work through Chats. Before retrying an interrupted invitation, reconcile the original message ID in the protected delivery review. An unresolved handoff stays pending review. Never retry by deleting the attempt.

### P2 verification · 26 December 2026

All 80 cases in the configured browser suite passed across the supported project matrix. This included six workspace cases, one direct migration, one Kai journey, two editor cases and 70 site cases. After planner parity landed, rebuilt and reran the affected Chromium Kai journey successfully. Final checks passed with 59 unit tests, 91 integration tests, lint, type checks and the populated recovery drill. Build warnings include deprecated template syntax in the generated SvelteKit root. Track this with framework upgrades. No staging, live payment or production mail operations formed part of this verification.

### K3 extension · Administrative and financial review

The protected task overview uses list_pending_tasks. Annual review uses prepare_annual_certificates for counts including cross-year exceptions. Payment detail uses get_payment_history for accepted monthly totals and investigate_payment for discrepancies against historical amounts. Each service rechecks elevation. No approval or financial action is registered. Manual detail remains available without MCP. Verified 92 integration tests, 59 units, type checks, lint, build and the Chromium Kai journey including the local task question.

### K3 extension · Relationship and farewell preparation

Cat lists lead to get_cat, list_sponsors and get_sponsorship through protected detail cards. Kai uses prepare_invitation to check an exact version and prepare_farewell for a read-only estimate. The final farewell and estimate use one selection query covering bank transfers, online contracts, gifts, pending orders and payment cases. Counts distinguish people from agreements. Tool outputs omit contact information. Checks, lint, 59 units, 92 integrations and the Chromium Kai journey passed. Verified direct coverage, zero follow-ups or attempts on preview, and continued final farewell processing.

### K3 extension · Drafts, translations and publication preview

The protected form supplies create_cat_draft, prepare_profile_update or create_article_draft for one submission. Each returns a new version from the existing draft service. Files stay on the server. preview_publication compares editor-owned working fields without exposing text or approval tokens. translate_content uses the metered translation route with source validation and session checks around the external call. No tool publishes, changes payment state, certifies a statement or records a death.

Tests exposed a disposable test connection missing the application’s Drizzle serialization setup. Matched the application configuration and verified object-shaped drafts. Covered stale edits, superseded previews, denied publication, revoked access, sensitive translation text and a result arriving after revocation. Passed 94 integrations, 59 units, type checks, lint, build and the workspace, donor and Kai browser groups.

### K3 extension · Final verification

The regular connection exposes exactly twelve read and preview tools. The four editorial operations and single confirmed invitation are scoped to their relevant requests. Named sponsor lookup offers matching locations before opening details. The invitation preview uses the same localized template and verified origin as delivery. Updated the [workflow guide](assistant-workflows.md#internal-mcp-operations) and linked the [launch roadmap](production-readiness.md).

Passed the complete 80-case local browser suite. Rebuilt and repeated the affected Chromium donor and Kai journeys after the final shortcuts and template changes. Type checks, lint, 59 units and 94 integrations passed. Local document links resolve. Provider, OpenAI and mail tests used isolated fixtures. No deployment, live send or real payment was performed.

# Production readiness

26 December 2026 · Release held for external integration, acceptance and cutover evidence.

The [product contract](product-plan.md) and [acceptance backlog](delivery-backlog.md) define launch scope. The [stability log](stablity-improvements.md#implementation-status--26-december-2026) records local evidence. This checklist covers remaining work. Mark a gate complete only with a dated result, tested commit or image, responsible person and a private evidence reference. Keep credentials, donor exports and message bodies out of Git.

## Decisions and access needed first

| Priority | From you | From Pascale or association lead |
| --- | --- | --- |
| P0 payments | Identify the current TWINT acquiring partner, enabled PayPal products, sandbox accounts and test callback host. Provision secrets privately. | Confirm merchant access and permitted collection schedules, cancellation, refunds and who authorizes controlled live transactions. |
| P0 infrastructure | Confirm production domain, DNS, Coolify project, storage capacity, monitoring destination, release and recovery operators. Supply SMTP relay and sender settings. | Confirm contact inbox, sender identity, editor account, backup contact and who handles unanswered questions and memorial outreach. |
| P1 content and policy | Arrange approved Instagram access and model configuration. Decide how authorized operators access private import and recovery material. | Approve donor records, annual statement text, media rights, translations, privacy and consent notices, retention periods, gift terms and beneficiary handling. Supply the official association details. |
| P1 acceptance | Arrange physical iPhone and Android testing and a fallback passkey device. Record the release window and rollback owner. | Participate in the installed editor rehearsal, member pilot, second passkey enrolment and final written go/no-go. |

## Work I can do independently now

These checks use isolated data. They can run while external approvals are pending.

- [ ] **P0.1 · Payment preparation.** Map each checkout, renewal, gift, overdue reminder, cancellation, refund and settlement to its provider adapter. Add contract fixtures for missing cases, a route-specific checkout stop and reconciliation diagnostics. Keep simulation isolated from production. Acceptance requires a stopped route to retain cancellation and review access.
- [ ] **P0.2 · Release and recovery preparation.** Validate separate web, migration, worker, database and media configuration. Check startup gates, queue drain, lease recovery, disk and archive alerts, media manifest verification, compatible image rollback and a timed isolated recovery. Keep the live backup profile inactive until cutover. Use the [backup runbook](../ops/backup/README.md).
- [ ] **P1.1 · Data rehearsal.** Rehearse a fresh baseline and repeat imports without duplicates. Produce a separate production manifest for source IDs, original dates, photos, rights, translations and exclusions. Compare recognition and coverage before and after a synthetic donor migration. Exclude staging tests by selecting approved source records. Never promote a staging database.
- [ ] **P1.2 · Release candidate.** Run migrations twice, populated upgrade and restore, type checks, lint, units, integrations, production build and browser journeys on the release SHA. Check public search and sharing, all four locales, keyboard access, narrow and wide layouts, private cache isolation and manual operation with AI and Instagram unavailable. Review hosted CI inventory and first dependency update once available.
- [ ] **P1.3 · Operational preparation.** Produce a read-only [retention inventory](../ops/retention.md), exception list, weekly pilot metrics without personal details and a handover record. Rehearse pending invitation review, statement corrections, muted mail recovery, offline storage exhaustion and revoked access. Do not enable a general purge without approved rules.

## Work that needs the inputs above

| Order | Implementation and verification I can do after access | Required acceptance |
| --- | --- | --- |
| P0.3 · Both payment providers | Implement real PayPal and TWINT CHF adapters, verified event ingestion, idempotency, renewal ownership, reconciliation, refunds, cancellation and scoped disable controls. Exercise guest, member, campaign and fixed-term gift checkouts. Test CHF 15 and custom monthly amounts, subsequent automatic collection, amount changes, advance notice, failure, late events, a single overdue email, cancellation after 14 days, external revocation, refunds and interrupted requests. Compare incremental and full settlement at sandbox scale. | You verify merchant settings and one scheduler per agreement. Pascale reconciles test evidence and approves controlled live transactions. Both methods must pass before public checkout. |
| P0.4 · Delivery | Configure production origin, relay, sender and KH_CONTACT_INBOX through Coolify. Verify sign-in, contact, guest and member receipts, gifts, reminders, preferences, private updates and ambiguous submissions with approved recipients. Keep staging on its isolated sink. | Pascale approves destinations and sample messages before setting KH_MAIL_APPROVED=yes. Set KH_STATEMENT_APPROVER to her verified editor UUID after a dry run. Closed-year statements need separate individual approval. |
| P1.4 · Production data | Refresh the source archive, reconcile differences, import the signed manifest and verify image checksums, curated profile IDs, publication dates, language fallbacks, navigation, legal pages, redirects and sitemap. Test actual Instagram sync and recovery with a private draft. Configure approved model access and verify private exclusions. | Pascale approves each launch collection, rights, published claims and any exclusions. You approve the private data transfer method and integration settings. |
| P1.5 · Existing donors | Validate accepted amounts, coverage dates, transfer references, refunds, prior recognition and annual evidence. Flag duplicates, unverified identities and cross-year refunds. Prepare invitations without dispatch. Apply approved retention controls with a dry run and recovery check. | Pascale resolves exceptions and authorizes outreach. Donors verify and link their own accounts. Online collections require separate opt-in and a confirmed first payment. |
| P1.6 · Handover and pilot | Deploy the approved candidate to staging. Run the [pilot script](delivery-backlog.md#pilot-script) with synthetic data, including two similar cats, sponsor privacy, gift access, failed renewal and a death with in-flight jobs. Record payment, publication, upload and recovery evidence. | You and Pascale test real phone installation, camera and video, offline restart, shared-device logout and recovery using [editor handover](../ops/editor-handover.md). Record failures and repeat after fixes. |

## P0 final gate · Separate release approval required

1. **Before public traffic** you authorize the private cutover window. Record image digests, compatible rollback version, database and object manifests, capacity, alert routes and named operators. Freeze writes for the final delta. Keep providers and outbound mail gated during restore tests.
2. **At cutover** enable the production backup profile on fresh isolated volumes before the first production import. Verify the base, WAL archiving, media history and alerts. Time a disconnected restore with private media, compare checksums and payment evidence, and rehearse compatible image rollback and worker shutdown. Hold traffic if any check fails.
3. **Before opening checkout** verify TLS, DNS, origin, private access, editor recovery, callbacks and production isolation. Run only explicitly approved controlled transactions and mail checks. Pascale confirms receipts, ledger, cancellation and donor balances. Record release approval from both owners.
4. **Open and monitor** queue age, failed jobs, provider differences, archive lag, storage, mail failures and unanswered questions daily for the first week. Pause affected checkout on incorrect billing. Restrict exposed content and pause related mail on privacy incidents. Preserve evidence and cancellation access. Reconcile in-flight activity before reopening.

## Agreed post-launch work

Keep local and Coolify source copies for now. Independent encrypted off-server retention and a restore rehearsal remain a release-owner follow-up after launch. A server loss can destroy live records and their on-server backups. The public source archive cannot reconstruct private data. Revisit catalogue query cost and dependency exceptions at the first monthly review.

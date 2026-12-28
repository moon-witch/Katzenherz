# Production readiness

**Hold production.** The [only payment adapter](../ops/checkout.md) is a local simulator. Deployed environments block new orders. Real PayPal and TWINT integrations still need implementation and merchant testing. Production mail, approved content and donor data, recovery and handover also remain open. Record the date, release revision or image, responsible person and a private evidence reference for each gate. Keep credentials, donor exports and message bodies out of Git.

[Independent checks](#independent-checks) · [Decisions and access](#decisions-and-access-needed-first) · [Remaining work](#work-that-needs-the-inputs-above) · [Cutover](#p0-final-gate--separate-release-approval-required) · [Product acceptance](product-plan.md#acceptance-scenarios) · [Stability record](stability-improvements.md)

## Latest verification · 29 December 2026

[Release 73f969f](https://github.com/moon-witch/Katzenherz/commit/73f969fdfe1235919a85592662a182b316e7487c) is on [shared staging](https://katzenherz-staging.moonwitch.art/de). Production is unchanged. **Arrange merchant sandbox access and production mail settings next.** The four additional [independent checks](#independent-checks) are workspace changes tested separately from this deployment. No live collection, merchant callback, production email or donor migration was tested.

### Evidence for 73f969f

- [All seven CI jobs passed](https://github.com/moon-witch/Katzenherz/actions/runs/52402964094). Coolify built the image in 102 seconds. Health and homepage probes returned 200 about 50 seconds after restart began. Both services reported the expected image revision and became healthy.
- Public, member and editor checks confirmed homepage-sized review corners at 390, 820 and 1440 pixels. The review omits its own link in all four languages. The public and member journeys passed on shared staging. All 42 checks in the isolated editor and Kai rehearsal passed with synthetic accounts and a virtual passkey.

### Changes since e489935

- **Public site.** The homepage gives the featured campaign more space. Campaigns, caregiver stories, news filtering, sponsorship navigation, typography and mobile layouts changed. Favourites update in place. External story sources and [Teaming](https://www.teaming.net/katzenherz) open in new tabs. The [annual review](https://katzenherz-staging.moonwitch.art/de/jahresrueckblick-2026) now features Piroska and Dora. The corner appears across public, member and editor pages until [midnight in Zurich on 1 February 2027](../src/lib/reviewAvailability.ts). The review URL remains available.
- **Members.** The overview shows impact estimates and campaigns. Sponsorship timelines include private questions and updates. Verified contact conversations and sponsorship messages have separate lists. The donations tab brings together giving in original currencies, recurring contributions, payment history and certificates. Recognition and notifications live in account settings.
- **Gifts and checkout.** The cat picker includes thumbnails. Formal, cute and playful certificates feature the cat’s name, logo and team thanks. Disabled payment controls explain availability on interaction.
- **Kai and finance.** Open tasks appear as direct chat links. Lists of cats without sponsors omit irrelevant counts and actions. More editing stays in the conversation. Finance transactions start collapsed. Editor tools remain in German.
- **Data and languages.** Rehearse the full migration chain, including [contact threads](../migrations/0059_contact_threads.sql), [read state](../migrations/0060_message_read_version.sql), [message edits](../migrations/0061_message_edits.sql), [publication translations](../migrations/0062_publication_translations.sql) and [gift designs](../migrations/0063_gift_design.sql). Existing gifts default to the cute design. The automatic [staging setup](../ops/stage.ts) attaches translations to matching revisions. Production uses the separate reviewed import below.

### Evidence for 76d4491

Browser tests used emulated phone (390 × 844), tablet (820 × 1180) and desktop (1440 × 960) viewports. The two staging environments below used the same revision.

| Scope | Results and limits |
| --- | --- |
| [GitHub Actions](https://github.com/moon-witch/Katzenherz/actions/runs/52400554732) | All seven jobs passed. Build, data and recovery, editor, Chromium, WebKit and workspace completed successfully before final verification. |
| Coolify | Image build `7ojyk6ufj9ta4k2jumhiwmwx` took 1 min 45 s. Health checks saw 502 and 503 during restart. The first successful homepage and health probes came 51 s after restart began. Web and worker reported the expected revision on Node 26.15.1 and both became healthy. Allow for an interruption at cutover. |
| [Shared staging](https://katzenherz-staging.moonwitch.art/de) · public | Chromium checked public routes, story links, Teaming tab isolation, the page fold and reduced motion. The review fit ten sizes in each of German, Swiss German spelling, English and Greek. The access gate returned 401, HTTP redirected to HTTPS and restricted admin routes returned 403. |
| Shared staging · members | Chromium and WebKit passed synthetic email-code sign-in, the five member tabs, review navigation and all three certificate previews at each size. Gift, member, monthly, campaign and guest payment controls explained the disabled state on touch or hover and keyboard activation. No checkout POST was sent. |
| Isolated Coolify staging · admin and Kai | All 42 checks passed in Chromium with synthetic records and a virtual passkey. Coverage included email-only denial, editor navigation, inbox alignment, finance expansion, the review link, task counts and links, sponsor queries, inline forms, tools, certificate upload, owner download, cross-account denial, removal and sign-out. The corner check returned to the top after scrolling to transactions. Shared staging editor credentials and real donor records were not used. |

### Earlier coverage to repeat on the release candidate

- **Authentication and mail.** Recheck the 15-minute code lifetime, 60-second resend interval, replacement codes, contact ownership, reply delivery and logout with the final relay and approved recipients. Repeat the [certificate scenarios](../tests/browser/direct.spec.ts) with Pascale and restore an uploaded PDF from backup. An uploaded certificate and a generated statement need separate review.
- **Coat suggestions.** The [benchmark](../ops/benchmark-coat.ts) used 413 photos of 140 manually reviewed cats. The reviewed policy suggested a colour for 115, with 107 matches, eight errors and 25 abstentions. That is 93% accuracy among suggestions and 82% coverage on this set. Keep human review and photo consent. Repeat the benchmark before approving a changed model or policy.
- **Other journeys.** Earlier runs covered the 1.5-second sponsorship pause and step 3 handoff, registration, changing both inboxes, settings persistence, Kai drafts and sponsor search. Repeat with the approved content and final runtime. Real devices, real editor recovery and approved external integrations still need supervised acceptance.

### Launch content inventory

A read-only run of the [archive review generator](../ops/checks/publication.ts) produced 332 candidate profiles and stories. It defaults all 332 to hold and all 512 image references to pending rights review. Of these records, 188 lack an original date in the manifest. These defaults do not establish which entries Pascale has approved. Review association pages separately. The generator excludes staging edits, test content and donor records.

## Independent checks

The following four packages extend the [original six](#independent-preparation). Keep private inputs, results and approval records outside Git. Run commands from a complete checkout using the pinned toolchain. A passing rehearsal does not authorize cutover.

On 29 December 2026 the local build, type checks and lint passed, along with 111 unit tests, 121 integration tests and 30 browser tests. The recovery drill and the read-only staging checks also passed. The deliberately incomplete release example exited with a hold as expected. Actual merchant, production host and approved publication evidence remain outstanding.

### P0.5 · Payment contracts

Run `pnpm integration` with local Compose services. The [driver contract](../tests/integration/providerContract.ts) separates checkout, durable receipt and processing. The [simulator registrations](../tests/integration/payments.test.ts) exercise PayPal in CHF and EUR and TWINT in CHF. They cover interrupted collection, duplicate and conflicting events, out-of-order failures, single notices, paid history, refund valuation and stale rates. Both methods also exercise the 335-hour and 336-hour cancellation boundary after a delivered notice.

For P0.3 register each sandbox adapter through the same driver with synthetic verified input. Verify charges independently in merchant settlement records. A single accepted ledger entry alone cannot establish what a provider collected.

### P0.6 · Release and restore evidence

- Run `pnpm exec tsx ops/checks/recovery.ts` with disposable Compose services. The legacy upgrade and rollback drill now also restores a current database dump and checks a private PDF by SHA-256, owner, year and denial to a second verified account. This passed locally. The disconnected production restore remains a cutover gate.
- Copy the deliberately incomplete [example](../ops/checks/release-example.json) into a private file. Replace all sample values. Use the full revision, Docker image ID and source digest from [image pinning](../ops/checks/images.mjs) for both releases. Record the UTC restart time and ordered external health probes with status 0 for connection failure. Include the timestamp and metrics from [vault drain](../ops/checks/vault.ts), verified alert delivery, restore and rollback results, and explicit booleans for `mailEnabled` and `paymentsEnabled`. Retain supporting evidence privately.
- Run `pnpm exec tsx ops/checks/release-report.ts FILE WEB_CONTAINER WORKER_CONTAINER` on the host. This reads both image labels, container identities, service commands, revisions, start times and health. Without host access omit the two names and supply `web` and `worker` objects with `revision`, `id`, `started` and `healthy`. The output labels recorded evidence separately. The tool checks the local toolchain. Provider and mail confirmations require operator evidence. Docker inspection also flags enabled mail approval.
- The [report](../ops/checks/release-report.ts) exits nonzero on incomplete evidence, mismatches, failed vault checks, enabled delivery or checkout, or stale probes. Refresh the vault sample and final probe within five minutes. Interruption adds up the time from the first failed probe in each outage to the next successful probe. Time since restart is separate. Fixture checks covered transient 502 and 503 responses, stale healthy containers and missing evidence. Actual production host inspection is outstanding.

### P1.7 · Publication and translation review

1. Set `umask 077`. Run `pnpm exec tsx ops/checks/publication.ts` to generate a private archive manifest. Keep the approved copy separately. The default comparison found 332 held records, 188 missing dates, 512 pending image rights and zero eligible records.
2. Run `pnpm exec tsx ops/checks/publication-review.ts REVIEWED > .local/comparison.json`. The [comparison](../ops/checks/publication-review.ts) uses the current pinned archive as the second manifest. Review additions, removals, changes, missing dates, rights and language gaps with Pascale. Only unchanged records with `decision` and `language.de` set to `approved` and all image rights approved enter the eligible list. Resolve date gaps separately. Changed text or ordered photos require fresh approval. Re-run after decisions. This command never publishes content.
3. After the approved originals are loaded, use a privately supplied target `DATABASE_URL` and run `pnpm exec tsx ops/checks/translations.ts preview REVIEWED > .local/plan.json`. The read-only plan lists missing matches and unpublished items. The five association sections use separate per-revision approvals. Check the translation text and change only the chosen records’ `decision` from `hold` to `approved`.
4. Only during authorized production import with `KH_STAGE=production`, run `pnpm exec tsx ops/checks/translations.ts apply REVIEWED .local/plan.json` using an authorized import role. Keep application permissions unchanged. The [importer](../ops/checks/translations.ts) checks approved entries against the current publication, source, gallery and bundled translation. It rejects stale, edited or duplicate approvals before writing. Repeating the same plan preserves editorial overrides. Rehearsed in a disposable database. No live approvals or imports were performed.

### P1.8 · Browser regression checks

- With local Compose services, run `pnpm build` then `pnpm e2e --candidate`. The [runner](../ops/e2e.ts) uses separate disposable databases and Mailpit for account, member, sponsorship, gift, review, certificate and Kai journeys. Browser coverage includes empty and populated archives, editor denial and cross-account PDF access. Chromium runs the virtual passkey journeys. Public and member scenarios also run in WebKit. `pnpm test` checks the exact Zurich expiry boundary. Keep browser artifacts in ignored `test-results/`.
- Provide `KH_STAGE_PASSWORD` through the private environment and run `pnpm exec tsx ops/checks/staging-browser.ts`. This [read-only check](../ops/checks/staging-browser.ts) targets shared staging only. It checks access, public layouts, review links, navigation and disabled guest checkout at three sizes in both engines. All six combinations passed on 73f969f. WebKit cancelled some preloads during rapid navigation. Only an observed abort followed by a successful nonempty CSS response for that same URL is classified separately. No writes or failed assets were recorded. Repeat on physical devices at handover.

## Decisions and access needed first

| Priority | From you | From Pascale or association lead |
| --- | --- | --- |
| P0 payments | Identify the current TWINT acquiring partner, enabled PayPal products, sandbox accounts and test callback host. Provision secrets privately. | Confirm merchant access and permitted collection schedules, cancellation, refunds and who authorizes controlled live transactions. |
| P0 infrastructure | Confirm production domain, DNS, Coolify project, storage capacity, monitoring destination, release and recovery operators. Provide host support for checking container startup, network capacity and image IDs beyond project MCP access. Supply SMTP relay and sender settings. | Confirm contact inbox, sender identity, editor account, backup contact and who handles unanswered questions and memorial outreach. |
| P1 content and policy | Arrange approved Instagram access and model configuration. Decide how authorized operators access private import and recovery material. | Approve donor records, certificate wording and corrections, media rights, translations, illustrative impact costs, Teaming and review figures including projected food quantities, AI photo consent, privacy notices, retention periods, gift terms and beneficiary handling. Supply the official association details. |
| P1 acceptance | Arrange physical iPhone and Android testing and a fallback passkey device. Record the release window and rollback owner. | Participate in the installed editor rehearsal, member pilot, second passkey enrolment and final written go/no-go. |

## Independent preparation

The six original preparation packages are complete and have been exercised with isolated data. Repeat the relevant checks on the final candidate.

| Package | Repeatable check |
| --- | --- |
| P0.0 · CI and mail | Build from a clean checkout. Verify invitation handling with missing, invalid and approved mail configuration. |
| P0.1 · Payments | Exercise [route controls and provider contracts](../ops/checkout.md), including paused routes, retries and refunds. |
| P0.2 · Recovery | Follow the [release runbook](../README.md#staging-release) and [backup procedures](../ops/backup/README.md). Verify repeat migrations, rollback, restore, revision guards, worker heartbeat and shutdown. |
| P1.1 · Data | The frozen baseline restored 143 profiles, 189 stories, five pages and zero payments. Repeat imports must preserve identity and avoid duplicates. Refresh and review the launch manifest separately. |
| P1.2 · Candidate | Run `sh ops/checks/candidate.sh` after local setup in a clean checkout. Compare the matching CI artifact with `node ops/checks/hosted-inventory.mjs <download-folder>`. |
| P1.3 · Operations | Review the [retention inventory](../ops/retention.md), [weekly pilot report](pilot-handover.md), [editor recovery](../ops/editor-handover.md) and [Kai permissions](assistant-workflows.md#internal-mcp-operations). |

## Work that needs the inputs above

| Order | Engineering work after access | Required acceptance |
| --- | --- | --- |
| P0.3 · Both payment providers | Implement real PayPal (CHF and EUR) and TWINT (CHF) adapters, verified event ingestion, idempotency, renewal ownership, reconciliation, refunds, cancellation and scoped disable controls. Exercise guest, member, campaign and fixed-term gift checkouts. Verify the [currency policy](../ops/checkout.md#currency-and-reporting), trusted ingress and ECB refresh. Test 15 and custom monthly amounts in each enabled currency, subsequent automatic collection, amount changes, advance notice, failure, late events, a single overdue email, cancellation after 14 days, external revocation, refunds and interrupted requests. Compare incremental and full settlement at sandbox scale. | You verify merchant settings and one scheduler per agreement. Pascale reconciles test evidence and approves controlled live transactions. Both methods must pass before public checkout. |
| P0.4 · Delivery | Configure production origin, relay, sender and KH_CONTACT_INBOX through Coolify. Verify branded templates, login expiry and resend, contact, guest and member receipts, gifts, reminders, preferences, private updates and ambiguous submissions with approved recipients. Keep synthetic staging addresses on Mailpit. Preserve the existing separate staging sign-in relay for approved real addresses. | Pascale approves destinations and sample messages before setting KH_MAIL_APPROVED=yes. Set KH_STATEMENT_APPROVER to her verified editor UUID after a dry run. Closed-year statements need separate individual approval. |
| P1.4 · Production data | Refresh the source archive, reconcile differences, import the signed manifest and approved translations, then verify image checksums, curated profile IDs, publication dates, language fallbacks, navigation, legal pages, redirects and sitemap. Test actual Instagram sync and recovery with a private draft. Configure approved model access and verify private exclusions. | Pascale approves each launch collection, rights, published claims and any exclusions. You approve the private data transfer method and integration settings. |
| P1.5 · Existing donors | Validate accepted amounts, coverage dates, transfer references, refunds, prior recognition and annual evidence. Flag duplicates, unverified identities and cross-year refunds. Reconcile existing certificate PDFs by verified member and year against generated statements. Review collisions before upload. Prepare invitations without dispatch. Apply approved retention controls with a dry run and recovery check. | Pascale resolves exceptions and authorizes outreach. Donors verify and link their own accounts. Online collections require separate opt-in and a confirmed first payment. |
| P1.6 · Handover and pilot | Repeat the staging journeys above on the approved candidate, including Kai homepage edits, invitation management, update reminders and private certificate handling. Run the [pilot script](product-plan.md#pilot-script) with synthetic data, including two similar cats, sponsor privacy, gift access, failed renewal and a death with in-flight jobs. Record payment, publication, upload and recovery evidence. | You and Pascale test real phone installation, camera and video, offline restart, shared-device logout and recovery using [editor handover](../ops/editor-handover.md). Record failures and repeat after fixes. |

## P0 final gate · Separate release approval required

1. **Before public traffic** you authorize the private cutover window. Record image digests, compatible rollback version, database and object manifests, capacity, alert routes and named operators. Freeze writes for the final delta. Keep providers and outbound mail gated during restore tests.
2. **At cutover** enable the prepared, currently inactive production backup profile on fresh isolated volumes before the first production import. Verify the base, WAL archiving, media history and alerts. Time a disconnected restore with private media, compare checksums and payment evidence, and rehearse compatible image rollback and worker shutdown. Hold traffic if any check fails.
3. **Before opening checkout** verify TLS, DNS, origin, private access, editor recovery, callbacks and production isolation. Run only explicitly approved controlled transactions and mail checks. Pascale confirms receipts, ledger, cancellation and donor balances. Record release approval from both owners.
4. **Open and monitor** queue age, failed jobs, provider differences, archive lag, storage, mail failures and unanswered questions daily for the first week. Pause affected checkout on incorrect billing. Restrict exposed content and pause related mail on privacy incidents. Preserve evidence and cancellation access. Reconcile in-flight activity before reopening.

## Agreed post-launch work

Keep local and Coolify source copies for now. Independent encrypted off-server retention and a restore rehearsal remain a release-owner follow-up after launch. A server loss can destroy live records and their on-server backups. The public source archive cannot reconstruct private data. Revisit catalogue query cost and dependency exceptions at the first monthly review.

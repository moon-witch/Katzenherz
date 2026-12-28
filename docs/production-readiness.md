# Production readiness

**Hold production.** The [only payment adapter](../ops/checkout.md) is a local simulator. Deployed environments block new orders. Real PayPal and TWINT integrations still need implementation and merchant testing. Production mail, approved content and donor data, recovery and handover also remain open. Record the date, release revision or image, responsible person and a private evidence reference for each gate. Keep credentials, donor exports and message bodies out of Git.

[Independent next steps](#independent-next-steps) · [Decisions and access](#decisions-and-access-needed-first) · [Remaining work](#work-that-needs-the-inputs-above) · [Cutover](#p0-final-gate--separate-release-approval-required) · [Product acceptance](product-plan.md#acceptance-scenarios) · [Stability record](stability-improvements.md)

## Latest verification · 28 December 2026

[Release 76d4491](https://github.com/moon-witch/Katzenherz/commit/76d4491d33a4def5cd8f5c44e70eb3fd80f53c21) passed staging verification. Production is unchanged. **Start P0.5 now and arrange merchant sandbox access in parallel.** The disabled payment controls behaved as intended. No live collection, merchant callback, production email or donor migration was tested.

### Changes since e489935

- **Public site.** The homepage gives the featured campaign more space. Campaigns, caregiver stories, news filtering, sponsorship navigation, typography and mobile layouts changed. Favourites update in place. External story sources and [Teaming](https://www.teaming.net/katzenherz) open in new tabs. The [annual review](https://katzenherz-staging.moonwitch.art/de/jahresrueckblick-2026) now features Piroska and Dora. The corner appears across public, member and editor pages until [midnight in Zurich on 1 February 2027](../src/routes/+layout.server.ts). The review URL remains available.
- **Members.** The overview shows impact estimates and campaigns. Sponsorship timelines include private questions and updates. Verified contact conversations and sponsorship messages have separate lists. The donations tab brings together giving in original currencies, recurring contributions, payment history and certificates. Recognition and notifications live in account settings.
- **Gifts and checkout.** The cat picker includes thumbnails. Formal, cute and playful certificates feature the cat’s name, logo and team thanks. Disabled payment controls explain availability on interaction.
- **Kai and finance.** Open tasks appear as direct chat links. Lists of cats without sponsors omit irrelevant counts and actions. More editing stays in the conversation. Finance transactions start collapsed. Editor tools remain in German.
- **Data and languages.** Rehearse the full migration chain, including [contact threads](../migrations/0059_contact_threads.sql), [read state](../migrations/0060_message_read_version.sql), [message edits](../migrations/0061_message_edits.sql), [publication translations](../migrations/0062_publication_translations.sql) and [gift designs](../migrations/0063_gift_design.sql). Existing gifts default to the cute design. The [translation importer](../src/lib/server/imports/publicTranslations.ts) runs through [staging setup](../ops/stage.ts). Applying the schema alone leaves production without those supplemental translations. Use approved source matches and preserve editorial overrides.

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

## Independent next steps

These four recommended packages extend the [six completed packages](#independent-preparation). They can start with fixtures and existing records. They do not require merchant credentials or authorize publication, production changes, live charges or outbound mail. The IDs continue the original roadmap. Follow the table in order while arranging access.

| Order | Deliverable | How to verify it independently |
| --- | --- | --- |
| P0.5 · Payment tests | Extend the existing simulator checks into a shared contract suite that each real adapter can run against the [provider requirements](../ops/checkout.md). | With synthetic events, replay duplicates and out-of-order renewals, simulate interrupted collection and stale exchange rates, and check refunds against the original rate. Check for duplicate charges and messages. Cover the single overdue notice, 14-day cancellation and preservation of paid history on refund. Real provider behavior remains P0.3. |
| P0.6 · Release checks | Combine existing rollout, runtime and recovery checks into a read-only report. Record web and worker revisions, image and rollback digests, outage duration, backup and alert evidence and mail and payment enablement without printing secrets. | Run against local fixtures with missing evidence, mismatched revisions and stale backups. Test transient 502 and 503 responses and stale healthy status during restarts. Confirm both running image IDs against the candidate. Keep missing evidence visible. Add a synthetic private PDF to the restore drill and compare its checksum and ownership. |
| P1.7 · Publication review | Compare archive manifests and prepare a private review list of changed records, missing dates, language gaps and rights decisions. Build a production-safe dry run and repeatable import for approved translations independent of the staging seed. | Verify source and gallery matching, changed revision handling, editorial precedence and repeat imports. Flag changed text or photos for fresh review. Exclude test entries, staging accounts and unapproved records. |
| P1.8 · Browser regression checks | Promote the private staging scripts to a repeatable, opt-in Playwright suite. Reuse the [review](../tests/browser/review.spec.ts), [account](../tests/browser/entry.spec.ts) and [certificate](../tests/browser/direct.spec.ts) tests. Cover the site-wide corner expiry before and after the Zurich cutoff, rapid WebKit navigation, sponsorship transition, three gift designs, disabled payments, member inboxes, archive and Kai quick links. | Run with synthetic accounts, an isolated inbox and both empty and approved certificate fixtures. Report cancelled preloads separately from failed assets. Verify editor denial and cross-account PDF protection. Keep private artifacts out of Git. |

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

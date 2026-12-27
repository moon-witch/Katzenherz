# Production readiness

**Hold production.** The [only payment adapter](../ops/checkout.md) is a local simulator. Deployed environments block new orders. Real PayPal and TWINT integrations still need implementation and merchant testing. Production mail, approved content and donor data, recovery and handover also remain open. Record the date, release revision or image, responsible person and a private evidence reference for each gate. Keep credentials, donor exports and message bodies out of Git.

[Independent next steps](#independent-next-steps) · [Decisions and access](#decisions-and-access-needed-first) · [Remaining work](#work-that-needs-the-inputs-above) · [Cutover](#p0-final-gate--separate-release-approval-required) · [Product acceptance](product-plan.md#acceptance-scenarios) · [Stability record](stability-improvements.md)

## Latest verification · 27 December 2026

[Release e489935](https://github.com/moon-witch/Katzenherz/commit/e4899353562b31d6533b436306ed6a0b9cade0ea) is running on [shared staging](https://katzenherz-staging.moonwitch.art/de). Production is unchanged. The highest priority is getting merchant sandbox access while the independent payment and rollout checks proceed.

### Changes since 6a96705

- **Giving and public content.** Helfen now links to the [KatzenHerz Teaming group](https://www.teaming.net/katzenherz) for external €1 monthly contributions. The [Crete review](https://katzenherz-staging.moonwitch.art/de/jahresrueckblick-2026) presents eight figures from Pascale’s image, including estimates and projected food quantities. Its homepage link expires on 1 February 2027 at midnight in Zurich. The page remains in the sitemap. Cat lists support seven coat filters. The adoption FAQ explains the referral option in Greece.
- **Accounts and correspondence.** Login codes last 15 minutes. The server enforces a 60-second interval per address and the form shows the remaining time. Transactional emails use branded templates. Kai can assign a private PDF to a member and year. Members can download it in their archive. Uploading an existing certificate and approving a generated annual statement are separate operations.
- **Editor and donor work.** Kai separates donor setup from invitation management, groups available tasks, brings homepage editing together and shows completed activity. Longer forms have collapsible sections. Editors can review overdue sponsor updates, manage photo galleries and request a coat suggestion with explicit permission. Include migrations [0057](../migrations/0057_kai_coat_suggestions.sql) and [0058](../migrations/0058_certificate_uploads.sql) in the production rehearsal.

### Evidence for e489935

Browser sizes were 390 × 844, 820 × 1180 and 1440 × 960. These are emulated viewports. No real payment, donor invitation or production email was sent during verification.

| Scope | Results and limits |
| --- | --- |
| [GitHub Actions](https://github.com/moon-witch/Katzenherz/actions/runs/52170459211) | All seven jobs passed, including data and recovery, Chromium, WebKit, editor and workspace. Local checks included 96 unit tests, 106 integration tests during login work, type checks, lint and build. |
| Coolify | Image build `x0qz59joxbz1ieqin4viyibd` took 1 min 44 s. The restart briefly returned 502 and 503. Health returned 200 within about a minute. Both containers reported matching expected and actual image revisions and Node 26.15.1. Both became healthy. Anonymous access returned 401 and HTTP redirected to HTTPS. Plan for a cutover interruption and check external health before declaring success. |
| Public site | Chromium passed 120 combinations of ten routes, four locales and three sizes, including visible images, layout, canonical links and staging noindex. Search, all coat filters, FAQs, contact preview, help navigation, currencies, sponsorship entry and campaign selection passed. Teaming was checked through its outbound link only. |
| Review and browser behaviour | Chromium and WebKit checked the review, stable number dimensions and positions, reduced motion and Teaming at all three sizes. Rapid full-page navigation in WebKit cancelled some stylesheet preloads. All three assets returned 200 with CSS content and a repeat allowing requests to finish passed. Recheck rapid navigation on a physical iPhone. |
| Member journey | The existing staging QA account showed the 15-minute validity notice at all sizes. Resend unlocked after 60.1 seconds and the replacement code signed in. Ten member views fit each size. Favourite changes persisted, editor access was denied and logout restored the login requirement. The timed check used one session resized across the three viewports. Full expiry and fresh-tab throttling are covered by [automated tests](../tests/browser/entry.spec.ts). |

### Earlier coverage to repeat on the release candidate

- **Editor and certificates.** An isolated staging rehearsal on `d65eea3` used a virtual passkey, rejected email-only editor access and checked branded registration mail, PDF upload, ownership and removal at all three sizes. Current CI includes [certificate scenarios](../tests/browser/direct.spec.ts). Repeat with Pascale on the final candidate and restore an uploaded PDF from a backup. Shared staging verification on `e489935` used a regular member.
- **Coat suggestions.** The [benchmark](../ops/benchmark-coat.ts) used 413 photos of 140 manually reviewed cats. The reviewed policy suggested a colour for 115, with 107 matches, eight errors and 25 abstentions. That is 93% accuracy among suggestions and 82% coverage on this set. Keep human review and photo consent. Repeat the benchmark before approving a changed model or policy.
- **Other journeys.** Earlier runs covered the 1.5-second sponsorship pause and step 3 handoff, registration, changing both inboxes, settings persistence, Kai drafts and sponsor search. Repeat with the approved content and final runtime. Real devices, real editor recovery and approved external integrations still need supervised acceptance.

### Launch content inventory

A read-only run of the [archive review generator](../ops/checks/publication.ts) produced 332 candidate profiles and stories. It defaults all 332 to hold and all 512 image references to pending rights review. Of these records, 188 lack an original date in the manifest. These defaults do not establish which entries Pascale has approved. Review association pages separately. The generator excludes staging edits, test content and donor records.

## Independent next steps

These four recommended packages extend the [six completed packages](#independent-preparation). They can start with fixtures and existing records. They do not require merchant credentials or authorize publication, production changes, live charges or outbound mail. The IDs continue the original roadmap. Follow the table in order while arranging access.

| Order | Deliverable | How to verify it independently |
| --- | --- | --- |
| P0.5 · Payment tests | Extend the existing simulator checks into a shared contract suite that each real adapter can run against the [provider requirements](../ops/checkout.md). | With synthetic events, replay duplicates and out-of-order renewals, simulate interrupted collection and stale exchange rates, and check refunds against the original rate. Check for duplicate charges and messages. Real provider behavior remains P0.3. |
| P0.6 · Release checks | Combine existing rollout, runtime and recovery checks into a read-only report. Record web and worker revisions, image and rollback digests, outage duration, backup and alert evidence and mail and payment enablement without printing secrets. | Run against local fixtures with missing evidence, mismatched revisions and stale backups. Test transient 502 and 503 responses and stale healthy status during restarts. Confirm both running image IDs against the candidate. Keep missing evidence visible. Add a synthetic private PDF to the restore drill and compare its checksum and ownership. |
| P1.7 · Publication review | Compare two archive manifests and prepare a private list of changes, missing dates, language fallbacks and rights decisions for Pascale. | Use fixture changes to verify that changed text or photos require fresh review and that unapproved items and test entries stay out of the import preview. |
| P1.8 · Browser regression checks | Promote the private staging scripts to a repeatable, opt-in Playwright suite. Reuse the [review](../tests/browser/review.spec.ts), [account](../tests/browser/entry.spec.ts) and [certificate](../tests/browser/direct.spec.ts) tests. Include the homepage expiry boundary, rapid WebKit navigation, sponsorship transition and member archive. | Run with synthetic accounts, an isolated inbox and both empty and approved certificate fixtures. Report cancelled preloads separately from failed assets. Verify editor denial and cross-account PDF protection. Keep private artifacts out of Git. |

## Decisions and access needed first

| Priority | From you | From Pascale or association lead |
| --- | --- | --- |
| P0 payments | Identify the current TWINT acquiring partner, enabled PayPal products, sandbox accounts and test callback host. Provision secrets privately. | Confirm merchant access and permitted collection schedules, cancellation, refunds and who authorizes controlled live transactions. |
| P0 infrastructure | Confirm production domain, DNS, Coolify project, storage capacity, monitoring destination, release and recovery operators. Provide host support for checking container startup, network capacity and image IDs beyond project MCP access. Supply SMTP relay and sender settings. | Confirm contact inbox, sender identity, editor account, backup contact and who handles unanswered questions and memorial outreach. |
| P1 content and policy | Arrange approved Instagram access and model configuration. Decide how authorized operators access private import and recovery material. | Approve donor records, certificate wording and corrections, media rights, translations, Teaming and review copy, AI photo consent, privacy notices, retention periods, gift terms and beneficiary handling. Supply the official association details. |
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
| P1.4 · Production data | Refresh the source archive, reconcile differences, import the signed manifest and verify image checksums, curated profile IDs, publication dates, language fallbacks, navigation, legal pages, redirects and sitemap. Test actual Instagram sync and recovery with a private draft. Configure approved model access and verify private exclusions. | Pascale approves each launch collection, rights, published claims and any exclusions. You approve the private data transfer method and integration settings. |
| P1.5 · Existing donors | Validate accepted amounts, coverage dates, transfer references, refunds, prior recognition and annual evidence. Flag duplicates, unverified identities and cross-year refunds. Reconcile existing certificate PDFs by verified member and year against generated statements. Review collisions before upload. Prepare invitations without dispatch. Apply approved retention controls with a dry run and recovery check. | Pascale resolves exceptions and authorizes outreach. Donors verify and link their own accounts. Online collections require separate opt-in and a confirmed first payment. |
| P1.6 · Handover and pilot | Repeat the staging journeys above on the approved candidate, including Kai homepage edits, invitation management, update reminders and private certificate handling. Run the [pilot script](product-plan.md#pilot-script) with synthetic data, including two similar cats, sponsor privacy, gift access, failed renewal and a death with in-flight jobs. Record payment, publication, upload and recovery evidence. | You and Pascale test real phone installation, camera and video, offline restart, shared-device logout and recovery using [editor handover](../ops/editor-handover.md). Record failures and repeat after fixes. |

## P0 final gate · Separate release approval required

1. **Before public traffic** you authorize the private cutover window. Record image digests, compatible rollback version, database and object manifests, capacity, alert routes and named operators. Freeze writes for the final delta. Keep providers and outbound mail gated during restore tests.
2. **At cutover** enable the prepared, currently inactive production backup profile on fresh isolated volumes before the first production import. Verify the base, WAL archiving, media history and alerts. Time a disconnected restore with private media, compare checksums and payment evidence, and rehearse compatible image rollback and worker shutdown. Hold traffic if any check fails.
3. **Before opening checkout** verify TLS, DNS, origin, private access, editor recovery, callbacks and production isolation. Run only explicitly approved controlled transactions and mail checks. Pascale confirms receipts, ledger, cancellation and donor balances. Record release approval from both owners.
4. **Open and monitor** queue age, failed jobs, provider differences, archive lag, storage, mail failures and unanswered questions daily for the first week. Pause affected checkout on incorrect billing. Restrict exposed content and pause related mail on privacy incidents. Preserve evidence and cancellation access. Reconcile in-flight activity before reopening.

## Agreed post-launch work

Keep local and Coolify source copies for now. Independent encrypted off-server retention and a restore rehearsal remain a release-owner follow-up after launch. A server loss can destroy live records and their on-server backups. The public source archive cannot reconstruct private data. Revisit catalogue query cost and dependency exceptions at the first monthly review.

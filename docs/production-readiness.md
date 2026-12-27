# Production readiness

**Hold production.** The [only payment adapter](../ops/checkout.md) is a local simulator. Deployed environments block new orders. Real PayPal and TWINT integrations still need implementation and merchant testing. Production mail, approved content and donor data, recovery and handover also remain open. Record the date, release revision or image, responsible person and a private evidence reference for each gate. Keep credentials, donor exports and message bodies out of Git.

[Independent next steps](#independent-next-steps) · [Decisions and access](#decisions-and-access-needed-first) · [Remaining work](#work-that-needs-the-inputs-above) · [Cutover](#p0-final-gate--separate-release-approval-required) · [Product acceptance](product-plan.md#acceptance-scenarios) · [Stability record](stability-improvements.md)

## Latest verification · 26 December 2026

[Release 6a96705](https://github.com/moon-witch/Katzenherz/commit/6a96705f9ca8057f4db7842e06fb835e4fab1e44) shortened the sponsorship pause, added a slow wiggle and smoothed the landing at step 3. It also consolidated the documentation, retained source assets and moved future workspace captures outside version control.

| Scope | Evidence and limits |
| --- | --- |
| [Hosted CI](https://github.com/moon-witch/Katzenherz/actions/runs/52010579956) | All seven jobs passed on the deployed revision, covering build and static checks, unit tests, data and recovery, Chromium, WebKit, editor, workspace and final verification. |
| [Shared staging](https://katzenherz-staging.moonwitch.art/de) | Coolify build `s7mdsitcppbe0uvgrkx4anuf` took 2 min 19 s for the image alone. During the switch, probes saw 502 and 503 responses over roughly 47 s before HTTP 200 returned. Both services were confirmed healthy about 127 s after the switch, reporting `6a96705` and Node 26.15.1. Anonymous access returned 401, HTTP redirected to HTTPS and health returned 200. Allow for interruption during cutover. |
| Public site | Playwright Chromium passed 20 routes at each of 390 × 844, 820 × 1180 and 1440 × 960. No page errors, image load failures or horizontal overflow were observed across 60 checks. Covered help navigation, cat and news list loading, currency switching, campaign selection and reset, association donations, guest entry, contact preview and sign-in entry. |
| Sponsorship | At all three sizes the portrait paused for 1.5 s. The largest measured difference in portrait or greeting geometry at the step 3 handoff was under 0.02 CSS pixels. Reduced motion passed at all three sizes. The journey reached sign-in. No money moved. |

### Earlier coverage to repeat on the release candidate

- **Shared staging on [b7e4cb4](https://github.com/moon-witch/Katzenherz/commit/b7e4cb405a6e465bd437931fbf60f75cc6da31f6)** covered 120 public route, locale and size combinations across four languages. Synthetic users exercised six-digit registration and returning sign-in, both inboxes for email changes, profile and notification persistence, favourites, editor denial and logout. Checks covered 11 member views at each size and payment, gift and recognition previews. The certificate archive was empty. An approved PDF download passed locally with fixture data.
- **Isolated staging on `0f38ee7`** covered eight editor views, Kai task selection, sponsor search, preview and draft saving with synthetic data, loopback Chromium and a virtual passkey. Shared editor access, real passkeys, physical devices and external model calls still need supervised acceptance.

### Launch content inventory

A read-only run of the [archive review generator](../ops/checks/publication.ts) produced 332 candidate profiles and stories. It defaults all 332 to hold and all 512 image references to pending rights review. Of these records, 188 lack an original date in the manifest. These defaults do not establish which entries Pascale has approved. Review association pages separately. The generator excludes staging edits, test content and donor records.

## Independent next steps

These proposed additions build on the [six completed packages](#independent-preparation). They can proceed in parallel with securing merchant access. They do not authorize publication, live charges or outbound mail.

| Order | Deliverable | How to verify it independently |
| --- | --- | --- |
| P0.5 · Payment tests | Turn the [provider requirements](../ops/checkout.md) into one reusable test suite for future adapters. | With synthetic events, replay duplicates and out-of-order renewals, simulate interrupted collection and stale exchange rates, and check refunds against the original rate. Check for duplicate charges and messages. Real provider behavior remains P0.3. |
| P0.6 · Release checks | Combine existing rollout, runtime and recovery checks into a read-only report. Record web and worker revisions, image and rollback digests, outage duration, backup and alert evidence and mail and payment enablement without printing secrets. | Run against local fixtures with missing evidence, mismatched revisions and stale backups. Distinguish unknown from passed and never change live settings. |
| P1.7 · Publication review | Compare two archive manifests and prepare a private list of changes, missing dates, language fallbacks and rights decisions for Pascale. | Use fixture changes to verify that changed text or photos require fresh review and that unapproved items and test entries stay out of the import preview. |
| P1.8 · Browser regression checks | Turn the staging checks into a repeatable Playwright suite for the three sizes, including the sponsorship transition, sign-in and member archive. | Run with synthetic accounts, an isolated inbox and both empty and approved certificate fixtures. Check PDF access from the wrong account as well. Keep private artifacts out of Git. |

## Decisions and access needed first

| Priority | From you | From Pascale or association lead |
| --- | --- | --- |
| P0 payments | Identify the current TWINT acquiring partner, enabled PayPal products, sandbox accounts and test callback host. Provision secrets privately. | Confirm merchant access and permitted collection schedules, cancellation, refunds and who authorizes controlled live transactions. |
| P0 infrastructure | Confirm production domain, DNS, Coolify project, storage capacity, monitoring destination, release and recovery operators. Provide host support for checking container startup, network capacity and image IDs beyond project MCP access. Supply SMTP relay and sender settings. | Confirm contact inbox, sender identity, editor account, backup contact and who handles unanswered questions and memorial outreach. |
| P1 content and policy | Arrange approved Instagram access and model configuration. Decide how authorized operators access private import and recovery material. | Approve donor records, annual statement text, media rights, translations, privacy and consent notices, retention periods, gift terms and beneficiary handling. Supply the official association details. |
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
| P0.4 · Delivery | Configure production origin, relay, sender and KH_CONTACT_INBOX through Coolify. Verify sign-in, contact, guest and member receipts, gifts, reminders, preferences, private updates and ambiguous submissions with approved recipients. Keep synthetic staging addresses on Mailpit. Preserve the existing separate staging sign-in relay for approved real addresses. | Pascale approves destinations and sample messages before setting KH_MAIL_APPROVED=yes. Set KH_STATEMENT_APPROVER to her verified editor UUID after a dry run. Closed-year statements need separate individual approval. |
| P1.4 · Production data | Refresh the source archive, reconcile differences, import the signed manifest and verify image checksums, curated profile IDs, publication dates, language fallbacks, navigation, legal pages, redirects and sitemap. Test actual Instagram sync and recovery with a private draft. Configure approved model access and verify private exclusions. | Pascale approves each launch collection, rights, published claims and any exclusions. You approve the private data transfer method and integration settings. |
| P1.5 · Existing donors | Validate accepted amounts, coverage dates, transfer references, refunds, prior recognition and annual evidence. Flag duplicates, unverified identities and cross-year refunds. Prepare invitations without dispatch. Apply approved retention controls with a dry run and recovery check. | Pascale resolves exceptions and authorizes outreach. Donors verify and link their own accounts. Online collections require separate opt-in and a confirmed first payment. |
| P1.6 · Handover and pilot | Repeat the verified staging journeys above on the approved candidate. Run the [pilot script](product-plan.md#pilot-script) with synthetic data, including two similar cats, sponsor privacy, gift access, failed renewal and a death with in-flight jobs. Record payment, publication, upload and recovery evidence. | You and Pascale test real phone installation, camera and video, offline restart, shared-device logout and recovery using [editor handover](../ops/editor-handover.md). Record failures and repeat after fixes. |

## P0 final gate · Separate release approval required

1. **Before public traffic** you authorize the private cutover window. Record image digests, compatible rollback version, database and object manifests, capacity, alert routes and named operators. Freeze writes for the final delta. Keep providers and outbound mail gated during restore tests.
2. **At cutover** enable the prepared, currently inactive production backup profile on fresh isolated volumes before the first production import. Verify the base, WAL archiving, media history and alerts. Time a disconnected restore with private media, compare checksums and payment evidence, and rehearse compatible image rollback and worker shutdown. Hold traffic if any check fails.
3. **Before opening checkout** verify TLS, DNS, origin, private access, editor recovery, callbacks and production isolation. Run only explicitly approved controlled transactions and mail checks. Pascale confirms receipts, ledger, cancellation and donor balances. Record release approval from both owners.
4. **Open and monitor** queue age, failed jobs, provider differences, archive lag, storage, mail failures and unanswered questions daily for the first week. Pause affected checkout on incorrect billing. Restrict exposed content and pause related mail on privacy incidents. Preserve evidence and cancellation access. Reconcile in-flight activity before reopening.

## Agreed post-launch work

Keep local and Coolify source copies for now. Independent encrypted off-server retention and a restore rehearsal remain a release-owner follow-up after launch. A server loss can destroy live records and their on-server backups. The public source archive cannot reconstruct private data. Revisit catalogue query cost and dependency exceptions at the first monthly review.

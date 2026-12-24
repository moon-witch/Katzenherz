# Katzenherz technical implementation plan

**Purpose.** Build a single mobile-first website, installable PWA and editor workspace. Deliver the [product plan](product-plan.md) in full. Use the [design direction](design-direction.md) for prototypes, the [backlog](delivery-backlog.md) for acceptance and the [data and workflow contracts](data-and-workflows.md) for migrations, business rules and failure handling.

## Start here

Use the [project guide](README.md) to locate the implementation and the [implementation record](implementation-status.md) to check which parts have been verified.

1. Establish the project and isolated staging environment. Start merchant approval checks and Instagram access checks immediately.
2. Run the high-risk proofs below in parallel with a thin end-to-end feature. Have the editor sign in, create a German cat profile with a photograph, approve it and see the public card on a second phone. Then save it as a favourite under a different account. This exercises the trust boundaries before adding payment state.
3. Review the proof results, pin the tested versions and revise the estimate. Implement the remaining increments in order. Keep incomplete integrations behind environment switches. Public launch requires both automatic payment routes and the complete feature set.

## Runtime architecture

```mermaid
flowchart TD
  Browser[Browser and installed PWA] -->|HTTPS| Web[SvelteKit web]
  Browser -->|Scoped uploads| Objects[Garage S3]
  Web --> DB[(PostgreSQL)]
  Web --> Objects
  Web -->|Checkout and verification| Payments[PayPal and TWINT partner]
  Payments -->|Notifications| Web
  Web --> Agent[Server-side OpenAI tool loop]
  Agent --> MCP[Internal MCP tools]
  MCP --> Domain[Editorial services]
  Domain --> DB
  Jobs[Worker and scheduler] --> DB
  Jobs --> Objects
  Jobs --> Payments
  Jobs --> Mail[Transactional email]
  Jobs --> Instagram[Instagram API]
```

Deploy a modular SvelteKit application and a separately restartable worker from the same commit on Coolify. Run the web process using [adapter-node](https://svelte.dev/docs/kit/adapter-node). Keep business logic in shared server modules. The worker imports those services directly and never calls privileged browser routes. Start with one PostgreSQL database per environment and a database-backed job queue. Avoid a separate queue server until measurements justify it.

### Project layout

```text
src/routes/
  [locale=lang]/           home, association pages, cats, news, campaigns
  [locale=lang]/mein-bereich/  favourites, sponsorships, Q&A, preferences, gifts
  [locale=lang]/admin/     chat, drafts, inbox, import and payment exceptions
  api/                     auth, uploads, private media, chat streaming, webhooks
  launch/                  uncached role-aware PWA entry
src/lib/
  components/              account, common, editorial, giving, Kai and public UI
  account/                 member state and supporter updates
  donations/               gifts, appeals and contribution trends
  editorial/               editorial models, differences and translation planning
  kai/                     conversation state and task registry
  navigation/              browsing, focus, transitions and installation
  i18n.ts                  supported locales and shared messages
  offline/                 device queue, version upgrades and sync state
  server/                  auth, db, policies, domain modules, integrations, MCP
src/hooks.server.ts        resolve session and locale, assign correlation ID
src/service-worker.ts      static resources and neutral offline editor shell
worker/                    queue runner, reconciliation, imports and media tasks
migrations/                ordered schema changes and indexes
tests/                     fixtures, contracts, integration and browser journeys
ops/                       Dockerfile, local services, recovery and release runbooks
```

Validate locale routes against de, de-CH, en and el. Use server-rendered public content with canonical and alternate-language links. Store filter state in query parameters and restore position after navigation. Combine name, sex, age, special needs and location with stable ID tie-breakers. Save favourites through idempotent add/remove actions. Resume the intended action after sign-in using an internal return path.

### Server boundaries

| Entry point | Contract |
| --- | --- |
| Page loads and form actions | Use server-side session and object policies. Public queries select approved content only. Validate inputs and check origin on mutations. Keep secrets in server-only configuration. |
| POST /api/checkout | Accept purpose, method, target, request key and allowed amount or term. Compute actual cost server-side. Return provider handoff and an opaque status reference. |
| POST /api/webhooks/[provider] | Verify provider-specific authenticity, persist events and return promptly. No browser session dependency. |
| POST /api/uploads and /api/uploads/[id]/complete | Require verified editor, bind to draft and ownership, return scoped part permissions and confirm uploaded parts. |
| GET /api/media/[attachment] | Resolve attachment access before streaming bytes. Support ranges and deny unauthorised originals. |
| POST /api/admin/chat | Stream limited draft suggestions. No publish capability. |
| POST /api/admin/drafts/[id]/publish | Require verified editor, expected revision, confirmed audience and unique request key. Return a conflict when stale. |
| GET /launch | Validate the session on every launch. Open chat for a verified editor and the localised homepage for others. Respect explicit deep links. |

Use consistent error codes for field errors, expired sessions, permission failures, stale versions, rate limits and provider outages. Log a correlation ID without private payloads. Validate all redirects against an allowlist.

## Build and infrastructure choices

**Confirmed stack.** Use strict TypeScript, SvelteKit, Node.js LTS, pnpm, Drizzle ORM, PostgreSQL, Garage on Coolify and OpenAI with internal MCP. Pin mutually compatible releases in the lockfile, package manager declaration and container image. Use SvelteKit form actions for routine writes and endpoints for streams, webhooks and uploads.

**Bootstrap.** Scaffold a minimal SvelteKit project in the existing directory without replacing docs. Add type checking, formatting, linting, Vitest and Playwright. Build a single image with web and worker commands. Bundle the worker independently of SvelteKit runtime aliases. Validate environment variables separately for each process. Provide a sample environment file containing names and dummy values only.

**Local setup.** Run development PostgreSQL, Garage and Mailpit with disposable credentials. Provision named buckets and a synthetic editor. Seed two cats sharing a name, two locations, a memorial, a campaign and sample payments. Default to simulated payment, Instagram and AI adapters until sandbox credentials are supplied. Document pnpm scripts for dev, worker, checks, unit tests, integration tests, browser tests, build, migration generation and migration application.

**Database changes.** Use the [Drizzle migration workflow](https://orm.drizzle.team/docs/migrations) with generated SQL reviewed in version control. Test migrations on fresh and populated databases. Run one release migration task before web and worker rollout. Expand schema, deploy compatible readers and writers, backfill in batches and remove unused columns in a later release. Never auto-push development schemas to production.

**Garage.** Run Garage on Coolify with persistent metadata and data volumes. Separate staging, private originals and public approved derivatives with distinct buckets and scoped credentials in each environment. Use the AWS SDK for JavaScript v3 with the Garage endpoint, configured region and path-style access. Restrict browser upload origins, methods and headers. Expose ETag for part tracking. Test signed part URLs through the actual proxy hostname, list-parts recovery, completion, abort and byte ranges against the pinned server. Keep administration and cluster ports private. The [Garage compatibility table](https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/) lists multipart support and no object versioning. Use fresh immutable object keys on edit and independent backups.

### Queue and delivery guarantees

Insert durable jobs in the transaction that changes business state. Workers claim due rows in short transactions with [PostgreSQL SKIP LOCKED](https://www.postgresql.org/docs/current/sql-select.html), set a lease, then commit before network calls. Renew long leases, reclaim expired jobs and bound retries with increasing delays and jitter. Alert on exhausted attempts. Give sign-in and cancellation work priority over imports and transcoding. Run CPU-intensive processing with separate concurrency limits so a video cannot starve billing.

Leave the production SMTP server configurable until deployment. Use [Nodemailer SMTP](https://nodemailer.com/smtp) with configurable host, port, TLS mode, credentials and sender. Test SMTP authentication and actual delivery to representative inboxes. Check sender domain authentication, sending limits and bounce handling. Keep codes out of persistent job payloads. Send the code directly in the authentication flow with a short timeout and controlled retry. Use a separate queue for notifications. Never send an expired code from a backlog.

Before email delivery recheck recipient access, preferences, language, gift mode and memorial status. Use stable message references and a unique business key. SMTP acceptance does not prove inbox delivery. If the connection drops after submission, mark the result uncertain for review instead of blindly resending. Test staging through Mailpit with outbound production SMTP disabled.

## Proofs required before committing integrations

| Proof | Evidence to record | If it fails |
| --- | --- | --- |
| Recurring CHF payments | Existing account owner demonstrates eligibility for sponsorships. Test CHF 15 and a higher amount, initial authorisation, automatic renewal, failure, revocation, cancellation and reconciliation on each route. Confirm contract fees and notice lead time. | Compare eligible partners with the same test matrix. Continue with simulated events. Hold launch until both routes pass. |
| Editor authentication | Verify a fresh email-code login cannot access an editor action until a second factor succeeds. Test a lost phone, recovery and session revocation. | Block editor roll-out until every privileged entry point passes. |
| Phone capture | Use real iPhone and Android devices to install, capture a large representative video offline, reopen, reconnect, interrupt upload and recover one draft. Measure storage, transfer time and peak worker memory. | Resolve browser or storage incompatibilities before promising media limits. |
| Instagram | Read a new image, carousel and Reel from the authorised professional account. Reconnect after token loss. Check the activation cutoff. | Use manual entry during development. Track platform access as a launch dependency. |
| Operations | Restore database and objects into isolated staging, verify private files and replay a test event without sending real email or charges. | Adjust backup design and repeat before loading production data. |

### Payment adapters

Start with [PayPal subscriptions](https://developer.paypal.com/docs/subscriptions/integrate/) and the existing acquiring partner for [TWINT automated payments](https://www.twint.ch/en/business-customers/products/twint-for-online-shops/automated-payments/). Verify TWINT’s initial payment with authorisation, advance notice and removal of the payment method. Test whether removing a shared authorisation affects other agreements. Present the impact before revocation. Confirm whether each route accepts the chosen monthly amount without manual plan provisioning. Escalate unsupported amounts instead of silently limiting choices.

Define one-time checkout, recurring signup, status read, cancellation, event verification and settlement reconciliation behind provider adapters. Implement a collection command only for merchant-scheduled agreements. Keep payment credentials with the provider. Record contract fixtures for valid, invalid, duplicate, reordered and late events. The [workflow contracts](data-and-workflows.md#checkout-and-reconciliation) define local effects.

### Account controls

Use [Better Auth email OTP](https://better-auth.com/docs/plugins/email-otp) for one-time sign-in codes and server-side sessions. Apply short expiry, attempt limits, resend cooldown, generic responses and per-address and network rate limits. Keep codes, invitation tokens and session cookies out of logs. Require secure, HTTP-only cookies and revoke sessions on recovery.

Require email OTP followed by a passkey for the editor. [Better Auth’s 2FA guide](https://better-auth.com/docs/plugins/2fa) explains why passwordless OTP needs explicit enforcement. Use [SimpleWebAuthn](https://simplewebauthn.dev/docs/packages/server) for the second step. Until it succeeds, restrict the editor session to authentication or sign-out. Verify single-use challenges bound to that session, the registered credential, expected origin, relying party ID and user verification. Rotate the session after success. Check the current staff grant and session verification on every privileged operation. Block alternate sign-in and account-management routes that could bypass the challenge.

Bootstrap the sole editor using an operator-run command, verified email and a short-lived enrolment grant. Under supervision register two distinct credentials on separate devices. Test both independently in the browser and installed PWA. Store credential IDs, public keys, counters and revocation state. Never treat a copy of the same synchronised credential as the second registration. Require fresh verification to add or replace a credential. On phone loss, use the backup, revoke lost credentials and sessions and enrol a replacement. If both are lost, repeat supervised identity verification and invalidate all prior access. Email alone cannot reset the editor’s second factor.

## Delivery sequence and test ownership

Use the [backlog IDs](delivery-backlog.md) as test tags. Ranges include design, implementation and testing. One developer at five days per week gives 65–110 developer days or 13–22 weeks before external delays. The proof work is included. Reforecast after phase 1.

| Phase | Days | Acceptance coverage | Demonstration |
| --- | ---: | --- | --- |
| 1. Discovery and proof | 6–9 | F1, F3 | Record the integration matrix above. Walk through the mobile gallery and editor prototype using the customer reference. Identify account approvals still pending. |
| 2. Website and accounts | 13–21 | F2, F4, F5, D1, D2, D8, V5, W1, W2, W4 | Deploy staging, seed synthetic people and five manually entered profiles. Show four locales, editable public pages, favourites, media permissions, PWA launch and sign-out. Use manual publishing first. |
| 3. Contributions | 12–20 | D3, D4, D5, D6, D7, S6 | Prove two independent agreements, both methods, campaign closure, notices, grace, settlement and exceptions. Reconcile provider totals with the ledger. |
| 4. Sponsor experience | 10–16 | G1, G2, G3, G4, S1, S2, S3, S4, S5 | Demonstrate a gift, an overlapping sponsorship, a private answer and a memorial with pending jobs. Verify every access boundary against a second account. |
| 5. Mobile editing and automation | 15–27 | V1, V2, V3, V4, V6, W3, W5 | Complete offline capture, a single upload after retries, Instagram draft matching and publication from chat. Retest W1 and V5 through the assistant. Repeat with AI disabled using manual editing. |
| 6. Pilot and release | 9–17 | All 34 items | Run the pilot script, device matrix, controlled live payment checks with association approval, recovery drill and editor handover. Record pass evidence and remaining defects. |

### Test layers

- **Unit tests with a controlled clock.** Exercise prices, calendar intervals, scope of history, seven-day grace, fallback language, notification eligibility and overlapping entitlements.
- **Integration tests with real PostgreSQL and S3.** Migrate from empty and previous release schemas. Race two workers, approvals, invitation claims and provider events. Crash workers between external success and local acknowledgement. Verify restart produces one recorded effect or a visible reconciliation case.
- **Provider contracts.** Keep sanitised fixtures and sandbox tests separate. Simulate payment timeouts, import token expiry, mail rejection, AI tool misuse and malformed responses. Do not send live customer data through CI.
- **Playwright and real devices.** Run Chromium and WebKit against staging. Check 320, 390, 768 and 1440 px, keyboard and screen-reader labels, colour contrast, long Greek copy and media captions. Test installation, camera access, storage pressure and offline restart on physical phones.
- **Load and recovery.** Run concurrent uploads, video processing and gallery visits on the intended server size. Measure response time, queue lag, disk headroom and restoration time. Tune concurrency before approving the server budget.

## Deployment, observability and recovery

**Coolify topology.** Separate production and staging domains, passkey relying parties, networks, volumes, credentials, buckets and external accounts. Expose the website and required signed object endpoints over HTTPS. Keep PostgreSQL, worker and internal management interfaces off the public network. Set the canonical web origin explicitly. Validate forwarded headers and upload limits behind the deployed proxy. Use container health checks for liveness, schema readiness and worker heartbeat.

**Release pipeline.** Require a frozen lockfile install, type checks, lint, unit and integration suites, production build and browser smoke tests. Tag the image with the commit ID. Deploy to staging, run migrations once and verify launch, login, a media upload, test checkout and editor publication. Record approval and backup status before deploying the same image to production. Drain old workers before incompatible changes. Roll back to the previous compatible image on failed smoke tests. Pause affected jobs and fix forward for incompatible schema changes.

**Signals.** Track sign-in delivery failures, rejected access, webhook lag, unreconciled amounts, failed cancellations, oldest job age, import freshness, media failures, disk usage, backup age and OpenAI spend. Alert the operator through a channel independent of application mail for authentication or mail failure. Report the product metrics from internal event counts, without putting names, messages, credentials or signed links in logs. Measure server, backup and model costs during the pilot against the €5 and €10 monthly assumptions.

### Encrypted backups to a second managed server

Use a dedicated [restic repository over SFTP](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html) on the user’s other server. Isolate credentials, verify the SSH host key and keep recovery keys separately available outside both hosts. Restrict destructive access using destination-side snapshots or retention controlled on the backup server. Confirm capacity and bandwidth with representative videos.

Proposed starting targets are a maximum 24 hours of data loss and a four-hour recovery time, subject to a timed restore. Keep 14 daily, eight weekly and six monthly snapshots initially. Confirm retention against association requirements before live data. Increase frequency or use PostgreSQL continuous archiving if the measured risk requires it.

1. Nightly, pause deletion of referenced media. Create a consistent [PostgreSQL custom-format dump](https://www.postgresql.org/docs/current/app-pgdump.html) and matching manifest of immutable object keys and checksums from the same database snapshot. Include schema version, image identifier and infrastructure configuration needed to rebuild. Protect temporary files on encrypted storage.
2. Maintain a local incremental export of completed Garage objects through the S3 API. Check every manifest reference and back up the dump, manifest and matching files together with restic. Budget local staging disk. Verify the snapshot before resuming cleanup. Alert immediately on failure or missed schedules.
3. Before launch and quarterly, restore to a fresh isolated environment with outgoing payments, mail, AI, Instagram and workers disabled. Restore the database, recreate buckets and permissions, rehydrate objects and compare checksums, row counts, ledger totals and media access. Time the exercise and record evidence.
4. For a live recovery, reconcile all provider activity since the snapshot before enabling charges or mail. Recheck cancellations, claims and notification history. Invalidate restored sessions and obsolete invitations. Resume workers in stages and monitor exceptions.

## First implementation tickets

| Order | Work | Completion evidence |
| --- | --- | --- |
| 1 | Scaffold project, environment validation and CI | Clean checkout builds both processes and runs tests without external credentials. |
| 2 | Bring up PostgreSQL, Garage and Mailpit | Migrate twice safely, upload and retrieve a fixture, receive a local test message and restore a backup. |
| 3 | Implement email OTP and editor passkey gate | A supporter signs in. An email-only editor session fails every admin route. Both registered devices independently complete sign-in. |
| 4 | Build the profile-to-favourite journey | Editor publishes from a phone. Visitor saves a cat and sees it on another device. Unpublished media remains private. |
| 5 | Complete payment, Instagram and offline proofs started on day one | Attach test evidence, cost assumptions, external blockers and owners to the release checklist. |

The editor and operator can start these tickets before production SMTP is selected. Production sign-in requires a working SMTP server and a successful delivery test. Payment activation, Meta permissions, real device behaviour and recovery targets remain validation work.


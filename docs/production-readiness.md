# Production readiness

**Keep checkout closed.** PayPal and TWINT still use a [local simulator](../ops/checkout.md). The most valuable next step is getting a real donation from checkout to confirmation and matching it to the amount received.

## What matters for launch

| Priority | What needs to work | Who can move it forward |
| --- | --- | --- |
| 1 · Giving | Test a one-time donation, a monthly sponsorship and a gift. Check the amount, currency, receipt and member history. Make sure a failed payment, cancellation or refund cannot cause a second charge. | Joshua provides PayPal and TWINT sandbox access. Engineering connects both providers. Pascale checks the records. |
| 2 · Staying in touch | A donor can sign in, receive an email, ask a question and see the reply. Pascale can post a photo update and answer from her phone. | Joshua configures the domain and mail service. Pascale confirms the inbox and tries these tasks on her phone. |
| 3 · Existing supporters | Match each donor to the right cats, payments and certificates. Test one invitation with permission before sending a batch. Keep existing transfers unchanged until the donor chooses online payment. | Engineering can rehearse with synthetic data now. Pascale reviews exceptions and approves invitations. |
| 4 · Trust and recovery | Publish only approved stories, photos, figures and association information. Check privacy and gift terms. Activate backups before importing live data, prove a restore works and confirm Pascale can recover access. | Pascale approves the content. Joshua handles hosting, backup and recovery. Both approve launch. |

**Before the first real invitation**, ask Pascale to try the weekly flow on her phone using a test account. Check that the reminder, recipient count and reply preview make sense to her. Rehearse one donor match and check the dates together before inviting others.

[Fourth week](#fourth-week--findings-on-8dfc4af) · [Latest changes](#fourth-round--local-progress-after-8dfc4af) · [Weekly improvements](#second-round--staged-in-96c443f) · [Latest staging results](#latest-verification--29-december-2026) · [Access needed](#decisions-and-access-needed-first) · [Implementation details](#work-that-needs-the-inputs-above) · [Launch steps](#p0-final-gate--separate-release-approval-required)

## Weekly workflows · staged in 4fb4d8e

This release included [0065](../migrations/0065_weekly_care.sql), bringing the migration count to 66.

- **1 · Daily work.** The dashboard and Kai include the weekly update list. Inbox previews, direct replies, private draft saving and a next-question link reduce repeat navigation.
- **2 · Weekly updates.** The planner offers the last shared post, draft continuation and a 24-hour reminder. Routine shared text and photo posts can publish from a single review with audience revalidation. Video, personal and correction flows retain full review.
- **3 · Sponsor welcome.** Successful active sponsorships link to their timeline. The tab counts cats with unseen posts from the past 30 days. Viewing each post records a private read receipt. Duration labels omit zero units.
- **4 · Clearer wording.** Kai offers a first step before validation and uses plain German for delivery status, audience and language review.
- **5 · Donor lookup.** Under Beiträge, verified accounts link to their sponsorship periods, missing renewals, payment history, conversations, certificate availability and existing transfer or invitation workflow. Searches stay out of chat and URLs. After linking, editors can record another agreed bank-transfer sponsorship with a confirmed date and amount. This grants access without creating a payment or changing a bank instruction.
- **6 · Monthly giving.** Manage groups amount changes and both stop options. The recovery page distinguishes access from the cancellation date and links to a private message. Provider changes and immediate repayment remain unavailable until merchant integration.
- **7 · Staying close.** Timeline conversations support inline replies. A quiet heart on an update contributes to a count in the editor view without sending mail. Messages include a private preview and the timeline marks the start of the sponsorship.
- **8 · Welcoming existing supporters.** For a week after linking, the member sees their cats, dates and reassurance about existing transfers. Participating campaigns link to a published follow-up where one exists.
- **9 · Less searching.** Contributions surface discrepancies, failed checks and stop requests first. Kai offers the latest open conversation and up to four favourite tasks on this browser. Only task identifiers are stored as preferences.

### Local checks for the nine packages

The [weekly walkthrough](../tests/browser/weekly.spec.ts) used separate editor and donor accounts in Chromium. It checked the widths of the dashboard, timeline and donor lookup at 390, 768 and 1440 pixels. The rest of the interaction ran primarily at phone width. Changing email consent between review and publication rejected the stale review. After refreshing, the update was visible privately without queuing an email for that donor. The walkthrough also exercised postponing a reminder, restoring an unsent reply, thanking the team and replying in the same thread.

- The production build, type checks, formatting and lint passed. All 127 unit tests and 131 database integration tests passed with synthetic data.
- The weekly check confirmed that a member cannot access the staff donor lookup or thank someone for another member’s private update. It also checked a second manual agreement, unchanged payment count and timeline access.
- The donation journey caught a race between recording a viewed update and following an older-post link. The read confirmation now updates the badge without reloading the timeline. Chromium passed donation, gift, cancellation, renewal, member messaging, workspace, Kai and invitation checks.
- Both editor tests passed, including profile and story publishing, protected text, photo and video posts, stale approvals, replies, notification history and access controls. Screenshots of the phone inbox, sponsorship card and recovery page were reviewed.
- Across the targeted suites, 24 browser checks passed. The final cross-browser run passed all 16 member, monthly contribution and giving tests in Chromium and WebKit. The other eight covered the weekly walkthrough, workspace, Kai, transfer invitations and editor journeys in Chromium. Tests used local payment simulation and Mailpit. No live charges, external mail or staging changes were made.

## Latest verification · 29 December 2026

[Release 8dfc4af](https://github.com/moon-witch/Katzenherz/commit/8dfc4af68a3dcc833451f1a8973331a636d4aceb) is on [shared staging](https://katzenherz-staging.moonwitch.art/de). It includes all six third-round changes from 60025ef and a fix for the unsent-message dialog. Checkout remains paused. Production is unchanged.

| Scope | Results and limits |
| --- | --- |
| [GitHub Actions](https://github.com/moon-witch/Katzenherz/actions/runs/52604560170) | All seven jobs passed. The previous run caught WebKit dismissing the dialog during history restoration. Waiting for the browser to restore history fixed it. Three local repeats per engine passed. |
| Migration | The initial probe gave a false positive. Startup then failed on the missing certificate year. Staging returned 502 and 503 for about 3 minutes 40 seconds. A guarded migration verified 67 migrations and 342 matching publications. Temporary access was removed. |
| Coolify | Final build `vrziwjxc1wt6rjv9zn8cux0y` took 113 seconds. The homepage and health endpoint returned 200 about 62 seconds after restart. Web and worker were healthy and reported the exact revision on Node 26.15.1. |
| Shared staging | Public navigation and locales passed. Chromium and WebKit covered login, five member tabs, all three gift designs and 30 paused checkout checks. Both keeping and discarding text after Back passed at each width. All six read-only runs reported zero errors, failed resources or writes. |
| Private Coolify staging | All 60 Chromium checks passed with a virtual passkey and synthetic records, including Kai, reminder undo, two cats named Luna, CHF/EUR comparisons in simulation, certificate enquiries and private replies. The temporary app was removed. |

Before the next schema change, require the migration job’s completion marker and expected migration count before switching traffic. Keep the existing web and worker running if either is missing. Both 4fb4d8e and 60025ef experienced avoidable downtime here.

The browser runs used emulated widths of 390, 820 and 1440 pixels. Physical phones, production mail, real provider callbacks and a live donor import remain unverified.

## Fourth week · findings on 8dfc4af

Two completed local Chromium runs extended the [weekly walkthrough](../tests/browser/weekly.spec.ts) with a returning donor, a prior-year transfer and repeat requests. The first setup attempt omitted the transfer from the ledger. Both completed runs loaded it when linking the account. The simulation used separate test accounts, a disposable database, Mailpit and simulated payments. Most interactions ran at 390 pixels. Pascale has yet to try this herself.

| Day | Pascale | Donor |
| --- | --- | --- |
| Monday | Postponed Luna’s update, found it on the dashboard and restored it. Tested expiry separately. | Kept access while the reminder was postponed. |
| Tuesday | Refreshed the saved update after a change in email preferences. Checked the new count and approved again. | Received the private update without a queued email and sent a heart. |
| Wednesday | Recovered a saved reply after reloading and sent it privately. | Kept an unfinished question, continued the conversation and marked the answer resolved. |
| Thursday | The form offered the already sponsored Luna in Patras. Saving correctly blocked a duplicate but returned to the account choice. Reopening the assignment allowed adding Luna in Athens at CHF 32 a month. | Both cats were identifiable by location. CHF 15 online plus CHF 44.50 by transfer totalled CHF 59.50. Recording the new agreement created no payment order. |
| Friday | Two submissions for the same pending 2024 certificate produced two open conversations and two identical dashboard tasks. | The archive still offered “Für 2024 nachfragen” after sending. “Fehlt ein Jahr?” opened a general message without a year field. The payment page’s “Pascale kontaktieren” also opened a blank general question. |

### Fourth round · local progress after 8dfc4af

1. **Staging releases.** The [runtime renderer](../ops/staging-runtime.mjs) now requires a recent, successfully exited Docker job on the expected network and pinned image. It checks the migration count against the journal and the final revision marker before producing Compose. The [runbook](../README.md#staging-release) and local rollout drill use this gate. Manual Coolify edits bypass it. Rehearse on the target host before rollout.
2. **Existing sponsorships.** The invitation form flags existing online sponsorships. The assignment form marks recorded cats, links to their details and retains the donor, date, cat and amount on a rejected save. The database still checks for conflicts.
3. **Certificate enquiries.** The archive links to open conversations, including requests for missing years. Repeated submissions for a member and year reuse the open thread. A changed message becomes a follow-up. After closure a new conversation can start.
4. **Contacting Pascale.** Each recorded sponsorship opens an editable message with “Bestehende Patenschaft” selected. The cat and location come from the signed-in member’s own record. No payment details are copied.

The login screen centres the validity note under the address and removes the left border from code errors. The contributions page groups the five donor and statement actions in one compact section. Kai keeps the next task on Aufgaben. Start and Heute omit draft shortcuts. Chats includes a link to saved drafts only when the editor has any, so drafts remain accessible even after chat deletion.

**Local verification.** Build, type checks, lint, formatting and design checks passed. All 128 unit and 133 integration tests passed. Concurrent certificate submissions returned one conversation with one notification. A distinct follow-up stayed in that conversation and a fresh enquiry after closure created another. Existing duplicate threads were left intact.

A private Docker network with disposable PostgreSQL rejected a successful container exit with no receipt. Two runs of the candidate staging script, first on an empty database and then on the migrated database, verified all 67 migrations. The runtime renderer produced Compose only with valid evidence. This used a local Node image and the built migration script. The real Coolify deployment still needs to exercise the gate.

Across this round, 10 login and member checks passed in Chromium and WebKit and six Chromium checks covered the weekly visit, direct transfers, workspace and Kai. After removing the draft tab, the weekly visit passed again. It opened a saved draft list from Chats in a second tab and verified that the shortcut disappeared after publication. Responsive checks covered 320–1440 px. The layout scanner flagged the year corner sliding partly offscreen with the hidden header, as designed.

These findings leave the launch priorities at the top unchanged. Prioritise a real payment rehearsal and Pascale’s own phone trial over further interface changes.

## Third week · findings on 96c443f

Two local Chromium walkthroughs and one focused retry on 96c443f used disposable accounts, Mailpit and simulated payment events. Most interactions ran at phone width. The days below compress a typical week. These are observations from the simulation, with a personal trial by Pascale still to come.

| Day | Pascale | Donor |
| --- | --- | --- |
| Monday | Opened the planner from the dashboard and postponed Luna’s 41-day wait. Kai then said nobody was waiting. | The sponsorship remained active. |
| Tuesday | After the simulated reminder expired, prepared a private update. The first approval was correctly rejected when email preferences changed. Choosing “Zur Prüfung” and then “Verwerfen” preserved the story, reset approval and refreshed the email count from one to zero. | The update appeared privately with no email queued. A heart reached Pascale. |
| Wednesday | A saved reply survived reload. Once the donor resolved the thread, it left the open queue. | Reloading before sending lost the question. After retyping it, the donor received a reply and could close the exchange without creating a new task. |
| Thursday | The lookup distinguished Luna in Athens from Luna in Patras. Online history still showed only “Luna”. | CHF 15 online plus CHF 44.50 by transfer correctly totalled CHF 59.50. Adding a CHF 32 monthly agreement created no charge. With EUR selected, the optional switch offered EUR 32. The simulation stopped before authorisation. |
| Friday | A request about a 2025 certificate arrived under “Kontaktformular” and “Allgemeine Frage”. The thread had no direct link to the donor record. | The archive showed the certificate was pending. “Fehlt ein Jahr?” opened a blank general message. |

### Third round · staged in 8dfc4af

1. **Payment switches.** The checkout compares the existing CHF transfer with the proposed monthly amount before consent. EUR switches explicitly describe the new currency and fixed amount. Other online renewals continue unchanged. The standing-order acknowledgement remains mandatory.
2. **Fresh approval.** The saved review now offers “Empfänger neu prüfen” with previous and current recipient and email counts. Approval resets. Unsaved editing forms keep their discard warning.
3. **Certificate enquiries.** A pending past year opens an editable message with the year carried separately through preview, inbox, tasks and the verified donor record. No PDF is issued by asking. Staging has [0066](../migrations/0066_certificate_questions.sql).
4. **Postponed work.** The dashboard links to deferred reminders outside the open count. The planner shows the cat, place, Zurich return time and an undo button scoped to that editor and reminder.
5. **Unsent messages.** Leaving an unfinished question, reply or edit asks for confirmation. Message text stays in the live form. No draft is retained on shared devices.
6. **Payment history.** Member and editor payment rows show the cat and location, including gifts. Region names follow the member’s selected language.

### Third-round verification

Local build, type checks, formatting, lint and design checks passed. All 127 unit tests and 133 integration tests passed on disposable data, including migration 0066 and checks that a mismatched or unverified account cannot create a linked certificate enquiry.

The two Chromium walkthroughs covered a transfer switch, an edited certificate request, reminder undo and expiry, a changed email count, unsent questions and two cats named Luna. All 16 member, monthly giving and checkout tests passed across Chromium and WebKit. A focused repeat in both engines confirmed that cancelling Back keeps the unsent reply. All six Chromium tests for Kai, the workspace and editor passed, including reduced motion, sign-in and private updates. Responsive checks sampled widths from 320 to 1440 pixels.

These checks used simulated payments, Mailpit and test accounts. The final staging results are recorded above.

## Earlier deployment · 4fb4d8e

| Scope | Results and limits |
| --- | --- |
| [GitHub Actions](https://github.com/moon-witch/Katzenherz/actions/runs/52511456356) | All seven jobs passed on attempt two. Slow Ubuntu downloads delayed the workspace job before browser tests began. A fresh runner completed it and final verification passed. |
| Coolify | Image build `jmbib4xw35lza6zwdea2h65v` took 150 seconds. Web and worker were healthy on Node 26.15.1 and reported the exact expected revision. |
| Migration | The first migration job failed to run and the initial schema check missed a missing table. Staging returned 502 and 503 during the restart. A guarded migration confirmed 66 migrations and 342 matching publications. Temporary migration access was removed. The homepage and health endpoint returned 200 about 3 minutes 40 seconds after restart. |
| Shared staging | Chromium checked public pages and locales. Chromium and WebKit passed synthetic member login, five tabs, gift designs and 30 paused checkout checks. All six read-only runs reported zero errors, failed resources or writes. |
| Isolated Coolify staging | All 45 Chromium admin and Kai checks passed on the same revision with synthetic accounts and a virtual passkey. They covered access controls, inbox, donor lookup, draft recovery, tasks, widgets, certificates and sign-out. |

Widths were 390, 820 and 1440 pixels in emulation. Real devices, production mail, live payments and the production import still need verification.

**Before the next cutover**, prove the migration completed against the target database. Check the migration receipt and required tables before restarting either service. Stop the release if the job cannot run or the evidence is missing. Rehearse this failure case on the target host before launch.

### Second weekly walkthrough · 29 December 2026

This was a compressed local Chromium simulation with synthetic people, Mailpit and simulated payment events. The days describe a scenario. Pascale and real donors have yet to try it. The walkthrough extended the [weekly](../tests/browser/weekly.spec.ts), [transfer](../tests/browser/direct.spec.ts) and [giving](../tests/browser/giving.spec.ts) tests with observations of the screens after each handoff.

| When | Pascale | Donor |
| --- | --- | --- |
| Monday | Kai listed four tasks. Luna had waited 41 days for an update. Postponing it hid it until the simulated reminder expired. | An existing sponsor changed email preferences while the update was in review. |
| Tuesday | The stale approval was rejected. A fresh review let Pascale publish privately without sending unwanted mail. | The badge led to Luna’s post. Reading cleared the badge. A heart reached the dashboard and a question reached the inbox. |
| Wednesday | An interrupted reply survived a reload. Pascale reviewed the recipient and sent it privately. | The answer appeared in the timeline. The follow-up “Wie schön!” reopened the task as “Antwort offen”. |
| Thursday | Pascale added an agreed CHF 32 monthly transfer for another Luna. No new payment order was created. | The two cats had distinct places on their cards. A separate imported donor saw the correct CHF 44.50 past donation and CHF 52.50 monthly agreement. |
| Friday | The donor lookup showed two active Lunas with dates alone. The certificate workflow used a private PDF and a test mailbox. | A failed renewal produced one reminder. The recovery screen showed different access and cancellation dates, with immediate payment disabled. |

## Second round · staged in 96c443f

1. **Cat identity.** Donor lookup shows location, current paid amounts and payment methods for online coverage and active transfer agreements. Message links, outstanding payments and dashboard hearts include location.
2. **Renewal help.** Status refresh and a private team message come first. The two dates share a panel with an explanation of timeline access. Immediate repayment remains unavailable.
3. **Donation history.** The date filter, totals and paginated history include positive current transfer evidence with a bank label and purpose. The online-only section is labelled for imported donors. Agreements stay separate.
4. **Routine updates.** A single inline preview sits beside the audience count. Language comparisons open on demand. Detailed preview, explicit approval and publication checks remain available.
5. **Conversation resolution.** The member can explicitly close an answered conversation in the timeline or message view without sending another message. The server checks ownership, cat, current reply and open state. Ordinary replies still reopen the inbox task.
6. **Daily tasks.** A single linked row shows the longest wait and additional cats in the planner. Instagram rows use a short caption excerpt and date. The dashboard keeps task counts, donor search and draft access.

### Local checks for the second round

The production build, type checks, 127 unit tests and 132 integration tests passed locally. Coverage included corrected bank transfers, mixed payment sources, Zurich day filters, 40 same-day transfers across two pages, ownership, stale answers and duplicate resolution.

Across the local runs, 32 distinct browser checks passed. Eight Chromium checks covered the weekly handoff, direct donor invitation, Kai, workspace and editor. The other 24 covered giving, membership, monthly changes and the public support journey in Chromium and WebKit. The contact test initially ran against a build without the new draft safeguard. After rebuilding, both engines confirmed that typing a reply disables closure, clearing it restores the option and closure persists after reloading. The weekly test confirmed separate Athens and Patras entries, one visible preview, a stale consent rejection, private replies and explicit resolution.

Responsive checks sampled widths of 320, 390, 667, 768, 1024, 1151 and 1440 pixels. Screenshots were checked for the dashboard, lookup, review, timeline, transfers and renewal help. The existing year-review corner moves partly outside the viewport when the header hides. No horizontal page overflow was detected. These were local browser simulations using test accounts, Mailpit and simulated payment events. Formatting, lint and design-library validation passed. No new migration is needed for these six changes. Hosted checks for this revision are recorded above.

## Earlier evidence for 198f612

| Scope | Results and limits |
| --- | --- |
| [GitHub Actions](https://github.com/moon-witch/Katzenherz/actions/runs/52496805906) | All seven jobs passed on the final commit. They covered build, data and recovery, editor, workspace, Chromium, WebKit and final verification. Earlier failures exposed stale generated design data and an editor test that still requested `/en/arbeit`. Both were fixed. The test now checks the homepage work section before and after publication. |
| Coolify | Image build `gi0nqb62bonxlfqvscsze3js` took 58 seconds. The homepage and health endpoint returned 200 about 50 seconds after the restart request, following 502 and 503 responses. Web and worker were healthy and both reported the full expected revision on Node 26.15.1. Source tree digest `sha256:afcea9ac292ef1ce22006e07ca996182a5b515c0b095ca351a640983d9be128b`. Host verification of immutable image IDs remains open. |
| Database | No new migration in this release. The previous staging release `ba3aa76` verified all 65 migrations through [0064](../migrations/0064_provider_bindings.sql) and 342 matching staging publications on a guarded rerun. The earlier Coolify one-shot job reported `no_container`. Its outcome remains unconfirmed. |
| Shared staging · original links | Corrected the staging source fields for Pirate, Onkel and Azhar after matching their IDs to the archive. They had a shared approval label in place of their URLs. A fresh HTTP pass verified all 152 original addresses, with two direct responses and 150 permanent redirects to working destinations. All 30 retired route variants returned 404. Repeat against the final approved import and production domain. |
| Shared staging · public | The access gate returned 401, HTTP redirected to HTTPS and restricted admin routes returned 403. Chromium checked public navigation, the Favourites redirect, external links, the page fold and reduced motion. The review fit ten sizes in each of German, Swiss German spelling, English and Greek. The homepage-sized corner was absent from the review itself. |
| Shared staging · members | Chromium and WebKit passed synthetic email-code sign-in, five member tabs, review navigation and all three gift designs. All 30 disabled-payment checks passed across five flows, three widths and two engines. No live checkout was exercised. The separate read-only suite passed all six combinations with zero writes or failed resources. |
| Isolated Coolify staging · admin and Kai | All 42 Chromium checks passed on the same revision using synthetic data and a virtual passkey. Coverage included email-only denial, editor navigation, inbox layout, finance expansion, task links, sponsor queries, inline forms, tools, certificate upload, owner download, cross-account denial, removal and sign-out. No shared editor account or real donor data was used. |

Browser widths were 390, 820 and 1440 pixels. These were emulated viewports. Production SMTP, merchant callbacks, live charges, real donor migration, physical devices and recovery on the production host remain unverified.

### Earlier local verification

Local checks used synthetic data and the frozen archive. Build, type checks, lint, 127 unit tests and 130 integration tests passed across the preparation runs. The URL cleanup passed 76 browser checks, followed by 18 targeted checks after the final route removal. Both local editor tests passed after updating the publication journey. These runs overlap. Use the final hosted CI run above for the complete revision. The private PDF restore preserved its checksum and member access restrictions. A separate disposable production backup drill recovered a post-backup write from archived PostgreSQL WAL. The host operator still needs to confirm why Coolify reported no container for the standalone staging job.

| Order | Implementation | Evidence and remaining checks |
| --- | --- | --- |
| 1 · P0 · Mail-safe rehearsal | Complete locally. Merge [rehearsal.yaml](../ops/production/rehearsal.yaml) instead of activate.yaml with database.yaml and runtime.yaml. Set `KH_MAIL_APPROVED=rehearsal` and `KH_PAUSED_CHECKOUTS=all`, omit SMTP and contact bindings, and keep ingress private. Only the health endpoint is available through the application hook. Both services use only the internal Docker network. The worker checks database health without claiming jobs. Live sign-in mail also requires explicit approval. | The [isolated Docker drill](../ops/checks/isolated-runtime.sh) passed health, blocked login, invitations, contact and donation requests, preserved three queued jobs and verified worker shutdown. Both template modes rendered and 28 invalid variants were refused. Host inspection requires both containers to report the rehearsal and checkout settings. Repeat on the production host before enabling delivery. |
| 2 · P0 · Migration and recovery | Complete locally. A [host runner](../ops/production/migrate.mjs) verifies the image and private network, sends credentials through stdin to a [one-shot migration](../ops/production/migrate.ts) and removes the container. It requires a matching receipt, clean exit and cleanup. No staging translations or fixtures run. | Disposable PostgreSQL clean install, upgrade from 64 migrations, repeat to 65, elevated-role rejection and previous ba3aa76 web and worker compatibility passed. Negative tests covered missing container, stale receipt, failure and cleanup. Repeat on the production host with real pinned images. |
| 3 · P1 · Public URL migration | Verified on staging. [Server redirects](../src/lib/server/publicLinks.ts) point original German URLs to their canonical replacements with HTTP 301 for GET and HEAD. Cat links require an unambiguous archive source and a currently public profile. No development routes or client-side fragment handler were added. | Two archive passes preserved 337 revision IDs and translation matches. The server resolver matched all 150 moved paths against the page index. Chromium and WebKit tested first visits, reload, language choice, sitemap exclusion, hidden profiles and 404 responses. Check the refreshed archive and final domain before cutover. |

### Which links to preserve

The [December page index](design/assets/website/pages.json) contains 152 original addresses. Keep `/` and `/spenden` working directly. The 150 moved paths comprise 143 cat profiles, the blog index and its three pagination addresses, the old sponsorship article and the two regional pages. Published cats go to their profiles, the old lists to the catalogue, sponsorship information to help and the regional pages to the relevant caregiver stories. The Pirate source belongs to the profile. A missing or held destination has no fallback to the homepage.

The previous count of 331 included 188 internal widget identifiers from the regional archive. None were HTML anchors in the saved pages. They remain source metadata only.

Removed the development-only pages `/arbeit`, `/aktionen` and `/mein-bereich/{wirkung,benachrichtigungen,geschenke}` in all languages. Their sections now live on the homepage, help, donations, account and sponsorship pages respectively. Gift emails and link replacement use the sponsorship page. New private questions start on the timeline. Removed the old threadless question URL while retaining individual conversations and email deep links. The [browser checks](../tests/browser/public-links.spec.ts) require a direct 404 for each retired path with all four language prefixes and without a prefix. Keep redirects out of the sitemap and link internally to current URLs. [Google’s site move guidance](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) recommends permanent redirects for moved pages and 404 or 410 for removed content without a replacement.

The 342 staging translation matches include staging content and are separate from the 337 original revisions in the isolated import.

## Earlier changes retained in this release

- **Public site.** The homepage gives the featured campaign more space. Campaigns, caregiver stories, news filtering, sponsorship navigation, typography and mobile layouts changed. Favourites update in place. External story sources and [Teaming](https://www.teaming.net/katzenherz) open in new tabs. The [annual review](https://katzenherz-staging.moonwitch.art/de/jahresrueckblick-2026) now features Piroska and Dora. The corner appears across public, member and editor pages until [midnight in Zurich on 1 February 2027](../src/lib/reviewAvailability.ts). The review URL remains available.
- **Members.** The overview shows impact estimates and campaigns. Sponsorship timelines include private questions and updates. Verified contact conversations and sponsorship messages have separate lists. The donations tab brings together giving in original currencies, recurring contributions, payment history and certificates. Recognition and notifications live in account settings.
- **Gifts and checkout.** The cat picker includes thumbnails. Formal, cute and playful certificates feature the cat’s name, logo and team thanks. Disabled payment controls explain availability on interaction.
- **Kai and finance.** Open tasks appear as direct chat links. Lists of cats without sponsors omit irrelevant counts and actions. More editing stays in the conversation. Finance transactions start collapsed. Editor tools remain in German.
- **Data and languages.** Rehearse the full migration chain, including [contact threads](../migrations/0059_contact_threads.sql), [read state](../migrations/0060_message_read_version.sql), [message edits](../migrations/0061_message_edits.sql), [publication translations](../migrations/0062_publication_translations.sql) and [gift designs](../migrations/0063_gift_design.sql). Existing gifts default to the cute design. The automatic [staging setup](../ops/stage.ts) attaches translations to matching revisions. Production uses the separate reviewed import below.

### Earlier coverage to repeat on the release candidate

- **Authentication and mail.** Recheck the 15-minute code lifetime, 60-second resend interval, replacement codes, contact ownership, reply delivery and logout with the final relay and approved recipients. Repeat the [certificate scenarios](../tests/browser/direct.spec.ts) with Pascale and restore an uploaded PDF from backup. An uploaded certificate and a generated statement need separate review.
- **Coat suggestions.** The [benchmark](../ops/benchmark-coat.ts) used 413 photos of 140 manually reviewed cats. The reviewed policy suggested a colour for 115, with 107 matches, eight errors and 25 abstentions. That is 93% accuracy among suggestions and 82% coverage on this set. Keep human review and photo consent. Repeat the benchmark before approving a changed model or policy.
- **Other journeys.** Earlier runs covered the 1.5-second sponsorship pause and step 3 handoff, registration, changing both inboxes, settings persistence, Kai drafts and sponsor search. Repeat with the approved content and final runtime. Real devices, real editor recovery and approved external integrations still need supervised acceptance.

### Launch content inventory

A read-only run of the [archive review generator](../ops/checks/publication.ts) produced 332 candidate profiles and stories. It defaults all 332 to hold and all 512 image references to pending rights review. Of these records, 188 lack an original date in the manifest. These defaults do not establish which entries Pascale has approved. Review association pages separately. The generator excludes staging edits, test content and donor records.

## Four earlier preparation packages

These additions extend the [four earlier checks](#independent-checks) and [six original packages](#independent-preparation). Keep production checkout paused and the live profile disabled until the [remaining gates](#work-that-needs-the-inputs-above) are met.

| Priority | Implementation and evidence | Where external input becomes necessary |
| --- | --- | --- |
| P0.3 · Payment integration | Applied migration 0064 on staging. Implemented the provider boundary in the payment service and the [journal](../src/lib/server/payments/journal.ts). Bound merchant events and retryable cancellation use authenticated adapter output. The 130 passing integration tests included recovery, duplicate evidence, mismatched amounts and failed cancellation. No live adapters registered. | Choose the actual merchant APIs and implement their authentication and collection flows once PayPal products and the TWINT acquiring partner are confirmed. Sandbox and controlled live evidence are still required. |
| P0.4 · Production configuration | Implemented [web and worker templates](../ops/production/runtime.yaml). Run `node --import tsx ops/checks/production-config.ts` for an isolated Compose render. The latest render covered both live and isolated configurations and rejected 28 invalid variants. No containers started and no mail was sent. Use `--check` only with private production environment variables. Configure monitoring to consume the `kh.alert-route` label separately. | Production domains, credentials, DNS, operator access, alert destinations and approved mail recipients are needed for installation and verification. |
| P1.4 · Original publications | Implemented [original publication import](../ops/checks/originals.ts). The [full rehearsal](../ops/checks/rehearse-originals.ts) imported 143 profiles, 189 stories and five pages twice with synthetic approvals. All 337 revisions were stable and matched translation candidates. Verified 512 images and both public sizes against staged bytes, the original page inventory and 188 intentionally unknown dates. The separate selective run skipped 330 held records and rejected a changed image. Routing passed on staging. Verify again on the final domain. | Pascale approves the refreshed source, rights, missing-date decisions, translations and association pages before a production import. |
| P1.5 · Donor reconciliation | Implemented a [private preview](../ops/checks/donors.ts) sharing the [direct donor](direct-donors.md) validation rules. Offline and read-only database tests cover account conflicts, repeated CHF transfers, dates, terms, refunds and PDF collisions. Review added detection of identical PDFs already stored for another member or year. The preview sends no invitations and uploads no files. | Agree the real export format and secure transfer method. Pascale resolves exceptions and approves outreach. Each donor separately opts into online collection. |

Local verification on 29 December 2026 passed with 115 unit tests, 130 integration tests, the production build, type checks, lint and the isolated upgrade, restore and re-upgrade drill. All 30 candidate browser cases passed across the configured Chromium and WebKit suites, including member, gift, direct donor and Kai journeys. The browser run preceded final server-side schema and permission checks. The donor CLI also passed offline, read-only comparison, duplicate and file permission checks. Temporary rehearsal databases and media were cleaned up. Hosted checks subsequently passed on the pushed revision.

### Operator steps for the four additions

1. **Payments** — run `pnpm integration` against the local services. Configure a separate, restricted role for binding orders only when the merchant adapters are installed. The staging application role cannot create bindings. Never supply an adapter or an order ID from a callback body. Use the [merchant boundary](../ops/checkout.md#merchant-boundary) for authenticated receipts.
2. **Runtime** — merge `database.yaml` and `runtime.yaml`, then add `rehearsal.yaml` for the private drill or `activate.yaml` for approved live operation. Supply a digest-pinned image with the matching embedded revision. Use the production migration procedure below to provision the restricted `kh_runtime` login. Only expose web through the trusted proxy. Use separate credentials per bucket. The render check invokes Compose config only and suppresses raw output. The mail approval in the dummy render uses invalid domains. Keep real approval unset until authorized. Use the [isolated configuration](#local-verification) for recovery checks. Switch to activate.yaml only after approval. Independently test alert delivery, volume access, object storage, worker heartbeat and live TLS.
3. **Originals** — run `node --import tsx ops/checks/rehearse-originals.ts` only with the isolated local stack. For private review use `node --import tsx ops/checks/originals.ts template` to obtain a separate decisions file. Supply the active approving editor UUID, mark approved page hashes, and set each approved undated story ID under `undated` to an agreed ISO date or `unknown`. Keep the original archive manifest unchanged except for review fields. Run `node --import tsx ops/checks/originals.ts preview REVIEWED DECISIONS` and inspect the private plan and exclusions. An altered archive row or image loses its eligibility. The shared Pirate URL maps to the profile. Recreate plans generated before the public URL cleanup because the redirect list and fingerprint have changed.
4. Only in an authorized private cutover, with the production media history mount and reviewed target, run `node --import tsx ops/checks/originals.ts apply REVIEWED DECISIONS FINGERPRINT` with the exact preview digest. This digest checks plan consistency. Retain the signed approval separately. Each revision commits independently. After a failure inspect partial progress and orphaned uploads against the vault before resuming the same plan. Existing conflicts stop the import. Reconcile redirects and translation matches before applying [translation approvals](#independent-checks). Profiles start with sponsorship disabled. Campaigns, fixtures, private data and unapproved content are excluded.
5. **Donors** — use `node --import tsx ops/checks/donors.ts offline FILE` with a private regular JSON file, mode 0600, up to 64 MiB. Use `compare FILE` with a read-only target `DATABASE_URL` for stored accounts, cats, periods, bank references and annual evidence. Output uses one-based donor rows and zero-based field indexes. Exit 2 means review exceptions, 1 means invalid input or infrastructure failure. Aggregate net CHF rappen appear only when no exceptions remain. Keep outputs private. Nothing is written to the target, sent, linked or charged.

The provisional donor format uses `schema` 1, `currency` CHF and a `donors` array. Each row has name, email, phone, address, language, terms, history, refunds and certificates. Use CHF decimal strings and Zurich calendar dates. Terms contain animal UUID, starts, ends (empty if open) and amount. History contains reference, date, purpose and amount. Refunds have their own reference, date, positive amount and `against` pointing to the original transfer. Certificates contain year and base64 PDF in `pdf`. See the [synthetic examples](../tests/unit/donors.test.ts). Review split terms and cross-year refunds manually. PDF checks cannot verify the intended recipient or the signed amount. Confirm both before using the [donor workflow](direct-donors.md).

### Production migration procedure

1. Rehearse locally with `docker build -f ops/Dockerfile -t kh-rehearsal:isolated-local .` and `sh ops/checks/isolated-runtime.sh kh-rehearsal:isolated-local clean PRIOR_LOCAL_IMAGE`. Repeat with `upgrade`. The drill uses synthetic image labels, a disposable database and an internal network. It boots the older application in staging mode on the new schema, then checks the candidate in production rehearsal mode. This proves local compatibility only.
2. On the authorized host, keep traffic and workers stopped, verify backups, and identify the internal database network with the `postgres` alias. From the clean candidate checkout provide `KH_MIGRATE_REVISION`, `KH_DB_PASSWORD` and `KH_RUNTIME_PASSWORD` privately. The runtime password must be a separate 64-character lowercase hex value matching the runtime URL. Run `node ops/production/migrate.mjs IMAGE_ID FULL_COMMIT INTERNAL_NETWORK`. Use the immutable local image ID and retain the output with the release evidence. Clear the job environment immediately.
3. Stop on any failure, including missing output. Inspect the migration history, temporary containers and role privileges before retrying. No automatic downgrade runs. Start a verified compatible image against the upgraded schema or restore the paired database and object snapshot in isolation. Never start a previous image with live email enabled during recovery.

## Independent checks

The four completed packages below extend the [original six](#independent-preparation). Keep private inputs, results and approval records outside Git. Run commands from a complete checkout using the pinned toolchain. A passing rehearsal does not authorize cutover.

For the earlier d037bc9 release on 29 December 2026 the local build, type checks and lint passed, along with 111 unit tests, 121 integration tests and 30 browser tests. The recovery drill and the read-only staging checks also passed. The deliberately incomplete release example exited with a hold as expected. Actual merchant, production host and approved publication evidence remain outstanding.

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
- Provide `KH_STAGE_PASSWORD` through the private environment and run `pnpm exec tsx ops/checks/staging-browser.ts`. This [read-only check](../ops/checks/staging-browser.ts) targets shared staging only. It checks access, public layouts, review links, navigation and disabled guest checkout at three sizes in both engines. All six combinations passed on 8dfc4af. Chromium and WebKit cancelled some preloads during rapid navigation. Only an observed abort followed by a successful nonempty CSS response for that same URL is classified separately. No writes or failed assets were recorded. Repeat on physical devices at handover.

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

# KatzenHerz local development

[Project guide](docs/README.md) · [Production readiness](docs/production-readiness.md) · [Kai workflows](docs/assistant-workflows.md) · [Verification](#verification) · [Staging](#private-staging-infrastructure)

Use Node 26.15.1, pnpm 10.34.10 and Docker Compose v2. Video processing and the browser suite also need FFmpeg with libx264, libvpx, libopus and libwebp on PATH. The Docker image includes FFmpeg. For a local binary in .local/bin run `export PATH="$PWD/.local/bin:$PATH"` in each terminal. Keep the environment disposable. The local credentials are public dummies. Do not expose the app, services or mail viewer on a network.

```sh
cp -n .env.example .env
pnpm install --frozen-lockfile
sh ops/local.sh
pnpm migrate
pnpm seed
pnpm dev
```

Open [the catalogue](http://localhost:5173/de/katzen). Save Luna in Athen, enter a synthetic address such as lea@example.test, then read the six-digit code at [Mailpit](http://127.0.0.1:58025). Open a separate browser profile, visit /de/anmelden and use a new code with the same address. Check /de/mein-bereich/favoriten in both sessions. Compare with another test address. Use Mein Bereich to sign out. Editor operations require a second factor.

## Supervised local editor setup

1. On localhost open /de/anmelden as editor@example.test. Enter the Mailpit code, expand Gerät einrichten and copy the displayed request ID. Use only a supervised synthetic account.
2. On the operator terminal run `pnpm editor enrol <request-id>`. This first-key grant is tied to the pending session and expires after five minutes. Choose Schlüssel registrieren, then Mit Sicherheitsschlüssel bestätigen.
3. Sign in by email on a second device or isolated browser with an independent authenticator. Enter its request ID in the first verified editor workspace within five minutes of verification. Allow registration, then register and verify on the new device. A synchronised copy of one key cannot count twice.
4. Use `pnpm editor list` to identify a lost key and `pnpm editor revoke <credential-id>` to disable it and revoke all editor sessions. Sign in with the backup and authorise a replacement. If neither key remains, the local operator must verify identity under supervision before revoking both and restarting enrolment. No email-only reset is provided.

For shared-device incidents, `pnpm editor revoke-sessions` ends every session for the local synthetic editor and retains their keys. `pnpm editor suspend` withdraws the staff grant and invalidates sessions. Restoring a grant requires a fresh login. Use `pnpm editor revoke <credential-id>` for a lost key. These operator commands are restricted to the disposable local database.

Keep the same origin. On localhost, passkeys apply to the local host and the browser checks the configured origin. Test physical devices only in an isolated HTTPS environment.

The seed inserts six synthetic records using stable IDs and leaves existing rows alone. Four are listed, one is a memorial and one is unpublished. The two Lunas have different locations. The Patras Luna has no known birth date. Nino is closed. Test profiles have no approved photography.

## Member settings

Open the settings shortcut on the dashboard or /de/mein-bereich/konto. Save a display name and website language. The locale changes immediately and becomes the default after ordinary sign-in. Explicit links retain their locale. Email language and notification choices remain separate under **Benachrichtigungen**. **Abmelden** ends this browser session.

## Instagram review with local examples

Run `pnpm migrate` and `pnpm seed` with the isolated Compose services. Sign in with a verified editor passkey and open /de/admin/instagram. The local adapter uses synthetic captions, approved photographs and a silent sample clip. No Meta credentials, network requests or real account connection are involved. The local seed records activation on 18 December 2026, skips an older item and imports three examples. Repeating the seed preserves decisions.

1. Compare the source and the suggested profile. Verify the animal ID and location, especially for the two Lunas. Use the source links to leave unresolved items open. **Vorschlag verwerfen** closes the remaining suggestion and leaves existing drafts intact.
2. Select a carousel image and a destination. To split coverage, check **Für weitere Katzen offen lassen** before opening the first draft. Return to Instagram and repeat for each additional animal. One source can create only one draft per animal and destination.
3. Review private updates in chat and public stories in the story editor. Reels use private video processing and need a running worker. Confirm rights and accessible descriptions, then review the audience and language choices before publication. No import sends a notice or publishes a story.
4. Use **Testdaten synchronisieren** for a local retry. If access is denied use **Erneut verbinden** for the test connection or **Manuell hochladen** for the normal upload flow. A deployment without the local seed offers manual upload. Live account authorisation, polling and media acquisition remain open.

## Manual profiles

For a checkout predating migration 0002, add the six S3 bucket variables from .env.example to your local .env, run `sh ops/local.sh`, run `pnpm migrate` and restart the app. Older development volumes can still contain the original broad test key. The app uses separate bucket keys.

From Redaktion open Katzen verwalten → Neue Katze anlegen. Enter a name or select Mitfutter-Katze, set a location, story, photo, rights, alt text and availability. Add up to two more photos under **Weitere Fotos**. Each needs its own German alternative text, which remains marked as German when switching languages. Confirm rights for the entire set. Each JPEG, PNG or WebP can be up to 8 MiB and 30 megapixels. The combined request limit is 17 MiB, so save large images in successive draft edits. Use synthetic data or cleared media. Enter translated stories and alt text under Übersetzungen or leave a language empty to review a labelled German fallback. A positive feature rank selects the profile for the gallery once published and open for sponsorship. The lowest three ranks appear first, with stable IDs breaking ties. The homepage uses up to two prints. Saving creates a private draft. Open it again from Katzen verwalten to continue. Confirm all review items, inspect the language previews, then use Jetzt veröffentlichen. Editing creates a fresh draft and requires renewed review. To withdraw a profile clear both visibility and sponsorship, review and confirm.

## Installation

Use the menu at /de/installieren, /de-CH/installieren, /en/installieren or /el/installieren. The instructions cover [Safari on iPhone](https://support.apple.com/guide/iphone/iphea86e5236/ios) and [Chrome on Android](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en). Installation is optional. For physical phones use an approved, isolated HTTPS environment. Keep the local stack on loopback. On a shared phone check the account inside the app and sign out there when finished.

One manifest covers all languages. `pnpm icons` regenerates the PNG files in static/icons from the complete approved static/logo.png. The website keeps the complete logo. Favicons and app icons use only the heart and cats, with the maskable artwork inside the central safe area. Run `pnpm build && pnpm e2e install` for the manifest, artwork, guidance and simulated standalone checks.

Open the installed icon to test /launch. A visitor, supporter or expired session goes to the last public language. An email-only editor must complete passkey verification. A verified editor opens the task chat or resumes a previously selected association page chat. Use **Zur Website** and the **Redaktion** menu link to switch. Submit a draft before switching. The navigation hint preserves the selected section and writing language for that session. Explicit links and payment returns keep their own routes.

After an online production build registers its service worker, disconnect and open the installed icon. Without an enrolled editor the offline screen offers a retry in the browser language. Reconnect to recheck the session. Only /launch and the localised /admin/offline navigation have a fallback. The worker does not cache private pages, media requests, signed links, payments or sessions.

## Offline editor capture

1. Run the setup above through migration 0029. For existing local services run `pnpm exec tsx ops/local/upload-cors.ts` to update the staged bucket. With the example origin, stop the dev server and run `pnpm build && HOST=127.0.0.1 PORT=5173 pnpm start`. Run `pnpm worker` in another terminal.
2. On a trusted device, verify the editor passkey and open /de/admin/offline online. Wait for **Bereit**. Disconnect and open the installed icon. Enter a note and optionally one JPEG, PNG or WebP and one MP4, MOV or WebM, up to 8 MiB each. Limit clips to 60 seconds. Save and wait for confirmation. Reopening offline shows a pending count and a blank form. Keep the originals until upload and processing succeed.
3. Reconnect and return to /de/admin/offline in the same browser profile with the same verified editor. Choose the animal and start the transfer. After an interruption choose **Fortsetzen**. The app checks which parts arrived. For video, choose **Status prüfen** after the worker runs. If there is no continuous worker, use `pnpm worker --drain`.
4. Open the private supporter update draft. Check rights, accessible descriptions, translations, audience and preview before explicit publication. Uploading creates a new draft and never publishes or overwrites a server revision.

Only explicitly saved work survives a restart. Local browser storage can be evicted or cleared. It is not encrypted against someone with access to the browser profile. A disconnected device cannot receive a remote revocation until it reconnects. Signing out with pending work prompts for discard. Cancel to retain it and sync before signing out.

For a separate deployment, configure `S3_UPLOAD_ENDPOINT` as a browser-reachable HTTPS S3 API origin alongside the internal `S3_ENDPOINT`. Preserve the signed host, path, query, method and body length through the proxy. Allow PUT from the exact application origin on the staged bucket, allow the content-type header and expose ETag. Keep admin ports and bucket credentials private. The Compose CORS helper is local only.

## Public association pages

Start at /de/verein or open /en/arbeit/peristeri directly. The menu switches between de, de-CH, en and el while keeping the route, query and fragment. The root remembers a previous language choice. Find both locations under /arbeit, giving options under /helfen and approved news and memorials under /aktuelles. The illustrations are original placeholders for cleared photographs. Location pages link available, listed profiles with an exact matching location name and show open association campaigns.

Use only synthetic input at /de/kontakt. Review the message, then confirm within ten minutes. The test form sends plain text to contact@example.test in local Mailpit. Never enter payment details. Run `pnpm build && pnpm e2e association` to exercise all four languages and the local contact flow.

With a verified editor passkey, open /de/admin/seiten/verein and choose **Chat** then **Hier weiterarbeiten**. Choose one of the five sections and a language. The guided chat takes the exact wording for the headline, introduction and any article text. Manual edits stay local. An optional **KI-Hilfe** control requests an introduction in the selected language. **Als Entwurf senden** saves a private version. Changing the German source clears dependent translations from the new draft. Supply translations or check the labelled German fallback during review. Use **Zur Vorschau**, check the target and confirm **Jetzt veröffentlichen**. The public page and relevant home excerpts change together. Archive entries, team location pages, giving terms, form fields and navigation remain separate. Use **Entwurf verwerfen** to drop the draft. The last 20 conversation and release entries are available on the section screen.

## Editorial history

Open /de/admin/verlauf after editor passkey verification. Review a release under **Ansehen** or open the profile’s **Versionsverlauf**. For an older Milo revision in the browser fixture, choose **Als Entwurf öffnen**. Check the original photograph, rights and translations again, save the draft, complete the review and preview and explicitly publish. Until then the public profile stays unchanged. Restoration cannot overwrite another draft, cross animals or reactivate an animal under a private life-status stop. The new publication records both its immediate predecessor and its restoration source.

Story and campaign editors also link to **Versionsverlauf**. A detail view identifies changed fields when the preceding publication is available. Restoring a story or open campaign creates a draft for fresh review and publication. Campaigns keep their current target, deadline and payment records. Closed and expired campaigns remain read-only in history.

For a published supporter update or private staff reply, open **Ansehen** in the editorial history. The overview counts notices by their current state. The detail lists each short notice reference and recorded handoffs. “An Mailserver übergeben” means Mailpit accepted the message. It does not confirm inbox receipt. Suppressed, failed and uncertain states are separate. No history action recalls or resends email. Earlier records without a reliable transition time show **Zeitpunkt unbekannt**. Private conversations stay in the verified inbox and payment messages stay in payment cases.

## Campaign management

After migration 0020, sign in with a supervised editor passkey and open /de/admin/aktionen. Choose **Neue Aktion**. Enter a German title, purpose, positive CHF target, final calendar day in Zurich and internal source. An optional photograph needs rights and alt text. Supply translations or confirm a labelled German fallback per language. Review the intended audience, terms and changes, then preview and explicitly publish. Saving a later draft keeps the previous release public. The generated public link stays stable.

The last day runs until the next Zurich midnight. Reaching the target does not close checkout. To end early, open the editor record, expand **Aktion abschliessen**, check the name and confirm. Closure is final. Published results and reports remain visible. Add a report through **Website & Sprachen** by selecting the campaign on a new story.

Use the local provider commands below with synthetic orders. An outdated donation form cannot start a new order. If a previously created order settles after closure or after another version is published, inspect the case under /de/admin/beitraege. Only accepted ledger entries change results. The campaign form has no controls to change bookings or issue refunds.

## Simulated payments

Only use synthetic records. Choose a listed cat with open sponsorship, sign in and confirm the monthly agreement at /de/patenschaft/<animal-id>. Alternatively open /de/spenden for a guest payment to the association or winter campaign. Copy the reference on the pending status page. Refresh that page after running the operator command. Find contracts at /de/mein-bereich/zahlungen. A verified editor can review provider evidence and process pending timeout events at /de/admin/beitraege without initiating any debits.

For a settled campaign donation, `pnpm provider <order-id> refund <unique-reference> 250` simulates a 2.50 refund in the payment currency using integer minor units. Replaying the same reference must leave the total unchanged. Partial reversals go to editor review. Amounts above the remaining balance are recorded for review and excluded from totals. Closing a campaign blocks new donations and sends later payments to review. It does not prevent confirmed refunds.

The local operator command `pnpm provider <order-id> paid` records a simulated provider event and reconciles it. Replace paid with failed, timeout, mismatch, dispute, refund, cancelled or revoked to exercise those outcomes. Timeout leaves the event pending for a separate reconciliation. After an initial payment the next paid or failed event represents the next billing period. Use it only when due. These commands require the isolated Compose configuration. No real payment credentials, external webhooks or collection scheduler are enabled.

## Protected updates

After a simulated monthly payment, use a separate verified editor session at /de/admin/entwuerfe. Select the cat, choose all sponsors or an individual, write the update and optionally attach a cleared synthetic JPEG, PNG or WebP with alt text. Review the audience, photo rights and languages. Preview and publish. Changes to the recipient snapshot require another review.

Open /de/mein-bereich as the sponsor and select a cat. The selection applies to the update feed, paging, private questions and timeline link. The impact summary covers the whole account. A shared update is readable during active coverage or grace, then only if its original publication fell in a paid period. A personal note stays with its named recipient. Photos use authenticated requests, including thumbnails and byte ranges.

Run `pnpm build` then `pnpm worker --drain` to process due notices once, or keep `pnpm worker` running. Check local Mailpit. Optional messages contain no story, attachment or recipient list. Payment confirmations and failure notices are independent of update preferences. Accepted means handed to Mailpit. Review uncertain submissions manually before considering any resend. No external delivery is configured.

The dashboard and individual cat timelines show five permitted posts at a time, newest first. Follow Older updates and Newer updates to page through them. A link contains a publication ID as the page boundary. If the boundary is no longer readable, reopen the timeline from the account. Switching cats starts on the newest page.

### Combined sponsorship access

Open /de/mein-bereich/patenschaften. Each cat has one timeline, even with multiple agreements or a gift. The card reflects combined access while each agreement shows its own dates and status. A current paid term or eligible grace period unlocks shared history for that cat. After expiry only shared updates originally published within a paid term remain. Gift dates follow Zurich calendar days. Personal notes and existing conversations stay with the named participant.

### Supporter impact

Open /de/mein-bereich/zahlungen#verlauf after signing in. The default period starts on the first day of this month in Zurich. Choose inclusive start and end dates or the full history. The signed amounts use the provider settlement date, including refunds in a later period. Select an entry to open its order. New donations at /de/spenden or an open campaign belong to the signed-in payer. Guest payments remain separate even after sign-in. Gift contributions belong to the buyer.

### Public impact stories

Use a verified editor session at /de/admin/inhalte. Create a story with a German title, body, place, public byline and source. Only enter material cleared for public use. A photo is optional and requires alt text for every supplied language. Review all four language decisions and the public audience, inspect the preview and explicitly publish. The newest published story appears on the impact screen independently of payment amounts. Find the archive at /de/aktuelles. Saving a later edit keeps the prior published version visible until the new review and publication finish.

### Campaign results

Open /de/helfen#aktionen for the public list and /de/aktionen/winter for the seeded example. To attach a report, select the released campaign in the story editor before saving and reviewing. The campaign shows the latest approved version of each attached report. The campaign total covers all participants over its full lifetime, independently of personal date filters. Accepted payments count in CHF using the [settlement rate policy](ops/checkout.md#currency-and-reporting). Refunds reduce the total even after closure. Closed campaigns keep their result pages and reject new orders.

### Protected video

Open **Chat** and choose **Update schreiben**. Search by name and check the location and identifier. Select an animal with active supporters, then choose a shared update or one recipient. Use **Kamera** or **Fotos** for one JPEG, PNG or WebP, and **Videos** for an optional MP4, MOV or WebM up to 60 seconds. Each file is limited to 8 MiB. Allow a 17 MiB total request at the proxy. A replacement changes only that attachment. When combining media, give the photo and video separate descriptions in each translated version. Describe the poster, confirm usage rights and enter German captions as a transcript with one cue per line. Start with `00:00` and use ascending whole seconds within the clip.

```text
00:00 Elio sitzt am Fenster.
00:03 Ein Vogel zwitschert. Elio spitzt die Ohren.
```

Save the draft with the worker running, then refresh its processing status. Replace rejected media in the draft. Check playback and captions before approving the four language decisions. The German transcript is labelled separately in each language. Open the poster on the sponsor timeline to play, seek or read the transcript. Only the authenticated application serves the derivatives. The original has no viewer route.

## Verification

Run the following with the local services up and the standalone worker stopped so it cannot consume test probes.

```sh
node docs/design/build-design.mjs --check
pnpm migrate && pnpm seed
pnpm check && pnpm lint && pnpm test
pnpm build && pnpm worker --once
pnpm integration
sh ops/restore.sh
pnpm exec playwright install chromium webkit
pnpm e2e
docker build -f ops/Dockerfile -t katzenherz-local:dev .
```

CI runs on pull requests, pushes to main and manual dispatch. A newer revision cancels the previous run on that PR. The build job publishes a one-day test bundle before local credentials are created. Separate runners use the same bundle for data checks, editor, workspace (including Kai and direct donors), Chromium site tests and WebKit site tests. Each runner owns its database, object store and mail sink. All groups must pass the `verify` check.

Run `pnpm e2e --suite workspace`, `editor`, `chromium` or `webkit` to repeat one browser group after local setup and build. Run groups one at a time locally because they share the server port. Plain `pnpm e2e` continues to run the full suite.

Each integration or e2e run creates a fresh local test database, migrates and seeds it, runs Playwright and drops only that generated database. Playwright starts the built server on localhost port 54173. Tests write local accounts, mail, jobs and synthetic objects. The restore check creates a fresh database in the local container, compares profile counts and removes only its own successful restore. It does not back up Garage. Stop local services with `docker compose stop`. Volumes persist.

Run `pnpm generate` after schema changes, inspect the SQL in migrations and apply with `pnpm migrate`. Run `pnpm format` to format application files. For the built app stop Vite and run `HOST=127.0.0.1 PORT=5173 pnpm start`. In another terminal run `pnpm worker` for the polling process. The image commands are `node build/index.js` and `node build/worker.mjs`. No production configuration is supplied.

See [production readiness](docs/production-readiness.md) for boundaries, evidence and next work.

### Advance renewal email

Run `pnpm migrate` and `pnpm build` before restarting the worker. The local worker scans on startup and every 30 seconds. Set `KH_RENEWAL_LEAD_HOURS` to an integer from 1 through 672. The default 72 hours is for simulation only. Confirm the contractual timing for each provider before enabling real delivery. A restart catches up within the remaining window up to but excluding the due instant. Changing the lead time affects new scheduling.

Each verified payer gets one essential reminder per monthly agreement and due instant, regardless of optional update settings. The email includes the amount in the original currency, method, short reference, Zurich time and a link to authenticated billing. Gifts and donations do not renew. A stop suppresses queued mail. Once SMTP handoff begins it cannot be recalled. Review uncertain delivery manually. This worker never initiates a debit.

Run `pnpm e2e giving` to exercise the reminder with isolated checkouts and Mailpit. The test uses a due time twelve hours away, scans with six hours then twice with 24 hours, checks the single email and opens its billing link in authenticated and signed-out contexts.

The same browser journey pauses the scheduler before SMTP delivery to cancel one renewal and revoke another. It checks that an independent agreement still receives its email. Verified editors can inspect **Vorabhinweise** on /de/admin/beitraege/[caseId] for the charge date, queue time and delivery state. “An Mailserver übergeben” confirms SMTP acceptance only. A case refresh cannot resend a reminder.

### Failed renewal

In /de/mein-bereich/zahlungen, open **Patenschaft kündigen** or **Einzug widerrufen** on one monthly agreement. Check the paid end date and confirm. Renewal eligibility and unpaid grace stop immediately for this agreement. A concurrent paid gift or another active agreement still gives access. With the worker paused the request remains pending. Run `pnpm worker --drain` and reload to see the simulated confirmation. An independent provider event can also stop the agreement.

To rehearse an outage with no other worker running, request a stop on a TWINT agreement and run `KH_LOCAL_OUTAGE=TWINT pnpm worker --drain`. As a verified editor, open the pending reference under /de/admin/beitraege, choose **Erneut anfordern** and drain without the outage flag. Check the confirmation in billing. The retry reuses the original operation and never charges the payer.

On a due local monthly agreement run `pnpm provider <order-id> failed`. In billing, open the status check for that agreement. A repeated check reads the same provider journal and never starts another debit. Use `pnpm provider <order-id> timeout` to simulate a settled renewal with a missing callback, then refresh status. The browser suite uses a disposable overdue fixture. Payment method changes and live authorisation remain outside the simulator.

### Local settlement reports

After migration and build, keep `pnpm worker` running. It queues a journal sync every five minutes and a report each Zurich day. A stopped worker catches up on the next boot. `pnpm worker --drain` handles currently due work. At /de/admin/beitraege a verified editor can run a fresh comparison, inspect discrepancies and search references. The current day is provisional. The local report uses simulated provider evidence, includes refunds and preserves the immutable ledger. Production requires independent settlement files.

### Prepaid gifts

1. Open /de/schenken and use a synthetic supporter account. Select a cat, a start date and a term of 3, 6 or 12 months. The prepaid totals are 45, 90 and 180 in CHF or EUR. Preview the personalised card and choose personal sharing or delivery by email on the start date.
2. Submit the one-time payment. Run `pnpm provider <order-id> paid` and refresh the pending page. Visit /de/mein-bereich/patenschaften#geschenke to download the PNG or use the browser print dialog for PDF. There is no renewal.
3. For personal sharing, privately copy the complete link, including the fragment. Anyone holding it can claim once. Replacing an unclaimed invitation invalidates the previous link. For scheduled delivery use a synthetic Mailpit address. Keep the worker running with the same local origin and secret. Inspect delivery status in the buyer account or open gifts in /de/admin/beitraege as a verified editor.
4. Open the link in a separate browser profile with JavaScript enabled. The browser exchanges the fragment for a 15-minute HTTP-only cookie. Sign in, using the invited email for scheduled gifts, and explicitly accept. Reopen the link if the cookie expires. The recipient sees the original dates under /de/mein-bereich/patenschaften. Eligibility begins at Zurich midnight on the start day and ends after the final displayed day. After expiry only shared posts published during coverage remain accessible.

Keep links and card contents out of logs, issue reports and public screenshots. Only the local simulator and Mailpit are supported. Secret rotation requires replacing outstanding invitations.

### Private life status and personal contact

Use only disposable fixtures. Sign in as a verified editor and open /de/admin/katzen. Select **Lebensstatus prüfen** for the intended cat. Check the name, location and identifier against your source. The second step requires the date, last eight characters of the identifier and explicit confirmation. The private stop cannot be undone through this interface. The old listing disappears and no memorial is released.

With any other worker stopped, run `KH_LOCAL_OUTAGE=TWINT pnpm worker --drain` to simulate one unavailable provider. The editor dashboard flags failed cancellations. Open the private case, check the contract and request another attempt. Run `pnpm worker --drain` without the outage flag and reload. The local adapter records a simulated confirmation for each contract. Confirmations are never inferred from a retry click. Review pending provider evidence under contributions.

Record the agreed handling of each prepaid balance and the outcome of personal contact separately. For a personally shared gift, coordinate recipient outreach through the buyer. Keep notes minimal. These records are staff-only. No action sends a death announcement, transfers funds, issues a refund or enrols anyone in a replacement sponsorship.

### Separate memorial publication

Open the case from /de/admin after all cancellations, payment checks, gift decisions and contacts are complete. Choose **Gedenkseite vorbereiten**. Write new public text. Optionally select the existing profile photograph, confirm reuse rights and provide alt text. Review each language or approve the labelled German fallback. Check the preview and explicitly publish. A new payment case invalidates the previous review even after the additional task is closed.

The archive at /de/aktuelles lists released memorials only. /de/erinnerung/<animal-id> shows the approved tribute. No private story or contact record is copied there. The public image has a dedicated route. The previous listing, invitations and checkout remain closed. Publication is final in this local implementation. There is no correction or withdrawal interface for a published memorial yet.

### Private questions

As a sponsor or eligible gift recipient open the cat’s timeline in /de/mein-bereich. Choose **Neue Nachricht senden**. Find conversations under /de/mein-bereich/fragen. Current coverage or grace permits starting a thread. Existing threads stay with the asker even after coverage expires. Another sponsor or a gift buyer cannot read or post in that conversation.

In a separate verified editor session, open /de/admin/posteingang. Review the intended account and answer before sending. A newer message invalidates the review. The pending answer remains editable and is invisible to the asker. Close the conversation separately to make it read-only and discard any unsent answer. The inbox is separate from editorial content and AI tools.

At /de/mein-bereich/konto?notifications=1 choose the email language and manage shared updates, personal notes and replies separately. Reply email starts enabled. Switching it off also suppresses queued replies. Messages remain in the account and payment notices stay active.

Run `pnpm worker --drain` with ORIGIN set to the local app origin. Open the generic notice in Mailpit while signed out. Sign in as the asker to return to the exact reply. The editor can check the email status in the thread. Accepted means the local mail server took the message. A permanent SMTP rejection is marked failed. Check uncertain handoffs manually before considering any resend.

## Shared phones

Open the menu and choose **Abmelden**. On the account screen choose **Abmelden** for this session or **Auf allen Geräten abmelden** for all sessions. The second choice is available to supporters and passkey-verified staff. A warning lets editors cancel before discarding unsaved changes. Confirming deletion clears the current editor’s local drafts on this browser. Save other open forms before signing out. If device storage is unavailable, the browser warns that drafts may remain. Wait for the public home page before handing over a device.

To verify locally, run `pnpm migrate`, `pnpm build` and `pnpm e2e` with the development services running. Open an editor form in two tabs, sign out, then use Back and /launch. Try the old link and submit the old form as a supporter. Repeat using the local suspension command in a disposable database. Private views lock on return until the session check succeeds. A failed check offers a retry. The server checks privileged requests independently. Remote changes are also checked every 15 seconds while the document is visible. Background timer throttling and connectivity can delay detection.

## Editor task chat

Run `pnpm migrate` before using /de/admin. The six pages provide read-only views. Choose **Kai (介)** and then **Update für Paten** to start without a draft. See the [existing and proposed assistant workflows](docs/assistant-workflows.md). **Aufgaben** lists outstanding work. Use **Start** and **Alle Aufgabenbereiche** for the complete chooser, including device approval and offline capture. On a detail page choose **Hier weiterarbeiten** in the assistant. **Entwurf** returns to the selected card. See the [workspace matrix](docs/assistant-workflows.md#task-and-action-matrix) for action and approval boundaries. Check the location, audience and short task ID when two drafts have the same name.

The composer saves a private note to the selected draft. Enter inserts a line break. Use the arrow or Ctrl or Cmd with Enter to save. Unsent text stays in memory while switching between the displayed tasks. Save before leaving the page. Supporters cannot see these notes. Use the image button to edit the message, attach media or request optional writing help with separately entered public facts. Saving an edit clears approval. After replacing media, use **Bearbeiten** to check rights and descriptions. Only the separate review and preview flow can publish.

## Optional writing assistance

Migration 0032 adds editor-specific conversation history. The assistant automatically saves guided task progress, including unsent replies, to `editor_chats`. Wait for **Gespeichert** before leaving. A reload uses a tab-local opaque identifier to reopen a saved conversation after editor verification. Choose **Chats** to switch conversations or delete a history entry. Deleting a conversation does not remove a separately saved editorial draft. Concurrent changes require reloading the current version. Completed tasks remain readable. Approval controls are never restored from chat history.

Unsaved attachments stay encrypted in IndexedDB on the original browser. The per-file key is retrieved with the editor’s protected conversation. On another browser or after storage eviction, reselect the attachment. Existing offline capture and resumable uploads use their own device enrolment and sync process. Chat history requires a connection. Conversation text is stored in the application database, independently of model retention and usage logs.

After `pnpm migrate`, set OPENAI_API_KEY for the web process and restart it. Leave it empty to disable generation. OPENAI_MODEL defaults to gpt-4.1-mini and must support strict function calls through the Responses API. Keep COOLIFY_MCP_API_KEY on the operator machine only.

**Optional coat suggestions.** Apply migration 0057 before deploying the web server. The [editor workflow](docs/assistant-workflows.md#checking-a-cats-coat) requires a verified editor, a saved draft, media rights and an explicit photo consent action. Set `KH_KAI_COAT=off` on the web process to disable the feature independently. The `suggest_cat_coat` tool uses the benchmarked GPT-4.1 mini snapshot independently of `OPENAI_MODEL`. It submits up to five staged 480-pixel WebP variants with storage disabled, a 25-second timeout and no retries. Provider retention policies still apply. The limit is 12 new requests per editor per ten minutes. The usage record stores the raw category and a fingerprint of the animal, photo checksums and model policy. Text changes and photo reordering reuse results. The server never sends the profile, storage URLs or original files for this task.

The benchmark used 413 photos of 140 cats. The local detector matched 21 of 31 estimates using the resized covers. The model matched 115 of 134 suggestions. After routing all mixed predictions to manual review, 107 of 115 suggestions matched and 25 cats received no suggestion. This gives 93.0% accuracy at 82.1% coverage on the calibration set. Four of the 13 cats labelled calico or tortoiseshell still received a different colour. Check these manually. Assess new uploads independently before relying on these figures for other populations.

Run `pnpm test` to score the recorded predictions offline. For a paid rerun with the original public photo archive available, use `node --env-file=.env --import tsx ops/benchmark-coat.ts --send-public-photos`. Add `--probe` for one set. The script reuses completed sets from `.local/coat-benchmark/`. Without the send flag it only reads cached responses. Review the per-category results and coverage alongside the 90% accuracy threshold. A model or prompt change disables the feature until the new benchmark passes and the reviewed policy fingerprint and test fixture are updated.

Use synthetic notes until data handling and costs have been approved. **Notizen an OpenAI senden** submits the section, language and dedicated notes. Avoid personal or confidential details. Pattern filtering can miss names and other identifiers. The server requests one response with storage disabled, a 15 second timeout, 500 output tokens at most and eight requests per editor per ten minutes. Provider retention policies still apply. The in-process MCP tools return proposed wording or a title and body for a profile, story or campaign. The assistant sends public writing requests to `/api/admin/dialog` by default with Enter or the arrow. Shift+Enter inserts a line break. The active task follows the public conversation, including the opening prompt, assistant questions, proposals, decisions and corrections. Profile story requests include the current profile context by default. Each request includes the applicable conversation, up to 120 messages and 32,000 characters, with an explicit error at the limit. A reload or task change retains the conversation in **Chats**. Direct name and location answers are bound locally and included when requesting public copy. Later model edits cannot overwrite those identity fields. This endpoint allows 25 seconds and up to 1400 output tokens, shares the writing limit and requires the verified editor session before and after generation. It returns field proposals only. Private conversations, individual supporter messages, memorial decisions and financial work stay on the manual path. Shared updates and public memorial copy can receive translation suggestions. Review the result before explicitly replacing the form field. Saving, approving and publishing remain separate actions. The database records actor, section or update category, version, language, model, status and available token counts without the notes or suggestion. The browser suite substitutes a local provider inside the disposable test server.

## Private staging infrastructure

Use [the staging Compose file](ops/staging.compose.yaml) in the Katzenherz staging environment only. The development stack uses public dummy credentials. Keep it separate. The staging file defines PostgreSQL 17, Garage and an internal Mailpit sink on a private network with no published ports. Use Compose with inline config support. Supply independent 64-character hexadecimal SERVICE_HEX_64_KHDB and SERVICE_HEX_64_KHRPC secrets through the operator secret store. Keep them stable across restarts. Confirm [Coolify variable resolution](https://coolify.io/docs/applications/builds/docker-compose) and [Garage RPC configuration](https://garagehq.deuxfleurs.fr/documentation/reference-manual/configuration/) on the target.

The current kh-staging-dependencies service is provisioned. Reuse its volumes, layout and keys. The six S3 variables are stored under the staging environment. Bind S3_STAGED_KEY, S3_STAGED_SECRET, S3_PRIVATE_KEY, S3_PRIVATE_SECRET, S3_PUBLIC_KEY and S3_PUBLIC_SECRET to their matching [Coolify environment references](https://coolify.io/docs/applications/configuration/environment-variables) only for processes that need them. Keep database and Garage RPC secrets scoped to the service. Provision a separate database login for the application. For web and worker set KH_STAGE=staging, a canonical HTTPS ORIGIN, SMTP_HOST=mailpit and SMTP_PORT=1025. OTP, contact forms, invitations and notices go to the private sink. Arbitrary SMTP relays are rejected.

The release image runs `node build/index.js` and `node build/worker.mjs` as separate processes. For the one-shot staging job use `node build/stage.mjs --fixtures` on first setup and omit the flag on later migrations. Only that job receives the kh owner URL for postgres:5432/kh and the 64-character hexadecimal KH_RUNTIME_PASSWORD. Use kh_runtime for web and worker. The staging web process requires HTTP Basic user staging and KH_STAGE_PASSWORD. The /healthz route checks database readiness. The worker refreshes /tmp/kh-heartbeat after scheduler checks.

### Updating the existing stage

Open [staging](https://katzenherz-staging.moonwitch.art/de) with user `staging` and the value of `KH_STAGE_PASSWORD` in the Katzenherz staging environment's shared variables. This unlocks the site only. For synthetic login tests use a `.test` address and retrieve its code inside the private Mailpit service. Keep the inbox private. Backup and restore verification was deferred by the operator. Keep the data disposable.

### Optional staging signup and login mail

Use a dedicated [STRATO mailbox](https://www.strato.de/faq/mail/externes-e-mail-programm-mit-strato-e-mail-adresse-nutzen/) with its own password. Store the full mailbox address as `KH_OTP_SMTP_USER` and the mailbox password as `KH_OTP_SMTP_PASSWORD` in Coolify staging. Bind only the web service to those two values. Append `--login-relay` to the staging runtime renderer in run mode for every deployment with real login mail. The default renderer omits both settings. No SMTP credential belongs in the image, repository, worker or browser.

With those bindings, the web app at the exact gated staging origin sends the five-minute signup or login code over TLS to smtp.strato.de on port 465. The authenticated mailbox is the sender. The recipient is the single address submitted on the login form. Use only addresses you control. A failed external send never falls back to Mailpit. Synthetic addresses ending in `.test`, local tests, contact, gifts and notifications continue to use Mailpit. To disable external delivery restore the default runtime without the two bindings and restart. Keep the existing Mailpit settings in either mode.

### Staging release

The staging migration job also attaches the reviewed language bundles in `src/lib/server/imports/stagingTranslations.json` to matching published revisions. Run the same job again after restoring the public archive so the new revision IDs pick up their translations. A changed source stays in German with a language notice until a new translation is supplied. Existing editorial translations take precedence. These staging copies do not constitute production approval. Review imported translations with the team before publication on the live site.

1. For the public repository, use a clean checkout at the intended full commit. Record the tree digest from `node ops/checks/images.mjs digest <full-commit>`. Render `node ops/release-image.mjs <full-commit> --public` on the domainless kh-staging-image builder. It checks the fetched commit and complete Git tree before extracting the allowlisted archive. No GitHub token or bundle link is needed. Leave BuildKit caching enabled for normal deployments. The source stage reuses public Git objects between builds and fetches missing application files and selected photos after checking the complete tree. The dependency layer uses only the package manifest and frozen lockfile. A forced clean build bypasses the dependency layer cache.
2. Only for a private repository, dispatch `gh workflow run staging-inputs.yml --ref main`. Verify run, SHA and artifact name, then render `node ops/release-image.mjs <full-commit> <sha256:digest>` with the Actions artifact digest. Request the artifact ZIP from the authenticated GitHub Actions API without following the redirect. Base64 encode the temporary HTTPS Location in memory and immediately build with that literal value as build-only KH_BUNDLE_LINK. Never send GitHub credentials to Coolify or print the link. Verify the build succeeds and clear the variable including any preview copy. Get a fresh redirect for each build.
3. Render Compose with `node ops/staging-runtime.mjs <mode> <builder-uuid> <dependency-service-uuid> <full-commit>`. Use the same server and private dependency network. Record the successful build’s immutable image ID and archive digest. On the builder host use `node ops/checks/images.mjs pin <full-commit> <digest> <builder-uuid>` after verifying the builder latest tag. Use `check` with the same arguments and append the migration container name before removing it, then the running web and worker names after cutover. Never move a release tag. Compare the resolved local image ID before migration and for both running containers. Retain the previous tag and image ID for compatible rollback. Serialize deployments so that the image cannot change between migration and restart.
4. Use mode `migrate` for a one-shot job in a separate temporary service. Only `bootstrap` seeds fixtures on an empty stage. Supply MIGRATION_URL for the owner and KH_RUNTIME_PASSWORD matching the password in the shared DATABASE_URL. Keep the existing runtime serving traffic. Leave the exited migration container in place until the next render. On the builder host, set `KH_MIGRATION_CONTAINER` to its name or ID. Use the candidate checkout and render `run` within one hour. The renderer verifies the pinned image, dependency network, successful exit, journal count and final revision marker from Docker. If it fails, leave traffic alone and repeat the migration. Never reuse old Compose output or update the runtime revision by hand. Remove the job and its credentials after the successful render and before restarting the app.
5. Apply mode `run` to kh-staging-runtime. Preserve `--login-relay` for staging login codes and add `--assistant` for the web-only `OPENAI_API_KEY` reference. Reference each variable from staging using `{{environment.KEY}}` with the matching key. Keep shared server networking off. Route only web port 3000 through the HTTPS proxy. Recreate both processes from the new local image. Stop the idle builder after web and worker report healthy.
6. Verify HTTP redirection, trusted HTTPS, /healthz returning 200 and /de returning 401 without the gate password. Check the worker heartbeat and completed jobs. Sign in, save and reload a favourite, check editor denial, sign out and confirm a protected route redirects to login.

### Temporary staging services

Record the service UUID for each disposable verification run. In the cleanup step, confirm the UUID and project match the service created by this run. For an isolated test stack with its own network, use Coolify `manage_service` with `action: delete`, `delete_connected_networks: true`, `delete_configurations: true`, `delete_volumes: false` and `docker_cleanup: false`. Never apply this to the shared runtime or dependencies. The proxy can keep an orphaned bridge attached after the service record disappears.

If a fresh service reports `no_container`, check the startup log before investigating application code. On the host, `docker network inspect -f '{{.Name}} {{range .Containers}}{{.Name}} {{end}}' SERVICE_UUID` shows attached containers. Only retire a network when its UUID matches a known deleted test service and no workloads remain. Avoid global pruning. See [Docker address pools](https://docs.docker.com/engine/network/#subnet-allocation) and [Coolify service network cleanup](https://github.com/coollabsio/coolify/blob/main/app/Models/Service.php).

### Provisioning an empty environment

1. For the first resource, open Katzenherz → staging → New Resource → Docker Compose Empty in the Coolify dashboard. Select the intended server, paste the staging Compose file and save without starting it. Name the service kh-staging-dependencies. This lets a project-scoped operator continue without team-wide write access. Review the resolved service in Coolify before starting it. Confirm the Garage configuration mount, dedicated volumes, private network, stable secrets, disabled external network connection and absence of public domains or ports. Do not copy the repository .env file.
2. On the first empty Garage instance check `/garage status` in the container. For a single unassigned node, allocate an agreed capacity with `/garage layout assign -z staging -c <capacity> <node-id>`. Inspect `/garage layout show` and apply the initial layout with `/garage layout apply --version 1`. Reuse an existing layout on restart.
3. For each of kh-staged, kh-private and kh-public run `/garage bucket create <bucket>`, `/garage key create <bucket>` and `/garage bucket allow --read --write --key <bucket> <bucket>` once in a secure terminal. Store each generated credential in the matching S3 scope. Verify each bucket has one scoped key and website access disabled. Keep secrets out of logs.
4. Verify `pg_isready -U kh -d kh`, the Mailpit greeting on mailpit:1025 and Garage status. The service file covers dependencies only. Before attaching web and worker, configure a distinct canonical HTTPS staging origin for passkeys, private database and S3 connections, synthetic mail, approved migrations, backups and recovery. Use the same image for web and worker. Expose only the web process through the proxy. Use synthetic data for smoke tests.

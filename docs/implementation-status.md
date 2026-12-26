# Implementation record · 24 December 2026

[Local setup and commands](../README.md) · [Acceptance criteria](delivery-backlog.md) · [Route contracts](design/screen-map.md) · [Technical tickets](technical-implementation-plan.md)

Local development and isolated staging are active. Production remains out of scope. The first local demonstration starts with a supervised editor passkey and a manually entered profile. A supporter can filter the catalogue, choose a heart, sign in with a Mailpit code, see the favourite in another authenticated context and remove it. A different account sees its own records only.

## Repository layout · 24 December 2026

The [project guide](README.md) maps features to their Svelte components, shared logic, server modules and tests. Local operator commands now live under `ops/local/`, asset tools under `ops/assets/` and standalone checks under `ops/checks/`. The pnpm commands, deployment entry points, application routes, public asset URLs, migrations and design reference paths are unchanged.

## Staging readiness · 24 December 2026

The admin activity feed needs migration 0038, which adds `audit.summary`. Staging reported 39 migrations after the repair. Before switching releases, compare the migration journal with the last verified deployment. When migrations are pending, run the staging image’s `node build/stage.mjs` once with the owner connection in an isolated migration job. Omit `--fixtures`. Check the applied count against `migrations/meta/_journal.json` and remove temporary migration credentials. The normal web and worker restart does not apply migrations. Verify `/healthz` and the admin activity feed under runtime permissions. Readiness now checks the dashboard column without fetching audit records.

## Language preferences and shared links · 24 December 2026

Start at `/` to browse in German, Swiss Standard German, English or Greek without a language segment. The selector remembers the choice in `kh-locale` and returns to the same path, query and safe fragment. New visits default to German. Sharing a clean path lets each reader use their own preference. Explicit language paths remain valid, select that language and keep a stable address for bookmarks, email, canonical links and the sitemap. The installed app remembers the last URL style with `kh-clean`.

The universal reroute hook matches clean paths to the same page tree. Use `locals.locale` for text and `locals.prefix` for internal destinations on the server. In components use layout data or `routePrefix()`. Use `/` for the homepage when the prefix is empty. Add new top-level page names to `src/hooks.ts`. Check with `pnpm e2e language.spec.ts` and the association, installation and workspace suites.

## Public search and sharing · 23 December 2026

[Search and sharing](search-and-sharing.md) covers the public metadata audit, sitemap, crawler policy, multilingual search previews and Kai’s internal `propose_public_lead` tool. Public metadata follows the published revision. The explicit approval workflow is unchanged. No migration or retroactive content edits. Local tests use isolated records and synthetic model responses. Production indexing and AI citations require measurement after launch.

Local verification passed with 37 unit tests, 38 integration tests, 59 browser tests, type checking, lint, build and the design baseline. The Kai test captures search previews at 390, 768 and 1440 pixels. This pass did not deploy or change staging content.

## Kai · Association routines · 23 December 2026

Migration 0035 adds opt-in Instagram connection state, revision-based homepage selections, a profile option history and a view of public photo placements. Apply before web and worker startup. Existing editorial records and the default homepage need no conversion. The [workflow inventory](assistant-workflows.md#depending-on-the-associations-routine) describes the three new Werkstatt widgets (`startseite`, `auswahl` and `medien`) and the extended Instagram widget. Each uses Kai’s step confirmations and verified editor actions.

Keep `KH_INSTAGRAM_TOKEN` unset for fixture-only operation. Synthetic imports run in disposable test databases. With a future server-side token on web and worker, an editor must connect @katzenherz2020. The worker checks every 15 minutes, continues paged imports after five seconds, overlaps the last day and deduplicates by source. Verify live account permissions, media responses and renewal before enabling this in service. No automatic publication.

Local coverage includes `tests/integration/routine.test.ts` for fixture imports, reconnect, stale selections and option history and `tests/browser/kai.spec.ts` for passkey-authenticated workflows with captures at 390, 768 and 1440 pixels. Reproduce in a disposable database with `pnpm integration` and `pnpm build && pnpm e2e kai.spec.ts --project=chromium`.

## Kai · First customer workflows · 23 December 2026

Migration 0034 and the [workflow inventory](assistant-workflows.md#first-customer-release) add seven protected widgets under `/[locale]/admin/werkstatt/[tool]`. Apply the migration before starting web and worker. The migration changes visibility checks, adds provider evidence and withdrawal records and allows discarding an unpublished revision chain without changing the last publication. Existing data needs no reimport.

Use `pnpm e2e kai.spec.ts --project=chromium` after building for the isolated release exercise. The unfiltered run uses a dedicated test database for this suite. It captures all seven widgets at 390, 768 and 1440 px in `test-results/kai`. Keep synthetic test captures local. The journey checks selection, targeted translation, discard cancellation and confirmation, page recovery, provider handoff and rejection, sponsor planning, withdrawal and a private correction without mail. Integration coverage includes stopped mandates, matched payments, partial gift refunds, proof reuse and immutable publications.

The provider adapter still uses the simulator. The editor records an external handoff and checks provider evidence. Live PayPal and TWINT operation, actual settlement and mail recall are outside this workflow. Published fixed pages fall back to German after a source edit until reviewed translations are supplied. Kai retains previous text for the focused translation widget.

## Kai and responsive review · 23 December 2026

[Release 9dffaf3](https://github.com/moon-witch/Katzenherz/actions/runs/51339379361) is on staging. Kai (介) greets the editor with “Meow! Ich bin Kai, dein KatzenHerz-Assistent. Was machen wir heute?” Hover, focus or tap the name for its meaning. Escape and outside interaction dismiss the tooltip.

The home postcard and story sit side by side on landscape phones. The shorter dock leaves more room for content. The catalogue fits three columns and a single row of controls from 600 px. News uses two columns on tablets. Member account links fill their rows, payment views align with the tabs and message spacing leaves room for the seal. Admin navigation, cat actions and chat save status adapt to narrow screens.

For the local review, run `KH_RESPONSIVE=1 KH_VISUAL=1 KH_KAI_CAPTURE=1 pnpm e2e` after building. The unfiltered run uses a separate temporary database for workspace tests so previous sponsorships and writing limits cannot affect the editor scenarios. The layout probe covers 59 screen states at 320×640, 390×844, 667×375, 768×1024, 1024×768, 1151×780 and 1440×960. Chromium captures are in `.local/responsive/` at 390, 768 and 1440 px. The local review gallery at `.local/responsive/index.html` includes shared staging comparisons and synthetic signed-in examples. Keep captures local.

Shared staging passed desktop and mobile navigation, profile Back focus and signed-out admin checks. Six public views were checked at six sizes, plus 13 additional views at phone, tablet and desktop widths. The link inventories for cats (144), news (191) and help (27) and sampled public text and images matched before and after. Web and worker were healthy. The isolated staging service passed member, editor, Kai and review checks with test identities. The temporary passkey was revoked and the service removed. No real account inspection, live payments or physical-device checks.

Build, check, lint, design validation, 28 unit tests, 28 integration tests and 56 browser tests passed. The responsive run logged no layout warnings. Browser coverage includes Chromium and WebKit. The full passkey editor flow uses Chromium.

## Compact assistant chat history · 23 December 2026

[Release 8016f97](https://github.com/moon-witch/Katzenherz/actions/runs/51331740919) separates Fortsetzen and Abgeschlossen with counts and newest-first ordering. Completed chats open read-only transcripts. Short rows take about 51 px with independent 44 px delete targets. The existing completion flag and stored records are unchanged.

Build, check, lint, 28 unit tests and six workspace checks passed. KH_DETAIL_CAPTURE=1 with the workspace suite produces .local/ongoing{width}.png at 320, 390 and 1440 px and .local/completed.png. Isolated desktop Chromium and mobile WebKit verified the filters, row sizing and delete cancellation. The synthetic key was revoked and test service removed. Shared staging health, access and navigation passed with twelve public samples unchanged.

## Anchored confirmations · 23 December 2026

[Release 49ac9bb](https://github.com/moon-witch/Katzenherz/actions/runs/51329509349) names the chat in its delete overlay and uses the same decision panel for closing private threads and campaigns, cancelling sponsorships, revoking debit permission and replacing gift links. ESLint rejects browser prompts in application code. Keep explicit editorial reviews, consent and authentication steps separate.

Build, check, lint, 28 unit tests and 14 workspace, giving and editor browser tests passed. The discard position assertion waits for the entry animation. KH_DETAIL_CAPTURE=1 with the workspace suite records .local/delete-chat1440.png and .local/delete-chat390.png. Isolated staging Chromium and WebKit verified chat cancellation and focus restoration. The synthetic passkey was revoked and test service removed. Shared staging web and worker health, access and navigation passed with twelve public samples unchanged.

## Assistant editing and workflow inventory · 23 December 2026

[Release 3ff02e5](https://github.com/moon-witch/Katzenherz/actions/runs/51327402073) includes af47742 for a shared left edge in admin and 09de42e for anchored discard decisions. Felder im Detail groups related fields, adds section navigation to longer forms and folds optional translations by language. The [assistant workflow inventory](assistant-workflows.md) covers the 15 registered entries, CMS comparison, launch recommendations and provider limits.

Build, type checks, lint, 28 unit tests, six workspace browser checks and both editor journeys passed. Run the workspace and editor suites with KH_DETAIL_CAPTURE=1 to regenerate .local/fields{width}.png at 320, 390 and 1440 px and .local/confirm.png. Isolated staging verified desktop Chromium and mobile WebKit, including editing a site page, cancelling a proposed discard with Escape without losing text and reviewing a profile revision. Temporary passkeys were revoked and test services removed. Shared staging web and worker health, access checks, navigation and profile Back focus passed. All twelve sampled public pages were unchanged. No shared editorial writes or live payments.

## Offline uploads guide · 23 December 2026

[Release 1470bcb](https://github.com/moon-witch/Katzenherz/actions/runs/51318675507) renames Uploads to Offline-Uploads. The three-step guide opens protected capture and explains device preparation, saving a note with optional media and transferring it to a private sponsor update draft. The offline shell links to recovery. Publication still needs separate review and approval.

Local type checks, lint, build, 28 unit tests and both editor browser tests passed. Offline recovery resumed an interrupted multipart video and created one unpublished draft. KH_UPLOAD_CAPTURE=1 with the editor suite writes .local/upload{width}.png at 320, 390 and 1440 px. Isolated staging verified the guide, assistant entry and member denial in desktop Chromium and mobile WebKit. The synthetic credential was revoked and test service removed. Shared staging health, navigation and twelve public samples passed. Physical device installation was not tested.

## Campaign overview and results · 23 December 2026

[Release b35ca3c](https://github.com/moon-witch/Katzenherz/actions/runs/51316098621) expands Inhalte → Aktionen with campaign purposes, images, targets, dates, status and progress. Details include translations, source for the author, publication history, related public reports and confirmed CHF contributions less refunds. The live goal remains attached to actual results when switching to a draft. Editors see released campaigns and their own unpublished work. This release also includes the removal of the extra Redaktion link from Entwürfe in 3a026aa.

Build, type checks, lint, 28 unit tests and both editor browser tests passed. The checkout fixture verified closure and partial refunds. KH_CAT_CAPTURE=1 with the editor suite writes .local/action{width}.png at 320, 390 and 1440 px. Isolated staging verified desktop Chromium and mobile WebKit, member access denial and exclusion of another author's draft. The temporary passkey was revoked and test service removed. Shared staging health and navigation passed with twelve public samples unchanged. No live payments, content writes or migrations were needed.

## Story list and full editorial view · 23 December 2026

[Release 1f96eee](https://github.com/moon-witch/Katzenherz/actions/runs/51312361244) adds thumbnails, dates, bylines, places and excerpts to Inhalte → Geschichten. Opening a story shows its complete text, photo and image descriptions, source, campaign, archive context, dates, available translations and links to history and the published article. The editor can switch between a saved draft and the published revision. Existing author permissions and approval steps are unchanged.

Build, type checks, lint, 28 unit tests and both editor browser tests passed. Local captures at 320, 390 and 1440 px can be regenerated with KH_CAT_CAPTURE=1 and the editor browser suite under .local/story{width}.png. Isolated staging verified a synthetic draft in Chromium and mobile WebKit, including language switching and denial of member access. The temporary credential was revoked and test service removed. Shared staging health and navigation passed with no changes across twelve sampled public pages. No shared editorial records were written.

## Read-only cat details · 23 December 2026

[Release 71e2d49](https://github.com/moon-witch/Katzenherz/actions/runs/51310400384) expands Katzen → Details with an image gallery, identity and care information, translated stories and image descriptions, visibility, editorial metadata and version history. Editors can switch between their own saved draft and the current profile. Activity counts keep supporter identities and private correspondence out of this view. No migration or publication was required.

The build, type checks, lint, 28 unit tests and eight browser tests passed. Local screenshots at 320, 390 and 1440 px used a synthetic profile. Run the editor browser suite with KH_CAT_CAPTURE=1 to regenerate .local/record{width}.png. Desktop Chromium and mobile WebKit on isolated staging verified the editor view, language fallback and denial of member access. The temporary passkey was revoked and the isolated service removed. Shared staging health and navigation passed and twelve sampled public pages matched the previous release.

## Shared profile choices and account navigation · 23 December 2026

[Release f919a62](https://github.com/moon-witch/Katzenherz/actions/runs/51307992835) includes 537182a. The account link opens the locale’s admin area for passkey-verified editors and the member area for supporters. The passkey requirement and sign-out controls remain in place.

German profile personality and location fields now use searchable choices with explicit permanent additions. Existing locations and current profile descriptions supplement eight starter traits and Chania and Peristeri. Translated personality text remains editable independently. Migration 0033 adds a shared options table with unique normalized keys. Adding an option requires a verified editor session, records an audit event and has no publishing effect. New options are available on the next profile load.

Build, type checks, lint, 28 unit tests and eight browser tests passed locally. The browser suite covers sign-in routing, membership boundaries, saved choices, duplicate handling, reload and profile publication. Isolated staging verified both account destinations and the same options across desktop Chromium and mobile WebKit. The synthetic credential was revoked and the service removed. Shared staging health, access and navigation passed. Twelve sampled public pages matched the previous deployment. No test options were added to shared staging.

## Inline editing and multilingual review · 23 December 2026

[Release 91565f7](https://github.com/moon-witch/Katzenherz/actions/runs/51300769576) keeps completed selection, draft and review cards above the active step. The editor can change multiple fields in the chat, switch languages and expand earlier steps. Selection and draft notes stay local to the editor conversation and are excluded from AI context. The detailed editor remains available. New tasks can still start with guided questions.

Profile, campaign, story, association page, memorial and supporter update reviews share one language picker and one required confirmation. Changed text is marked inline, unchanged fields are grouped and the draft preview remains separate from publication. Private replies retain recipient confirmation. Editing media still requires rights checks. For unpublished drafts with no published baseline, the comparison uses the previous copy when available in the active task. Reopening such a draft directly can show all text as new.

Local build, type checks, lint, 27 unit tests, six workspace tests and two editor journeys passed. Local review captures are in `.local/profileWidget.png` and `.local/reviewWidget.png`. Isolated staging Chromium and WebKit verified inline changes, language switching, simulated proposals, highlighting and acceptance at 1440 and 390. The synthetic credential was revoked and the test service removed. Shared staging web and worker health, access controls and navigation passed. All twelve sampled public pages matched the baseline. No shared editorial records were edited.

## Story changes and profile confirmation · 23 December 2026

[Release abc9a14](https://github.com/moon-witch/Katzenherz/actions/runs/51293872926) shows story edits inline against the current text in the assistant and against the published story during profile review. Underlines, strikethroughs and arrows distinguish additions, removals and replacements. Both complete texts remain available. Extensive rewrites exceeding the comparison limit show a full replacement. One required confirmation covers the profile review including visibility and language decisions. Media rights during editing and explicit publication after preview remain separate.

Build, type checks, lint, 25 unit tests, six workspace tests and two editor journeys passed locally. The editor tests cover missing confirmation and stale approval. Isolated staging verified changes and acceptance with simulated edits in desktop Chromium and mobile WebKit. The synthetic passkey was revoked and the test service removed. Shared staging web and worker health, access controls and navigation passed. All twelve sampled public pages matched the baseline. No shared editorial records were edited.

## Profile editing with current wording · 23 December 2026

[Release a1b7505](https://github.com/moon-witch/Katzenherz/actions/runs/51209676240) supersedes the paragraph addition workflow below. Profile editing requests now include the current name, location, sex, headline, personality, story and caption, including unsaved edits. A strict schema excludes unlisted fields and checks for sensitive content. The assistant proposes the full edited story, with the original available for comparison. An old pending addition must be integrated before acceptance. Draft review and publication still require separate decisions.

Local build, type checks, lint, 24 unit and six workspace tests passed. A live test using an invented profile initially introduced a feeding detail. The revised instructions and constrained tool produced an integrated story without that claim on retest. Check facts before approval. Isolated Chromium and WebKit tests used a simulated response to verify automatic profile context, no checkbox, comparison and acceptance. The disposable editor key was revoked. Shared staging health, public navigation and sampled public content comparisons passed. No editorial records were changed on shared staging.

## Adding to profile stories · 23 December 2026

[Release ba7f2cc](https://github.com/moon-witch/Katzenherz/actions/runs/51207100178) is on staging. For a profile story addition the assistant proposes a new paragraph. Acceptance appends it locally to the existing story. Sharing the current wording with the model remains optional. A saved follow-up with a previous addition request offers Ergänzung vorschlagen. Draft preview, translation review and publication remain separate.

One real OpenAI request with synthetic context produced the requested fish sentence. Local build, type checks, lint, 24 unit and six workspace tests passed. Browser checks use simulated generation and cover saved chat recovery, proposal revision after reload, private preview and mobile entry directly from the profile chat. Isolated staging checked both widths using a simulated response in the browser after the network interception timed out on WebKit. Both widths preserved the old story and appended the sentence once. The test passkey was revoked. Shared staging health, public navigation and the public content comparison passed. No shared editorial writes were made.

## Cat selection · 23 December 2026

[Release 70040c5](https://github.com/moon-witch/Katzenherz/actions/runs/51202981991) is live on staging. “Katze Miau updaten” opens profile selection. Update für Paten keeps the audience restriction and offers Profil bearbeiten for cats without eligible sponsors. Earlier sponsor instructions stay out of public AI context. The build, type checks, lint, 23 unit tests and six workspace checks passed locally. Isolated Chromium and WebKit checks on the release image exercised both paths with a synthetic Miau. Shared staging web and worker health, desktop and mobile public browsing and the public content comparison passed. No editorial change or notification was made.

## Page transitions · 23 December 2026

Public pages, member pages and admin views now share a 300 ms fade and subtle rise. The catalogue, history restoration and anchored destinations fade in place. Same-page filters and fragment jumps skip page motion. Full document loads use a short CSS fade. Navigation never waits for an animation or snapshots the old page, and the session guard still takes precedence on private history traversal. Reduced motion skips these effects. Local build, type checks, lint, 23 unit tests and eight focused Chromium and WebKit checks passed. See the [desktop](workspace-evidence/tabs-1440.webm) and [mobile](workspace-evidence/tabs-390.webm) recordings with synthetic accounts. [Release f69827a](https://github.com/moon-witch/Katzenherz/actions/runs/51200621035) is deployed to staging, including the compact assistant and help tooltip. Separate synthetic editor and member accounts passed isolated checks on the release image at 1440 px in Chromium and 390 px in WebKit. The test passkey was revoked and the temporary services removed.

On shared staging both browser sizes passed page transitions, profile navigation and Back focus restoration, with no horizontal overflow. Signed-out admin requests returned 403. The web and worker containers are healthy and HTTPS health returned 200. Public link inventories (144 cats, 191 news and 27 help links) and sampled text and images matched the pre-deployment snapshot. No database changes were required.

## Compact assistant · 23 December 2026

The assistant opens with one greeting, the highest-priority task when available and contextual suggestions. Aufgaben retains the full queue. The question mark in the header opens the OpenAI cost and privacy notice on [desktop](workspace-evidence/assistant-help-1440.png) and [mobile](workspace-evidence/assistant-help-390.png). The misleading plus shortcut was removed and chat bubbles reserve space opposite the sender. Local [desktop](workspace-evidence/compact-assistant-1440.png) and [mobile](workspace-evidence/compact-assistant-390.png) panel captures use synthetic accounts. Build, type checks, lint and all four workspace browser tests passed. Included in the staging release above.

## Tab transitions · 23 December 2026

Revision ed28bf2 adds shared selection and content motion to the site navigation, member and editor sections, history, assistant and preview changes. The incoming DOM animates without snapshots of previous private content. Rapid switches pick up the indicator at its current position. Reduced motion skips the movement. Local verification passed design validation, type checking, lint, build, 23 unit, 28 integration and 54 browser tests. The four focused browser checks passed again while recording the [desktop assistant](workspace-evidence/tabs-1440.webm) and [mobile member area](workspace-evidence/tabs-390.webm). [Release 5c60cb0](https://github.com/moon-witch/Katzenherz/actions/runs/51196944729) is deployed to staging with both tab motion and Hier weiterarbeiten. Isolated staging checks with a synthetic editor verified the contextual cat action and switching between Start, Aufgaben and Chats at 1440 px in Chromium and 390 px in WebKit. The editor signed out and the temporary passkey was revoked.

On shared staging both browser sizes passed navigation motion and overflow checks. Signed-out editor requests returned 403. The web and worker containers are healthy and HTTPS health returned 200. The public snapshot matched the pre-deployment baseline including 27 help links, 144 cat links and 191 news links.

## Assistant context action · 23 December 2026

[Build adc111f](https://github.com/moon-witch/Katzenherz/actions/runs/51191736415) puts Hier weiterarbeiten first in the assistant Start view with a prominent rose action, the current destination and, when available, the cat photo, name and location. The existing contextual URL and task-switch protections remain in place. Local [desktop](workspace-evidence/after-chromium-context-1440.png) and [mobile](workspace-evidence/after-chromium-context-390.png) captures use fixtures. Check, lint, build, 23 unit, 28 integration and 52 browser tests passed.

**Staging investigation.** Coolify finished the image build but returned no_container for the isolated verification service. A minimal independent Alpine service also failed to start. Temporary services and build link were removed. The shared web and worker stayed healthy during diagnosis. Public news links increased from 190 to 191 independently, with other sampled content unchanged. Docker reported that all predefined address pools were fully subnetted. Two retired verification networks still had only coolify-proxy attached because prior test cleanup disabled network deletion. The host operator removed both after checking ownership and attachments. A fresh service running the same image then passed. With network deletion enabled for disposable services, the host operator confirmed both subsequent test networks disappeared after cleanup. The host address pools were left unchanged. Follow the [temporary service cleanup procedure](../README.md#temporary-staging-services) on future runs. No changes were made to shared editorial content.

## Contributions and multilingual drafts · 22 December 2026

[Release b3da63a](https://github.com/moon-witch/Katzenherz/actions/runs/51190269896) adds a lazy-loaded Apache ECharts SVG to Beiträge. The 7, 30 and 90 day ranges use the Zurich date of accepted ledger events, including refunds. Click a point or select a date to inspect daily receipts, refunds, booking count and net totals by method. The chart respects reduced motion and includes keyboard date controls. Payment processing remains simulated. See [desktop](workspace-evidence/after-chromium-trend-1440.png) and [phone](workspace-evidence/after-chromium-trend-390.png) captures from local fixtures.

With OpenAI configured, assistant draft saves prepare Swiss Standard German, English and Greek from German copy. This covers profiles, public stories, campaigns, association page copy, shared updates and public memorial text. Only selected text fields go to the model. Personal updates, questions, private life-status data, credentials, recipient lists, files and payment records are outside the translation workflow. New language versions use the existing revision, review and publication controls. Editors can correct them or disable automatic translation in detailed editing. If translation fails, the editor can retry or explicitly continue without generation. No translation or publication runs retroactively. Model output still needs editorial checking for idiom and factual accuracy.

Design check, type check, lint, build, 23 unit tests, 28 integration tests and 52 browser tests passed. The release image on isolated staging passed chart interaction and real OpenAI draft generation in Chromium at 1440 and WebKit at 390 with synthetic content. All three translations were visible and approval boxes remained unchecked. The editor signed out, the test key was revoked and the temporary instance was removed. Shared staging web and worker passed health checks. Both admin routes denied signed-out access behind the gate. The public link inventory (144 cats, 190 news items and 27 campaign links) and sampled content matched the pre-deployment snapshot. No production changes.

## Editor history · 22 December 2026

[Release 27260cd](https://github.com/moon-witch/Katzenherz/actions/runs/51186755394) is on staging. Each recent action on Heute opens its own actor-scoped event in Verlauf. Meine Aktivitäten groups the signed-in editor’s actions by Zurich date. Freigaben filters the publication history by content type. Linked releases show version details and delivery history. No schema change was needed.

[Desktop and phone captures](workspace-evidence/README.md) use local fixtures. Design validation, check, lint, build, 19 unit, 28 integration and 52 browser tests passed. The focused workspace suite passed again after adjusting the phone capture. On an isolated staging instance, Chromium at 1440 and WebKit at 390 verified all six admin destinations, recent event IDs and labels, navigation back to Heute and history filtering. The synthetic editor signed out, the temporary passkey was revoked and the instance was removed.

Shared staging web and worker passed health checks. Both browser sizes received 403 for signed-out activity access behind the staging gate. The public inventory of 144 cats, 190 news links and 27 campaign links and sampled content matched the pre-deployment snapshot. No personal account or private editorial records were inspected.

## Resumable editor chats · 22 December 2026

[Release inputs for 87e637b](https://github.com/moon-witch/Katzenherz/actions/runs/51183291700) include migration 0032. The **Chats** tab lists saved conversations for the currently verified editor. The original task URL is loaded again through role-checked routes. An editor can resume a question, unsent response, proposal, form, summary or private review page. A changed underlying draft prevents stale values from being applied. Chat history has separate revision checks. The summary allows individual corrections before saving the draft for preview. Confirmations, passkey verification, payment and publication actions cannot be restored from a chat snapshot.

Chat data is stored in PostgreSQL under the editor account, including unsent composer text. The tab keeps only a conversation identifier for reload. Newly selected attachments are encrypted on the original device with a key in the server record. Reselect files on other devices or after storage eviction. Wait for **Gespeichert** before leaving. Interrupted generation requires sending again. Final approval steps and independent specialised forms retain their original safeguards. Deleting a conversation does not remove a saved domain draft. The previous section’s in-memory limitation no longer applies to saved guided tasks.

Local checks passed for build, lint, Svelte diagnostics, 19 unit, 28 integration and 52 browser tests. Tests cover restoring partial answers and proposed copy on reload, switching between two new profiles, recovering a photo with its alternative text, editing a summary and opening a private preview. Panel and message animation honours reduced motion. [Conversation list and summary captures](workspace-evidence/README.md).

Shared staging applied migration 0032 (33 migrations total), then started the new web and worker image. Both reported healthy. Public link inventories (144 cats, 190 news links and 27 campaigns) and sampled page content matched the pre-deployment baseline. Both desktop and mobile returned 403 for chat history without editor authentication. No shared editorial writes or production changes ran.

On the same image in a disposable staging service, the synthetic editor resumed partial answers after reload, switched between new profiles, rejected stale revision changes and minimised the assistant at 1440 and 390. Desktop also restored a real OpenAI proposal, requested a revision, edited the summary and opened the private preview. Earlier probe attempts stopped during navigation and the task switch confirmation. The rerun used the in-panel keep-and-switch action and passed on both browsers. Test credentials were revoked and temporary services removed.

## Single composer and task memory · 22 December 2026

[Release inputs for d9b7239](https://github.com/moon-witch/Katzenherz/actions/runs/51179134611) include one send arrow for the command and task stages. Enter sends and Shift+Enter inserts a newline. Public writing requests automatically use OpenAI when configured. Suggested prompts start the same conversation. An animated reply indicator and automatic scrolling work with reduced motion and responsive resizing. [Desktop conversation](workspace-evidence/after-chromium-proposal-1440.png) · [Mobile conversation](workspace-evidence/after-chromium-proposal-390.png).

The active task holds its transcript in browser memory. Each public writing request includes the applicable ordered history and pending field. Protected work, attachments and personal fields stay local. Existing wording requires selection. Minimising keeps the conversation. Changing tasks or reloading starts fresh. A saved draft persists independently. The server limits public history to 120 messages and 32,000 characters, with a visible limit error instead of silently truncating context. Provider usage and the existing per-editor rate limit still apply.

The new-cat conversation records the requested name and location directly. Follow-up generation cannot change them. The mobile browser fixture checks the pending field, earlier questions, both answers and the previous proposal, then tries to rename Luna to Chania during the story edit. Tests also cover immediate message rendering, the loading indicator, minimising and reopening, scrolling, proposal revision, a private preview, denied access for a reader and separate approval.

The staging release used the existing web and worker configuration. The HTTPS gate and redirect passed after the restart. The 143 cat links, 190 news links, 27 campaign links and sampled public text and image sources matched the baseline. Both desktop and mobile browsers received 403 for unsigned editor requests. No migration, shared editorial write or production action ran.

On a separate instance of the same image on the staging server, Chromium and mobile WebKit completed the Luna and Chania steps. Desktop used real OpenAI twice in the conversation, first to write the story and then to shorten it without repeating the facts. Both facts appeared in the revised sentence. The test clicked through to the private preview, verified the draft text and absence of publication controls, signed out and revoked the synthetic key. Two earlier attempts reached the preview link but failed creating the test tab. Each disposable service and key was removed. Local checks passed for the build, lint, Svelte diagnostics, 19 unit, 28 integration and 52 browser tests. A further workspace run passed with a real preview popup check in mobile WebKit.

## Earlier conversational editing release

On 22 December 2026 staging moved to [bd6d77d](https://github.com/moon-witch/Katzenherz/actions/runs/51174477500). Keep both `--login-relay` and `--assistant` on future runtime renders. Only the web service receives the OpenAI binding. No migrations, reimport or publication ran on the shared site. The HTTPS gate returned 401, health returned 200 and both runtime processes became healthy after a brief proxy interruption. Chromium at 1440 and WebKit at 390 reported no horizontal overflow and refused unsigned dialog requests with 403. [Mobile menu on staging](workspace-evidence/staging/menu-390.png). Public link inventories (143 cats, 190 news links and 27 campaigns) and sampled page text and image sources matched before and after deployment. This comparison excludes private records.

Open Chat and choose a task or describe public copy, then use **Mit OpenAI** for a billable proposal. The arrow uses local routing or records a manual answer. The assistant asks for missing facts and offers a private version-specific preview after saving. A suggestion cannot save, approve or publish. **Felder im Detail** keeps the existing advanced controls accessible. Private replies and updates, financial operations and sensitive decisions remain human-operated. See [the conversation and draft captures](workspace-evidence/README.md).

The same image ran on the staging server in an isolated service with a disposable database, synthetic editor, Mailpit and temporary virtual passkey. All six views, installed launch route, chat minimisation and profile input passed at desktop and mobile widths. A real OpenAI request returned a proposal about fictional Luna on desktop. Nothing was accepted or published there. Logout, key revocation and test service removal succeeded. No personal editor login or physical device was used.

Local checks passed for the production build, lint, Svelte diagnostics, 19 unit tests, 28 integration tests and 52 browser tests. The browser suite includes revision and translation changes via the return-to-chat control, protected previews, explicit review, publication and the decoded photo on the cat detail screen. The design baseline remains at 219 tokens, 41 contrast pairs, 51 components and 46 screens.

## Authenticated workspace · staging release

Deployed `cbbdc67` on 22 December 2026 using the existing staging runtime. [Deployment verification and member screenshots](workspace-evidence/staging/README.md) cover the shared staging member session and a separate synthetic editor run on the staging server with the same release image. The single active editor on the shared site was left untouched. Chromium and WebKit passed the desktop and phone checks. Both runtime services returned to healthy status. The public listing sets and nine page samples matched before and after deployment. No shared migrations, imports or editorial writes were required. Retain the STRATO login relay on future runtime renders.

## Authenticated workspace · local redesign

The member layout now covers the overview and nested routes with four destinations. Account fields are under `konto?profile=1`. The overview selects a single authorised update with a stable tie break. Earlier and later posts remain in the animal timeline. Private notes and threads share Fragen. Synthetic before and after captures are in `docs/workspace-evidence`. The isolated Chromium and WebKit giving, supporter and workspace run passed 16 tests, followed by another two workspace checks covering member widths and locales. No staging changes.

The authenticated editor layout now hosts one assistant and six read-only views. The selected task uses its route loader and existing protected action. Only the chosen task mounts. A test account in the isolated browser suite saved an update with media across a view switch, checked the preview, approved it, verified member visibility and answered a private question without requesting AI. The editor passkey and offline recovery case also passed. The [screen evidence and task matrix](workspace-evidence/README.md) cover the remaining protected workflows. The command field routes German requests locally. Eligible editors can explicitly request a title and body for profile, story and campaign drafts through the internal MCP proposal tool. Private replies and provider work use manual controls. Changes to forms still need review and separate approval.

Local verification on 22 December used a disposable database, Mailpit, synthetic payments and Chromium virtual passkeys. The design check passed for 219 tokens, 41 contrast pairs, 51 components and 46 screens. Type checking reported no errors or warnings. Lint, production build, 17 unit tests and 28 integration tests passed. The full browser suite passed 52 tests across Chromium and WebKit. The focused run also tested switching tasks with a draft save, reopening the exact draft, separate preview and approval, and verifying the resulting private update and reply. WebKit exercised the assistant with the same isolated verified session after Chromium enrolment.

The local suite used no owner session, live AI generation, real mail or real payment. Physical device installation, camera capture, actual mobile keyboards, assistive technology and a full accessibility audit remain outstanding. See the matrix for remaining design differences.

## Staging login email · 22 December

Staging runs `50cec2c` with STRATO enabled for signup and login. Keep `--login-relay` on subsequent staging runtime renders as described in [staging mail setup](../README.md#optional-staging-signup-and-login-mail). Only the web service receives the mailbox credentials. Other email and `.test` recipients remain on Mailpit. The local build, check, lint, 14 unit tests and 10 targeted Chromium and WebKit tests passed.

Verified real delivery to the configured sender mailbox using desktop Chromium signup and mobile WebKit returning login. Each fresh code opened the supporter dashboard. Both browsers passed sign-out and protected-route redirect checks, with a WebKit rerun after waiting for page hydration. Delivery to other providers remains unverified. The HTTPS redirect, anonymous access gate, health endpoint and web and worker health checks passed. No content imports or migrations ran.

## Fourth staging review · 22 December

Implemented in `24c8194` and `1c1424c`. [Staging verification and screenshots](polish-review/deployed/README.md) cover the deployed release and WebKit follow-up. [Before and after screenshots and measurements](polish-review/README.md) cover desktop postcard clearance, guest giving, short-page footer placement, fragment navigation, handwritten campaign headings and the locale indicator. Staging now runs `09311b1`. All baseline public destination sets and sampled editorial checksums matched. No shared records were edited.

Local checks passed with zero Svelte diagnostics, lint, production build, 11 unit tests, 28 integration tests and 48 browser tests. Design validation confirmed 219 tokens, 41 contrast pairs, 51 components and 46 screens. The follow-up added a regression test for native fragment jumps when the archive opens. All 50 browser tests passed locally after the change. Desktop and mobile verification confirmed the preview warning, disabled checkout and consistent archive positioning.

## Third navigation review · 22 December

Deployed `baba112` to [gated staging](https://katzenherz-staging.moonwitch.art/de). [Deployed checks and screenshots](navigation-review/deployed/README.md) confirm healthy web and worker containers, preserved public destinations and the revised desktop and phone layouts. [Screenshot index and acceptance notes](navigation-review/README.md) cover the public shell, the consolidated home and help pages, the archive, installation and the catalogue toolbar. The release reused the existing runtime configuration without migration, import or publication.

The locale root now includes `#arbeit`. Help owns `#aktionen` and `#ergebnisse`. Old overview links resolve to those sections and regional and campaign details retain their URLs. News is a primary destination. Keep the existing editorial work revision and preview when changing the homepage. Preserve the fixed phone dock when maintaining the returning header.

Local checks passed with zero Svelte diagnostics, lint, production build, 11 unit tests, 28 integration tests and 46 browser tests. The design check confirmed 219 tokens, 41 contrast pairs, 51 components and 46 screens. Local browser tests used disposable fixtures. Deployed checks used public staging content. Physical device installation remains unverified.

## Second staging review · 22 December

The follow-up is deployed to [gated staging](https://katzenherz-staging.moonwitch.art/de) with the visual review captured at `e0ed227`. [Deployed checks and screenshots](staging-followup/deployed/README.md) cover the updated application and preserved public content. No import, publication, database migration or production change accompanied this deployment. The verified release fixes a service worker 404 when navigating before the window load event. The local suite passed with 11 unit, 28 integration and 44 browser tests at that revision. The follow-up registration hook now retries an interrupted script request once and waits for connectivity when offline. Both browser engines passed all 14 installation tests including simulated interruption.

[Review the comparison gallery](staging-followup/index.html) and [acceptance notes](staging-followup/README.md). Keep the existing approval workflow.

- The home deck and the locale-aware catalogue are independent. Discovery uses GET facets, search and stable server pages of 24. Returning to a profile result restores its query and focus. In both local browser engines the full archive yielded 143 distinct cats and 189 distinct stories, with 15 cats matching Peristeri.
- Public navigation includes a footer-only locale popover. The shared shell owns the footer gap and dock clearance. Regional lists stop at six, news pages at twelve. The archive keeps expired appeals separate from giving. Named donation actions go straight to the matching form.
- Account entry offers free creation and login before asking for email. It retains a validated heart, saved list, sponsorship, gift, private reply or invitation context. The same verified identity and staff passkey checks apply.
- Local verification at `880c70e` passed with no diagnostics, 11 unit tests, 28 integration tests and 42 browser tests. Reproduce with `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm integration` and `pnpm e2e`. The design validator still covers 219 tokens, 41 contrast pairs, 51 components and 46 screens. A subsequent test-only change checks stable responsive image decoding and uses the catalogue navigation link after focus restoration. All four journey tests passed again locally across Chromium and WebKit. Physical device and assistive technology review remain open. No change was made to production or the pending backup work.

## Regional stories and association pages · 22 December

The live [homepage](https://www.katzenherz.ch/), [Crete](https://www.katzenherz.ch/kreta), [Athens](https://www.katzenherz.ch/elefsiaathen), [donations](https://www.katzenherz.ch/spenden) and [blog](https://www.katzenherz.ch/blog) returned 200 on retry. Visible text matched the 20 December archive and both regional image lists matched. The individual Pirate article also responded. [Regional manifest](../ops/regional.json) keys identify source widgets, not event dates. Grouped updates stay together. The social prompt and two duplicate tellings of Pirate's published history were excluded. Copy was adapted for privacy, legacy appeals and incomplete captions. Only selected photographs and illustrations accompany the reports.

The [staging news index](https://katzenherz-staging.moonwitch.art/de/aktuelles) has 189 stories including the existing Pirate report. [Earlier campaigns](https://katzenherz-staging.moonwitch.art/de/aktionen) links 26 archived appeals and outcomes to their reports. No verified current campaign, fundraising goal or deadline appeared on the source site. No payment campaign, goal, deadline, ledger entry, bank instructions or checkout was imported. The existing winter test appeal is unchanged. The five editable German pages cover the association, its work, ways to help, news and contact. Other locales explicitly fall back to German for the new copy.

Run `node --env-file=.env ops/checks/test-catalogue.mjs --regional` after the private build and packing steps below to reproduce the isolated test. Staging image `d61f688` ran `node build/prepare.mjs --regional-preview`, then `--regional-publish` once with owner authorization. The repeat preview reported zero additions. Stable entry IDs, source, story text, prior editorial titles and page histories guard against overwriting or duplicating content. Every insertion records an audit event. Normal startup is restored. No migration or production change was needed.

[Import CI](https://github.com/moon-witch/Katzenherz/actions/runs/51072631418) passed. Local verification passed types, lint, build, 11 unit, 28 integration and 38 browser tests. The excerpt adjustment passed another 10 browser cases. After the [staging build](https://github.com/moon-witch/Katzenherz/actions/runs/51073949753) of `55b9419` restarted normally, both services were healthy, the gate returned 401 and health returned 200. All 143 profile IDs and existing story and campaign links survived. All 188 report URLs loaded and both WebP sizes for 95 images decoded. Chromium and mobile WebKit checked the five pages, 93 text excerpts, historical appeal navigation, German fallback and layout widths.

| Staging view | Desktop 1440 × 960 | Mobile 390 × 844 |
| --- | --- | --- |
| News | [Desktop](regional-review/aktuelles-1440.png) | [Mobile](regional-review/aktuelles-390.png) |
| Report | [Desktop](regional-review/story-1440.png) | [Mobile](regional-review/story-390.png) |
| Campaigns | [Desktop](regional-review/aktionen-1440.png) | [Mobile](regional-review/aktionen-390.png) |
| Historical appeals | [Desktop](regional-review/archive-1440.png) | [Mobile](regional-review/archive-390.png) |
| Appeal report | [Desktop](regional-review/appeal-1440.png) | [Mobile](regional-review/appeal-390.png) |
| Association | [Desktop](regional-review/verein-1440.png) | [Mobile](regional-review/verein-390.png) |
| Work | [Desktop](regional-review/arbeit-1440.png) | [Mobile](regional-review/arbeit-390.png) |
| Ways to help | [Desktop](regional-review/helfen-1440.png) | [Mobile](regional-review/helfen-390.png) |
| Contact | [Desktop](regional-review/kontakt-1440.png) | [Mobile](regional-review/kontakt-390.png) |

## Full staging catalogue · 22 December

The [gated catalogue](https://katzenherz-staging.moonwitch.art/de/katzen?catalogue=1) now has 143 published profiles. Application image `33d3e3b` used [private build inputs](https://github.com/moon-witch/Katzenherz/actions/runs/51063676764). No migrations were needed. The 140 additions have 413 photos. The three original publication IDs for Pirate, Onkel and Azhar were identical before and after the import. Availability remains simulated.

The live [source sitemap](https://www.katzenherz.ch/sitemap_blog.xml) matched the 143 archived profile URLs. Article requests returned HTTP 500, so text and images use the 20 December snapshot. [The manifest](../ops/catalogue.json) retains dates, URLs and approved image paths. Historic appeals and sensitive details were trimmed. Cinnamon and Wanja have no substantive source story. Two group articles remain grouped and four unnamed colony cats have separate records. Fifteen lead photos come from the photographic portion of the cover. Identifiable faces and graphic clinical images were excluded.

Only the private staging build packages this subset outside the web root. Use `node build/prepare.mjs --catalogue-preview` before an explicitly authorised `--catalogue-publish` in the staging runtime. The command checks existing IDs, names, drafts and publication history and never updates a matching profile. Normal startup runs neither command. To reproduce the isolated test with local compose, run `pnpm build`, `node ops/pack-catalogue.mjs`, then `node --env-file=.env ops/checks/test-catalogue.mjs`. The second pass skipped all 140 entries and preserved an editorial rename and withdrawal.

Local checks passed for types, lint, build, 11 unit tests, 28 integration tests and 38 browser tests. The follow-up navigation test uses the visible home link and passed all four journey cases across both engines. Staging verification opened all 143 details and decoded all 832 WebP variants at the 480 and 1200 endpoints.

After restoring normal startup, both services were healthy, the gate returned 401 and health returned 200. Chromium and mobile WebKit verified the full grid, search for Mara, the four colony records and switching to the fifth photo without overflow.

| Staging capture | Desktop 1440 × 960 | Mobile 390 × 844 |
| --- | --- | --- |
| catalogue | [Desktop](catalogue-review/catalogue-1440.png) | [Mobile](catalogue-review/catalogue-390.png) |
| profile | [Desktop](catalogue-review/profile-1440.png) | [Mobile](catalogue-review/profile-390.png) |
| gallery | [Desktop](catalogue-review/gallery-1440.png) | [Mobile](catalogue-review/gallery-390.png) |

## Approved staging journeys · 22 December

The [audit acceptance checklist and release instructions](staging-acceptance.md) supersede earlier home and public navigation notes. The public homepage now uses the approved journey stack, with the original stack remaining the gallery reference. The three profile examples and Pirate report come from the customer archive. Their displayed availability is for testing only. No live campaign could be established. The winter appeal is labelled as a test.

The deployed [application revision 99bbeea passed CI](https://github.com/moon-witch/Katzenherz/actions/runs/51057683237). The [private release inputs](https://github.com/moon-witch/Katzenherz/actions/runs/51057713689) built successfully. Both staging services reported healthy, the browser gate returned 401 without credentials, /healthz returned 200 and both engines rendered the three profiles and published report after restart. The normal Compose definition is restored, the builder stopped and zero temporary download keys remain. The stage needed no new migrations. The owner authorised publication to the existing gated staging environment. The first preparation run on the server stopped at module resolution after pruning. Restoring normal startup recovered the site. The repaired build bundles the importer dependencies and checks them in the pruned image. The approved examples were loaded once under `f2ca017` and the normal runtime configuration restored. Keep the release and example import separate from production data and editor approval.

Node 22 local verification passed with 0 check errors or warnings, lint, production build, post-build module smoke check, 11 unit tests, 28 integration tests and 38 browser tests. The 46-screen comparison uses journey for the home reference. Design validation confirmed 219 tokens, 41 contrast pairs, 51 components and 46 screens. No production changes, live mail, provider charges, visitor metrics or backup operations were part of this review.

## Sponsorship milestone

Migration 0003 adds the simulated provider journal, immutable CHF ledger, agreement mandates, individual paid periods, exceptions, campaign and delivery records. Only the local operator can append simulated events. PostgreSQL integration tests exercise equal-price PayPal and TWINT contracts, settlement races, duplicate external references, Zurich month-end clamping, failed first purchases, recovery, cancellation, guest refunds, closed targets and seven-day expiry. The monthly checkout, guest association and campaign forms, owner-only status, cancellation, ledger and editor recheck pages use this journal. Payment submission is restricted to loopback origins. Real merchant eligibility, authorisation, callback verification, provider scheduling and daily settlement reports remain external gates.

Migration 0004 adds protected text and photo posts, personal notes and notification preferences. The Chromium journey in tests/browser/editor.spec.ts continues the first milestone with a pending checkout, editor reconciliation and replay, second sponsor, stale preview rejection, shared and individual publication, thumbnail ranges, direct-link denial after logout and Mailpit processing. The worker rechecks eligibility and preferences before SMTP submission. The test verifies one shared notice, one suppressed personal notice and two payment confirmations. The editor uses a virtual authenticator. The payment events are synthetic.

The account screen pass adds a compact dashboard, desktop navigation, a dedicated photo layout for the direct note and language names in preferences. Chromium captures dashboard, plans, billing, timeline, note and alerts at 390 and 1440 and checks horizontal fit at 320, 390, 768, 1024 and 1440. A billing link colour regression found during screenshot review has a computed-style check. Fixtures use synthetic solids. The partial shell omits unavailable destinations, the dashboard uses a generic heading, and the timeline lacks replies and video. Mobile, desktop and translated layouts still need full visual and accessibility review.

Migration 0005 and the worker add a five-minute journal check and a Zurich daily settlement comparison for the local provider. Editor rechecks are audited. Reports group accepted bookings by event day, include refunds and open issues and rebuild earlier days for late events. Integration tests race refreshes, deduplicate callbacks and flag unmatched credits across a Zurich midnight. The simulation derives both views from the local journal. Independent merchant reports and live cancellation monitoring remain launch gates.

Migration 0006 adds prepaid gift terms and claimed beneficiary coverage. The PostgreSQL suite in tests/integration/gifts.test.ts exercises all prices, racing claims, replacement, payment replay, a leap-day term, Zurich scheduling, expired and late redemption and personal delivery suppression. The invitation job contains identifiers only. Link verification uses a digest, and the worker derives the link using the server secret. Keep the web, worker and operator configuration consistent. Changing this secret requires replacement of outstanding links.

The local G1–G3 journey is in tests/browser/giving.spec.ts. A payer chooses a second animal, gives six prepaid months, downloads a PNG, replaces the personal link and sees the claim status. Another browser opens the invitation, signs in, explicitly accepts and reads a protected post. The buyer is denied that timeline and the recipient is denied the order. The public path carries an order UUID. JavaScript submits the fragment secret in a same-origin form, then the server uses a short-lived HTTP-only cookie. A verified editor sees outstanding delivery and expiry dates. Scheduled Mailpit acceptance is tested separately. The gift, buyer, claim, retry and funds screens have width checks and synthetic screenshots. Cleared photography, installed-device sharing, print output and accessibility review remain outstanding.

Migration 0007 introduces private cases and per-agreement follow-up records. The G4 PostgreSQL test covers concurrent stops, two methods, one scheduled gift, queued suppression, paid history, a provider outage and replay, and a late debit. The local worker records simulated cancellation confirmations through the existing provider journal. No real cancellation or personal message is sent.

The G4 editor journey continues with Elio after the catalogue checks, leaving the other two profiles for the withdrawal test. A scheduled prepaid gift and two monthly sponsors are present. A wrong identifier leaves the listing intact. A verified stop hides it, the simulated TWINT outage appears on the staff dashboard and retry brings both agreements to confirmed cancellation. The editor records five synthetic outcomes and the test checks duplicate rejection and preserved sponsor access. The [operator guide](../README.md) describes the local drill.

Migration 0008 adds versioned memorial drafts and a single immutable release per animal. The verified editor must explicitly review the public audience, source, photo rights, language decisions and completed case. The tests/browser/editor.spec.ts journey introduces a dispute during preview, rejects release before and after case resolution until re-review, checks replay and the single audit record, and verifies the archive, public photo, English alt text and Greek fallback. It also checks denial of public access to the previous profile and preview media, supporter access to the earlier private post and the absence of the internal life-status flag in billing and gift responses. Captures use a synthetic flat colour at 390 and 1440 with fit checks at 320, 768 and 1024. The news archive currently contains memorials only. Published corrections, physical-device review, real merchant cancellation and external alerting remain open. No real people were contacted.

Migration 0009 adds private questions and message history. The account index and per-cat pages use the authenticated asker. A new question needs current coverage or grace, including eligible gift coverage. Existing conversations remain accessible to their owner after expiry. Open threads allow follow-ups and closed threads are read-only. PostgreSQL tests cover duplicate submissions, expiry, closure and same-cat isolation. Browser journeys exercise a gift recipient and a second sponsor attempting direct reads and writes.

Migration 0010 adds protected answer reviews. The inbox prioritises unanswered questions. The editor confirms the recipient and exact text. Sending checks the version, recipient account, email and editor again, records one message and audits the operation. Tests in tests/browser/editor.spec.ts cover review invalidation on a new question, no draft visibility, repeated confirmation, protected inbox routes and read-only closure. Synthetic captures of the thread and inbox at 390 and 1440 complement fit checks at 320, 768 and 1024.

Migration 0011 adds a separate reply preference enabled by default. The staff send transaction records one notice or suppression per answer. Dispatch checks the verified recipient, preference, language and private stop again. The email contains a generic subject and an opaque sign-in link. A signed-in owner returns to the exact message. Essential payment notices are independent. Staff can see the handoff status in the thread.

The S2/S3 Chromium journey exercises duplicate confirmation, one English Mailpit message after a language change, sign-in return, denial for another sponsor and two muted replies that remain readable in the account. PostgreSQL tests simulate incorrect recipients, opt-out, a permanent SMTP rejection and an ambiguous disconnect. Mailpit acceptance provides no evidence of delivery beyond the local server. Production bounce handling remains open.

Local S2/S3 verification passed 7 unit, 15 integration and 16 browser tests. The WebKit favourites test now waits for logout to finish before checking direct access. Chromium covered the staff passkey journey and both engines covered gift recipient isolation. Design verification, type and lint checks, app and worker builds, repeat migration, six-profile restore and Docker build passed. Physical device and screen reader checks remain open.

Migration 0012 and worker/video.ts support one short private clip per shared or personal update. FFmpeg runs in the worker with input, output, thread and time limits. It checks the original checksum and generates private WebM playback and a WebP poster. The editor must review the processed draft with timed German captions, rights and alt text. The media route rechecks the publication on poster, caption and video requests including seeks. The viewer has a transcript and retry control. Large resumable uploads and physical phone playback remain open. See README for the local FFmpeg dependency.

The S1 Chromium test in tests/browser/editor.spec.ts replaces invalid media, publishes shared and personal synthetic clips through review, checks source metadata removal, byte ranges, captions, seeking, denial after coverage changes and logout, then recovers from interrupted playback. The unavailable viewer has a retry action alongside the transcript. Checked widths 320, 390, 768, 1024 and 1440 with synthetic colour bars. tests/unit/captions.test.ts covers cue boundaries and plain text escaping.

Migration 0013 indexes both feeds by publication time and UUID. The dashboard and timeline each fetch up to six allowed rows, display five and use the extra row to decide whether another page exists. Each query validates the boundary and records against the same viewer and animal. The cat switcher lists current coverage. The per-page shortcuts point to the newest visible video and personal entry on that page.

S1 local verification passed 8 unit, 15 integration and 16 browser tests. In tests/browser/giving.spec.ts Chromium and WebKit exercise empty feeds, equal timestamps, a new publication between pages, backward navigation, refresh, malformed and inaccessible boundaries and narrow Greek layouts. Reviewed the timeline and dashboard captures at 390 and 1440. The video journey runs in Chromium with a virtual editor authenticator. Design checks, strict checking, lint, repeat migration, six-profile database restore and production and Docker builds passed.

Migration 0014 enables signed-in one-time contributions alongside guest donations. Account history and /mein-bereich/wirkung use accepted CHF entries and provider dates in Europe/Zurich. The default is month to date. Custom ranges include both dates. A refund may produce a negative period. tests/integration/payments.test.ts checks payer and guest isolation, partial refunds, duplicate and rejected refunds, and a summer-time midnight boundary.

Migration 0015 adds staff-written public stories. Each save creates a linked revision with a fresh version. Review checks source, rights, target, changes, public audience and languages. Preview and public pages share Story.svelte. The published_stories view exposes only the latest release per entry. The impact page links the newest release independently of the selected dates and contributions. The public archive includes dated stories and memorials. Publication sends no email.

Migration 0016 keeps released campaigns visible on /aktionen and /aktionen/[slug] after checkout closes. Existing open campaigns and those with prior orders are treated as released. New campaigns become visible on first opening. A story may be linked to a released campaign in the editor. Its target is checked again on publication. Campaign totals cover the entire campaign across payers and guests. The account period applies only to the payer's own ledger. Campaign checkout stays on the page below results. Cleared imagery comes from a released report when available. There is no separate campaign administration workflow yet.

S4 tests in tests/browser/giving.spec.ts and tests/browser/editor.spec.ts cover signed and guest checkout, pending and refunded payments, date filters, an empty range, publication review and replay, draft exclusion, language fallback, impact and report links, and closed checkout. PostgreSQL tests cover signed amounts, payer isolation, payments across midnight, duplicate references, unpublished campaigns and late settlements. Synthetic images stand in for cleared photography.

Local S4 verification passed 8 unit tests, 17 PostgreSQL and service integration tests and 18 browser tests. Chromium covered the verified editor and both engines covered payments and closed campaigns. A transient WebKit connection failure during the favourites test cleared on a full fresh run. Checked impact, campaign, story and editor at 320, 390, 768, 1024 and 1440 CSS pixels and reviewed both reference widths. Design checks, lint, type checks, production builds, repeat migration, six-profile restore and Docker build passed. Physical device and assistive checks remain open.

Migration 0017 lists started coverage in account_animals for account navigation, including expired terms with empty history. The overview, switcher and plan cards combine coverage per animal. Agreement rows read their own paid window. Gift recipients see their gift dates separately. may_read_update still checks each post and attachment. The S5 database fixture in tests/integration/gifts.test.ts spans a gift, an overlapping month, a gap and a later month with Zurich daylight saving boundaries.

The S5 browser journey in tests/browser/giving.spec.ts buys monthly sponsorships for both Lunas with the gift recipient's account. It checks full access after one term ends, then moves the synthetic gift into the past and verifies both periods, hidden gap and later posts, protected pagination, continued access to the other cat and existing private conversation. Both Chromium and WebKit passed. Plans were checked at five widths with captures at 390 and 1440.

Migration 0018 adds the stop type and provider confirmation timestamp and queues any older pending cancellations. Billing requires the payer to confirm a cancellation or debit authorisation revocation for one agreement. Either closes unpaid grace and prevents further renewals immediately. Paid periods are retained. The worker records a simulated provider acknowledgement separately. A verified editor can inspect pending stops and retry failed jobs in contributions. A late debit goes to manual review and cannot restart the agreement. An out-of-order provider stop before the first payment prevents activation.

The local S5 and D4 checks cover both methods, overlapping paid periods, stopped agreements, a different active agreement, duplicate requests, queued mail suppression, a provider outage and an audited retry. The Chromium editor journey checks direct photos, thumbnail ranges, video, captions and posters on expiry and the seven-day grace deadline. The supporter journey checks owner-only controls and confirmation on the order, recovery and billing pages. Existing personal notes and threads retain their own recipient rules.

Local verification passed 8 unit tests, 21 PostgreSQL and service integration tests and 18 browser tests. Chromium and WebKit exercised the payer and gift journeys. The verified editor used Chromium with virtual passkeys. Billing and Greek keyboard confirmation were checked at 320, 390, 768, 1024 and 1440 CSS pixels with capture review at 390 and 1440. Design checks, lint, type checks, production builds, repeat migration, six-profile restore and Docker build passed. Physical device, assistive technology and live provider checks remain open.

Migration 0019 stores the exact due instant on renewal notices, enforces one record per agreement and due instant, and indexes upcoming active mandates. The worker atomically queues notice and job in a configurable window. The local default is 72 elapsed hours. Delivery locks the mandate before claiming the notice and rechecks the verified payer, current language, paid order, future due instant, absence of failure, stop events and private life status. Optional preferences do not disable essential reminders. Queued stops suppress reminders and interrupted SMTP handoffs are never automatically resent.

D4 worker verification passed 8 unit tests, 23 service and database tests and 6 giving browser tests. Both Chromium and WebKit checked the advance window, repeated scans, one Mailpit message and authenticated billing. Integration tests cover overlapping scans, distinct dates, Greek delivery after preference changes, stale jobs, ambiguous SMTP, payer stops, provider stops and private life status.

Verified payment cases now show each advance notice’s scheduled payment date, queue time and delivery state. Only the editor can see the history. The giving journey queues a second reminder after payment recovery, cancels before delivery, and separately revokes one of two agreements. It checks suppression before and after the worker runs and verifies the other agreement’s short reference in Mailpit. The Chromium editor journey checks the transition from queued to suppressed on a private stop. Reviewed the case at 390 and 1440 with layout checks at 320, 768 and 1024. The local editor shell and simulated provider references differ from the study.

D4 milestone verification passed 8 unit, 23 integration and 18 browser tests, including WebKit and Chromium billing refresh after recovery. WebKit initially returned 400 on refresh. The recovery link now opens billing with a fresh GET and the test checks GET and 200 on reload. Design validation, formatting, lint, type checks, production build, repeat migration and isolated six-profile restore passed. A missing Docker cache snapshot cleared on a clean build and the subsequent incremental image build passed. Physical device and assistive checks remain open.

D6 checkout and settlement recheck the campaign deadline against the database clock after acquiring the campaign lock. The local adapter accepts partial campaign refunds in rappen with an explicit reference. Tests cover a queued checkout across the deadline, late settlement, duplicate and excessive refunds and full reversal in parts.

Migration 0020 adds immutable campaign revisions, publication and closure state and the campaign version on new orders. /admin/aktionen links to the fundraiser editor. Save, review, preview, publication and early closure use the verified editor session with revision checks and audited writes. Photos are optional. Private source notes and draft files stay out of public results. The final day is inclusive in Zurich. Reaching the target leaves checkout open. Early closure is final. Old forms are rejected, and an older order settling against changed terms requires review. Gross, returned and net CHF figures are derived from accepted ledger entries. The operator simulator records refunds only.

D6 verification passed 8 unit, 24 integration and 18 browser tests. Chromium with a virtual passkey covered invalid terms, private photos, stale approvals, English and Greek fallback, Zurich summer-time cutoff, checkout across a revision change, manual closure, late payment review, refund replay and the net balance returning to zero. WebKit and Chromium checked guest settlement and closed campaign access. Compared the editor and public screens at 390 and 1440 and checked fit at 320, 768 and 1024. Captures use a synthetic image. The editor uses a separate confirmed close action in place of the study’s status select. Design checks, lint, type checks, production and Docker builds, repeat migration and isolated six-profile restore passed. Physical device, assistive technology and merchant verification remain open.

Migration 0021 protects profile publications and records the restoration source separately from the live predecessor. Verified editors can inspect the newest releases first under /admin/verlauf and filter by animal. Restoring a historical version copies content and the original staged asset while resetting rights and review. A stale base, another animal, an existing draft or a private stop blocks the operation. Fresh approval is bound to the new draft version. Tests restore Milo after a new edit, check stale approval, replay, privacy, the public result and the audit chain.

Migration 0022 adds an append-only transition log for update and reply notifications. Existing records keep their known state with an unknown transition time. /admin/verlauf shows published updates, staff answers and memorial releases read-only. The detail separates publication approval from SMTP acceptance and suppression. It links to the private inbox without copying conversation text or recipient addresses. Integration tests exercise failed and uncertain SMTP handoff, replay, suppression and rejection of log edits. The editor journey checks queued, sending, accepted and suppressed notices across a real Mailpit drain.

Migration 0023 extends /admin/verlauf to stories and campaigns. The detail compares fields with the previous publication, skipping intervening drafts. Restoring copies editorial material into a new draft and retains current campaign terms. The editor browser journey covers a changed story through fresh approval and republication, a campaign with a settled donation and a changed target, closure, blocked restoration and refunds. The local development database had recorded a shorter version of 0022. After matching its hash, we applied the missing suffix transactionally. All three hashes now match. Repeat migration and the disposable database restore passed. Fresh installations use the complete migrations directly.

V4 verification passed locally with design validation, formatting, type checks, lint, 8 unit tests, 24 integration tests, the production build, Docker image and 18 browser cases. The editor uses a Chromium virtual authenticator. Chromium and WebKit cover the supporter regression journeys. Reviewed the history captures at 390 and 1440 pixels. The shared navigation and full delivery labels differ from the study. Physical devices, production email and assistive technology remain unverified.

## W1 public association pages

The shared shell provides a keyboard-accessible menu, desktop destinations and a four-item phone dock. A language switch keeps the route, query and fragment. The home page links the two locations when no featured photos exist. About, work, both locations, help, news and contact use four local catalogues. Contact rechecks the reviewed fields and consumes a ten-minute proof once before Mailpit handoff. No external recipients are enabled. tests/browser/association.spec.ts covers both browser engines, all languages, the help routes, changed and replayed contact submissions and 320, 390, 768, 1024 and 1440 widths. Reviewed the eight German screen captures at both reference sizes. The original W1 illustrations were temporary. See the visual audit below for the approved photographs. Confirm local names, contact details, wording and translations before release.

Migration 0024 records page revisions and approval per section. /admin/seiten/[section] provides a guided local chat for exact wording, with one active draft per section. The five independent targets are verein, arbeit, helfen, aktuelles and kontakt. Review covers all languages and public visibility. Source edits clear dependent translations. Only confirmed versions enter published_pages. The news and contact previews render the editable introduction. Their live archive and submission controls stay separate. This does not implement a general AI assistant or edit location pages. The editor journey exercises simultaneous drafts, discard, stale review, cross-page attempts, anonymous denial, duplicate publication, immutable releases, German fallback in Greek and replacement translations. The story and protected update journeys remain independent.

W1 passed design validation, formatting, strict checks, lint, 8 unit, 24 integration and 24 browser cases, production and Docker builds, repeat migration and isolated six-profile restore. The W1 editor step reuses the authenticated Chromium journey to stay within the local login rate limit. Public cases run on Chromium and WebKit. Physical devices, assistive technology, cleared photos, live delivery and human language review remain open.

## W2 installation

The shared manifest uses /launch and the transparent heart and cats in standard 192 and 512 px sizes, a separate 512 px maskable icon and a 180 px Apple touch icon. The menu exposes localised installation guidance with native disclosures and a browser fallback. The page recognises standalone mode. Reviewed 390 and 1440 captures against install, using the existing illustrative postcard in place of uncleared photography and omitting the prototype role simulator. Chromium and WebKit pass the installation and association checks, including keyboard, Greek, landscape, enlarged type and simulated installed mode. The Chromium manifest parser and PNG checks passed.

/launch now uses a private, uncached redirect. It checks the current session on every request. Pending staff receive a localised passkey challenge, and verified staff open the guided page chat. The eight-hour navigation cookie binds an allowlisted section and writing language to the verified session. The public switch loads the target from the server. Submitted drafts remain in PostgreSQL. Unsubmitted text and attachments still need W3 and W5. The editor journey covers the chat round trip, stale elevation, revoked credentials and expired sessions. Public and member tests cover all languages, invalid hints and an explicit destination. WebKit locale tests use real navigation because injected cookies retained earlier values.

The transparent icon update adds 16, 32 and 48 px favicons and regenerates the four mobile and desktop PNGs with alpha. Compared them on cream, mint and charcoal in desktop Chromium and mobile WebKit emulation. The icon generator now crops the heart and cats from the original transparent artwork for all seven sizes and variants. Only the website header keeps the lettering. Recheck native launcher backgrounds on physical devices. The earlier Android install below predates the alpha change.

Tested a fresh disposable Android API 37 emulator with Chrome over local loopback. Chrome parsed the manifest without installability errors and offered Install. Added the icon, inspected the branding, opened the English public home in standalone mode and confirmed the installation screen recognised that mode. No physical iPhone or Android hardware verified.

At W2 the production service worker handled only a same-origin GET navigation to /launch. On network failure it returns a content-free, no-store 503 in the browser language with a retry link. It writes no Cache Storage entries. Tested the installed Android emulator icon with the loopback connection disconnected, inspected the offline screen, restored the connection and retried into the localised public home. Chromium and WebKit repeat the offline and retry test. Verified editor routing with virtual credentials in Chromium, separately from the Android installation. W2 passed design checks, format, type checks, lint, 8 unit tests, 24 integration tests, 34 browser cases, production and Docker builds, repeat migrations and an isolated six-profile restore. The first slice’s remote WebKit job timed out waiting for the contact edit button. Its rerun passed contact but refreshed a second browser before the favourite removal was visible. The following two commits passed CI. Browser tests now check the contact response, preview text and removal result before continuing. Four repetitions per browser passed in separate disposable databases and the full 34-case suite passed again. Keep the existing login and contact rate limits when repeating tests.

## W3 mobile publishing

Migration 0025 allows one photo and one protected video per update. It preserves pending worker checksums. The guided chat links to the searchable private task list. Check the name, place and identifier. Inactive candidates cannot be selected. The mobile form supports camera and library input, independent replacement and removal, viewport adjustment and separate video descriptions. Approval covers both attachments, language decisions and the current audience. No empty audience can be published. The Chromium editor journey checks the two Lunas, reduced viewport, rejected video replacement alongside a retained photo, English and Greek previews, sponsor playback and replay with one audit and one notice per opted-in recipient. Synthetic file selection is not physical camera evidence.

The installed Android 37 emulator check used a disposable Chrome profile, localhost reverse forwarding and a synthetic editor session established through desktop virtual WebAuthn. A temporary CDP harness selected the installed standalone window, opened /launch, used touch focus with the virtual keyboard enabled and ran both publication paths from videoJourney. The disabled offline button retained the combined selection until connectivity returned. The failed clip replacement, two previews, explicit publish, request replay and independent sponsor checks passed. The committed browser test runs the repeatable viewport version. Repeat on physical devices with native file pickers and passkeys.

The first W3 CI run observed English on the final Greek WebKit launch despite correct redirect checks. Cold starts now use a fresh window in the same context for each of the four languages and a separate request context for the malformed cookie. Five consecutive local repetitions passed on each engine. This isolates the test inputs. The original timing issue has no confirmed root cause.

## Admin writing assistance

Migration 0026 records request metadata and tokens. The verified page chat can request a short introduction from OpenAI using only separately submitted public notes, section and language. One strict Responses function invokes a private in-memory MCP tool. Human acceptance changes the current field only. The SDK and tool have synthetic unit coverage. The browser test exercises a provider failure, successful suggestion, explicit replacement, accounting and continued manual publishing. The API key passed a read-only model check. One approved billable synthetic generation succeeded through the actual SDK and MCP tool with gpt-4.1-mini, 140 input tokens and 80 output tokens. No real content was submitted. Local checks included repeat migrations, isolated restore and a scan of the built output for both operator keys.

## Staging infrastructure

The operator created kh-staging-dependencies under Katzenherz → staging. The scoped Coolify connection started the service and verified the original Compose file, inline Garage configuration, three dedicated data volumes, independent database and RPC secrets, no public domains or published ports and no connection to the shared server network. Coolify also attaches its service-specific network. Production was unchanged.

PostgreSQL 17 accepted an authenticated query. Mailpit answered the SMTP greeting and HTTP health check without sending mail. Garage 2.1.0 uses a single node, layout version 1 and 1 GB of assigned capacity, matching the local proof. Each of kh-staged, kh-private and kh-public has website access disabled and one distinct read/write key without owner access. Six S3 credential entries are stored at staging environment scope. Each bucket passed a signed synthetic write, read, delete and absence check. All six cross-bucket reads returned 403.

The original three-service configuration was restored and restarted. All three containers reported healthy, all buckets were empty and all assignments persisted. The temporary Unix socket, setup configuration, service-level setup variables and two disabled probes were removed from the configuration. Coolify still lists an exited, excluded setup entry. The scoped interface does not expose removal of individual child records. See the [operator guide](../README.md#updating-the-existing-stage) for future deployments.

### Staging deployment and verification

The current staging release is `d2ab1a5`. The private archive matched the release digest and GitHub checks passed. The one-shot migration reported 32 migrations without reseeding. Removed the job and temporary build links. Web and worker reported healthy. HTTPS, the access gate and health checks passed.

Desktop Chromium (1440 × 960) and mobile WebKit emulation (390 × 844) displayed the full transparent website logo. The manifest, logo and seven icon files matched the repository byte for byte. Inspected the heart and cats on contrasting backgrounds and verified the manifest in Chromium. Native launcher rendering on physical phones remains open.

The initial deployment used commit `10cb1ed` on [the gated staging site](https://katzenherz-staging.moonwitch.art/de). The private Actions archive passed digest verification. The domainless kh-staging-image builder is stopped and the temporary download links were removed. The kh-staging-runtime service runs web and worker from the same server-local image on the dependency network. Both reported healthy after builder shutdown. Coolify retains the exited migration entry.

The one-shot owner job applied 28 migrations and loaded six synthetic profiles. Web and worker use the restricted kh_runtime login. Migration secrets were removed from the runtime service. The worker completed probe, sync and settlement without recorded failures. HTTP redirected to trusted HTTPS, /healthz returned 200 and the staging gate returned 401 without credentials. Email stays inside Mailpit. Live checkout, external mail and real AI were left disabled on staging.

At 390 × 844 Chromium and WebKit each signed in via a synthetic Mailpit code, persisted a favourite through reload, received 403 on an editor page, signed out and returned to login from a protected page. WebKit passed on retry after waiting for the favourite to render before reloading. Revoked the interrupted session and confirmed zero remaining sessions. Removed the temporary database probe. Local checks, lint, build and all 34 browser tests passed. CI passed for the deployed commit. No production changes. Staging backup and restore checks were explicitly deferred.

## W4 shared devices

Migration 0027 invalidates sessions on staff grant changes, including reactivation. Session removal cascades to editor verification, challenges and enrolment grants. The local operator can revoke sessions or suspend the synthetic staff account. Sign-out deletes the session and clears invitation, guest donation and chat cookies. The staff integration test, operator suspension, two-key journey, build, type, lint and unit checks passed.

The W4 browser guard compares an opaque session and role stamp against /api/session. It conceals private pages on pagehide, pauses video and checks again on visibility, focus, reconnection, service worker changes and cross-tab session changes. History traversal reloads authenticated documents. Foreground polling runs every 15 seconds. The login screen supports ending one session or all sessions. The logout flow prompts before clearing editor-scoped IndexedDB drafts. Unavailable storage offers an explicit warning. Other open forms can lose unsaved changes on logout.

Chromium virtual WebAuthn covers suspension, grant restoration, cancellation and discard, cross-tab logout, Back, saved admin links, cookie replay, stale actions and a separately authenticated supporter using the same browser. Chromium and WebKit cover email-only expiry and supporter sessions. The offline lock and recovery check passed twice on each engine. Local verification passed with 10 unit, 25 integration and 34 browser tests, repeat migration, isolated database restore, design checks and Docker build. After CI reported an interrupted timeline reload and a missing post after gift claim, authenticated history reloads now follow the router’s Back and Forward lifecycle. Timeline cursors use document links. The active-session Back test checks for a fresh server document. Both affected journeys and the full local browser suite passed after the change. A subsequent WebKit catalogue check returned unfiltered results. Catalogue controls now use initial defaults keyed by submitted filters so hydration preserves early input and browser history restores the selected age. The test verifies the URL and results and passed six times per engine. The W4 checks use browser automation. Repeat on installed physical devices, including app-switcher snapshots, before rollout.

## Approved design audit

The operator approved the specific photographs in the approved screens for application and public use. `node ops/assets/public-photos.mjs` regenerates the selected eight WebPs without source metadata. Keep the remaining archive outside the public directory. Published records continue to supply their own photos.

Reviewed the eight handoff references, the [review index](design/screens/review.html), every [mapped prototype](design/screen-map.md) and 92 reference PNGs. Use stack.html (Direction I) for the gallery. The design check reports 219 tokens, 41 contrast pairs, 51 component contracts and 46 screens.

- f9bcbee and d8f4230 updated navigation, typography, home and association layouts and photography.
- c3558c1 and 20787c5 updated the gallery, profile, supporter and editorial navigation.
- 8e653ff updated giving, stories, conversations, the unavailable page and menu focus. c0a749a and 9fafeed added author-scoped draft previews, review links and populated task rows.

Local strict checks, formatting, lint, production build and all 34 Chromium and WebKit cases passed. Chromium decoded all 172 comparison images.

To repeat the comparison with isolated services running, use the Node version pinned in `.node-version` and run these commands from the repository root.

```sh
node docs/design/build-design.mjs --check
pnpm build
KH_VISUAL=1 pnpm e2e
node ops/checks/visual-review.mjs
```

Open `.local/visual-review/index.html` locally. Keep this ignored folder private because the disposable test records include invitation links. It pairs all 46 screens at 1440 × 960 and 390 × 844 with their approved images. Screenshots document specific states and do not establish full visual or accessibility acceptance.

## Photo rail, dashboard and editor task chat

- caec7b5 adds a primary photo and up to two ordered additional photos to the existing profile revision. Extra images carry German alternative text. Editor previews use author-owned assets. Each published photo URL is checked against the current listed revision. Browser tests cover the three approved images, switching, private preview denial and withdrawal.
- d06e3ad scopes dashboard updates and cursors to one authorised cat. The initial selection follows the account order with active cats first. The selector keeps locations visible for duplicate names. The browser suite verifies reload, pagination, wrong-animal cursors and unavailable IDs.
- 7dfcd1f adds the general task chat for supporter update drafts, author-only notes and optional writing help. Apply migration 0028 before rolling out the web app. Verified launch defaults to /admin and still honours the guided page chat hint. The five most recent drafts are accessible directly. Older drafts can be opened through the full list. Existing review, audience confirmation and final publication remain separate.

618b82f verifies switching between two drafts for the same animal, retaining separate notes and resetting saved camera inputs. Both local migration runs, 11 unit tests, 25 integration tests and 34 Chromium and WebKit cases passed.

Compared profile, dashboard and admin against the approved desktop and phone images and prototypes. The captures use disposable data and vary in names, amounts, story length and task counts. Chat writing requests use the local provider substitute during tests. Suggestions appear after validation. Token streaming and crash recovery for unsent text remain open. See the [operator guide](../README.md) for controls.

## W5 offline editor capture and recovery

- 2181a65 and 2335aa6 add enrolled-device capture, neutral offline reopen, verified recovery and explicit discard. Visit the localised /admin/offline online with a verified passkey first. A disconnected reopen offers new capture and a pending count only. Saved notes and attachments live in versioned IndexedDB. A local device owner can access browser storage. Keep originals and use a trusted browser.
- 114fe60 adds migration 0029, signed direct Garage parts, integrity checks and cleanup. ffbcd45 resumes from confirmed parts and creates one private supporter update per completed transfer. Editing after transfer starts uses a new identity. Existing server revisions cannot be overwritten. The worker releases completed temporary bytes and expires abandoned transfers after seven days.
- b569009 makes replacement atomic and rejects stale writes after an account switch, concurrent edit or discard. Chromium and WebKit cover storage isolation and tab closure. Private WebKit may require the bounded ArrayBuffer fallback for Blobs, up to 16 MiB total.
- Chromium virtual WebAuthn covers the enrolled offline shell, quota warning, recovery, cancellation and explicit discard. The end-to-end case saves a note, photo and two-part MP4 offline, closes and reopens, reconnects, interrupts part two, reloads and sends only that part again. Local Garage, PostgreSQL and FFmpeg produce one unpublished draft even after completion replay. The API denies a visitor, a stale stamp and conflicting device or content.
- Compared the interrupted queue with the approved offline prototype and images at 1440 × 960 and 390 × 844. Progress reflects the actual file sizes. Additional fit checks cover 320, 768 and 1024 px. Both migrations, build, type checks, lint, 11 unit, 26 integration and 34 browser cases passed locally. The design baseline remains 219 tokens, 41 contrast pairs, 51 components and 46 screens.

See the [local guide](../README.md#offline-editor-capture) for setup and limits. Resume and video status checks are manual. No disconnected browsing of saved work, background publication or remote wipe. This session did not deploy or test on physical phones.

## Settings and Instagram review

- 050f0f3 adds member display name and website language with migration 0030. The dashboard links to account settings. Chromium and WebKit verify validation, a switch to Greek, persistence across two sessions, separation from another account and Back after sign-out.
- 83b18f2 and 6acb090 add migration 0031 and local import review. The synthetic feed exercises activation cutoff, paginated retry, deduplication, carousel order, Reel processing, aliases, conflict resolution, manual upload navigation and simulated reconnect. Chromium virtual WebAuthn verifies a private draft, a carousel split between two animals and audiences, a playable private Reel, duplicate rejection and dismissal. Imported public story photos require a rights and alt text save before review. No automatic publication or notification.
- Compared settings and imports against site.html and both approved sizes. Checked horizontal fit at 320, 390, 768, 1024 and 1440 px. The UI shows synthetic account details, live queue counts, actual profile IDs, working navigation and an extra split control. All 184 images decoded in the paired gallery. Design baseline, production build, strict checks, lint, repeat migrations and seed, 11 unit, 28 integration and 34 browser cases passed locally.

Two hosted WebKit runs failed at different steps in contact, settings and gift acceptance. The tests now wait for Svelte hydration before editing those forms and check the settings error response, chosen animal and gift claim redirect. All 34 cases passed again locally.

See [operator notes](../README.md#instagram-review-with-local-examples). The fixture connection is local only. No live Meta access, device run or staging rollout in this session.

## Resume here

Verify W5 on physical devices and isolated staging when its HTTPS Garage upload origin and CORS are available. With authorised access verify the association account and implement live Instagram login, worker polling, token renewal and separate remote media retries. Keep manual upload available. Staging is running with disposable data only. Revisit backups and recovery when the operator provides a separate destination. Repeat W2 on physical iPhone and Android devices when available. Live scheduling, independent merchant evidence and production notice timing remain open. See the register below for earlier gaps.


1. **F4 implemented locally.** The updated [operator guide](../README.md) covers the supervised first key, second-key permission from a freshly verified session, sign-out and recovery. Migration 0001 adds credential, challenge, authorisation, audit and throttle records. The Chromium CDP test in tests/browser/editor.spec.ts exercises two independent virtual authenticators, OTP-only denial, rotation, cross-session replay, revocation and backup login. WebKit runs the OTP-only denial and supporter tests. Test installed physical devices and supervised recovery before rollout.
2. **Ticket 4, D2/V4/D8.** Migration 0002 adds assets, versioned drafts and immutable publication records. The Chromium phone viewport test exercises the editor through publication, cross-context favourites, isolation and withdrawal. It rejects invalid media, anonymous preview ranges, missing permissions and stale approval. Repeated publication returns one audited revision. The editor can write de-CH, en and el versions or explicitly approve a labelled German fallback for each. The browser test checks English story and alt text and Greek fallback. The same approval covers feature ordering for the gallery and home. The bounded still-photo path runs in the web process. Large media, orphan collection, direct multipart and worker processing remain outstanding.
3. Complete gallery pagination, the profile photo rail and remaining mobile destinations. Add remaining phase 2 routes and the rest of the [delivery phases](technical-implementation-plan.md). The pilot and all launch gates remain outstanding.

## Evidence and limits

- See the visual audit above for current screen coverage. The approved logo, font files and licences are in static. The catalogue tests cover 0–3 cards, arrows, keyboard, horizontal drag and profile taps. Checkout still uses the local payment simulation.
- Frozen install, strict check, formatting, lint, web and worker production builds and local Docker image build exercised. Hosted CI passed the initial three commits. The translation commit timed out during WebKit sign-in. The latest browser helper checks the OTP request and waits for a new Mailpit message. Worker handles probes and local notices. SMTP acceptance and uncertain submissions are recorded separately. No recurring work, lease renewal, operational alerts or production delivery.
- Fresh local PostgreSQL 17 migration, repeat migration and repeat seed passed. Local dump restored to a new disposable database with six matching profile rows. Garage 2.1.0 uses three private buckets with separate application credentials. Cross-bucket writes are denied. Real put, get and byte range passed. Test multipart, proxy and matched object restore before staging. Synthetic campaign and payment fixtures run in disposable databases.
- tests/unit covers locale-independent catalogue ordering, configuration, local Instagram input and fixed monthly validation. The handoff supersedes older variable-price proof examples. Both method names accept exactly 1500 rappen and reject 1499 and 1501 in the validator. Only the isolated local payment simulator is available. Association account owner must verify both recurring methods in authorised sandboxes, eligibility, costs, settlement and cancellation. Meta account approval and real import tests pending. No AI connection.
- tests/integration covers Garage and job races, lease reclaim and retry exhaustion. tests/browser uses adapter-node, Better Auth, PostgreSQL and Mailpit. Login and catalogue checked at 320, 390, 768, 1024 and 1440 CSS pixels with reduced motion, Greek at 320 and focus checks. WebKit focus is set explicitly. Review the other layouts, keyboard flow, screen readers and physical phones separately.
- W5 now exercises the actual offline shell and direct multipart recovery locally. See the W5 section above for browser coverage and remaining device checks.

## Screen register

Paths are relative to the locale. Queued rows have no implementation evidence. Their next step is to implement and test the linked screen-map contract in phase order.

| ID | Route | State and evidence | Next action |
|---|---|---|---|
| home | / | Local · W1 mission, team and location links | Verify final editorial copy |
| stack | /katzen | Partial · D1/D8 browser | Complete pagination and recheck filtering across pages |
| profile | /katzen/[id] | Partial · D1 browser | Add public news |
| checkout | /patenschaft/[animalId] | Partial · D3 browser | Verify sandbox handoff |
| about | /verein | Local · W1 Chromium and WebKit | Confirm team copy |
| work | /arbeit | Local · W1 Chromium and WebKit | Review location copy |
| crete | /arbeit/chania | Local · W1 Chromium and WebKit | Verify local listings |
| athens | /arbeit/peristeri | Local · W1 Chromium and WebKit | Verify local listings |
| help | /helfen | Local · W1 Chromium and WebKit | Test existing donor walkthrough |
| news | /aktuelles | Local · Dated stories and memorials | Add archive pagination |
| story | /aktuelles/[slug] | Local · Reviewed article and optional photo | Add withdrawal |
| memorial | /erinnerung/[slug] | Local · G4 reviewed publication | Add correction and withdrawal |
| contact | /kontakt | Local · W1 Chromium and WebKit | Verify real routing and privacy review |
| donate | /spenden | Partial · D5 browser | Add receipt delivery |
| campaign | /aktionen/[slug] | Local · D6 purpose, net results, closure, reports and refunds | Verify live provider evidence |
| gift | /schenken | Local · G1 card preview | Verify physical devices |
| login | /anmelden | Partial · F4/D8 browser | Test real-device recovery |
| claim | /einladung/[token] | Local · G2 explicit claim | Verify installed handoff |
| install | /installieren | Local · W2 menu and guidance | Verify real installations |
| missing | unmatched URL | Local · Branded 404 in both engines | Review translated copy |
| dashboard | /mein-bereich | Local · Animal switcher, protected feed and impact link | Personalise greeting when a display name is available |
| plans | /mein-bereich/patenschaften | Local · S5 combined access and per-term states | Verify physical devices |
| timeline | /mein-bereich/katzen/[animalId] | Local · S1 paginated shared and personal posts with video | Test long histories on devices |
| video | /mein-bereich/medien/[attachmentId] | Local · Protected playback, transcript and retry | Check physical phones |
| note | /mein-bereich/nachrichten/[entryId] | Partial · S1 direct-link isolation | Add private replies |
| questions | /mein-bereich/fragen/[animalId] | Local · S2 owner-only threads and sign-in return | Check assistive navigation |
| saved | /mein-bereich/favoriten | Partial · D8 browser | Complete card design and back-cache checks |
| impact | /mein-bereich/wirkung | Local · Payer periods, history, stories and campaign results | Check long histories |
| gifts | /mein-bereich/geschenke | Local · G1/G2 buyer controls | Check print devices |
| billing | /mein-bereich/zahlungen | Local · D4 independent stops, advance notices and provider acknowledgement | Confirm merchant timing |
| retry | /mein-bereich/zahlungen/[agreementId] | Local · S6 payer status and recovery | Verify merchant handoff |
| alerts | /mein-bereich/benachrichtigungen | Local · S3 independent settings, language and suppression | Test production bounces |
| settings | /mein-bereich/konto | Local · 0030 display name, website language, isolated saves and sign-out | Verify on installed phones |
| admin | /admin | Local · Task chat, notes, draft editor and page chat | Test physical keyboards and recovery |
| tasks | /admin/entwuerfe | Partial · W3 animal lookup, attachment counts and review | W5 checkpoints live in /admin/offline |
| imports | /admin/instagram | Local · V1/V2 review, correction, split and discard | Live Meta connection pending |
| animals | /admin/katzen | Partial · D2 browser | Add list thumbnails and history |
| edit | /admin/katzen/[animalId] | Partial · D2/V4 browser | Profile restore verified · Extend to video |
| pages | /admin/inhalte/[entryId] | Partial · Manual impact stories | Add site pages and gallery |
| inbox | /admin/posteingang/[threadId] | Local · S2 reviewed replies, delivery status and closure | Check longer histories |
| funds | /admin/beitraege | Local · D7 daily reports and pending stops | Verify independent provider files |
| cases | /admin/beitraege/[caseId] | Local · D4 reminder history, D7 recheck and stop retry | Verify merchant outage procedures |
| fundraiser | /admin/aktionen/[campaignId] | Local · D6 draft, language review, preview, publication and closure | Verify installed devices |
| farewell | /admin/gedenken/[animalId] | Local · G4 stop, retry, outreach and release | Verify operator handover |
| history | /admin/verlauf | Local · V4 editor journey and delivery history | Check installed devices and assistive navigation |
| offline | /admin/offline | Local · W5 capture, scoped recovery and resumable transfer | Test installed phones and staging |

## Backlog register

Queued items have no passing evidence. Use the acceptance example in the backlog as the next test.

| ID | Outcome | State, evidence and next step |
|---|---|---|
| F1 | Association can collect recurring payments | Partial · Fixed price unit test only. Obtain sandbox evidence |
| F2 | Volunteers can supply launch content | Partial · Synthetic profiles only. Clear and enter content |
| F3 | Supporters understand the journey | Partial · Prototype review only. Run user walkthrough |
| F4 | Users have appropriate access | Partial · Two virtual keys and revocation. Test physical devices |
| F5 | Team can deploy and recover | Partial · Local build and database restore. Rehearse object restore |
| D1 | Find the right animal | Partial · Filter unit and browser tests. Complete catalogue paging |
| D2 | Keep listings current | Partial · Publish and withdraw tested. Check payment conflicts |
| D3 | Sponsor a cat | Partial · Local PayPal and TWINT · Obtain merchant approval |
| D4 | Manage renewals | Local · Advance notices, deduplication, independent stops and outage drill · Verify live provider timing and delivery |
| D5 | Donate once | Partial · Guest and payer donations · Provider handoff pending |
| D6 | Run a campaign | Local · Editor management, deadline, refunds and late settlement review · Verify merchant reports |
| D7 | Resolve exceptions | Partial · Local daily comparison and manual recheck · Obtain independent provider files |
| D8 | Save favourites to an account | Partial · Browser journey passes. Published profile tested. Verify physical devices |
| G1 | Give a fixed-term sponsorship | Partial · One-time issuance, card download and local delivery tested · Verify real providers |
| G2 | Receive a gift privately | Partial · Atomic claim and replacement tested · Verify installed handoff |
| G3 | End a gift predictably | Partial · Exclusive Zurich end, history and staff list · Verify operator recovery |
| G4 | Handle a death sensitively | Local · Editor case, outage drill and separate memorial release · Verify merchant cancellations in staging |
| S1 | Follow sponsored cats | Local · Photos, clips, notes, pagination and direct media checks · Verify playback on physical devices |
| S2 | Ask privately | Local · Owner-only questions, reviewed staff replies, closure and authenticated email return · Check physical devices |
| S3 | Control email | Local · Update and answer controls, language, failure states and essential notices tested · Add production delivery feedback |
| S4 | Understand impact | Local · Payer periods, refunds, independent stories and campaign results · Verify assistive navigation |
| S5 | End access consistently | Local · Mixed terms, gaps, stopped mandates, two animals and media expiry · Check physical devices |
| S6 | Recover a failed renewal | Partial · First failure and paid history boundaries, payer recovery on both methods · Verify merchant handoff |
| V1 | Import Instagram posts | Local · Paginated sample sync and review. Verify authorised API |
| V2 | Match posts to animals and locations | Local · Name, aliases, location, ambiguity, split, correction and rejection |
| V3 | Maintain content through chat | Partial · Update task chat, guided public pages and opt-in writing help. Add profile tools and streamed proposals |
| V4 | Retain editorial control | Local · Profile, story and campaign restoration, fresh approval and mail history tested. Repeat with imported content when V1–V3 land |
| V5 | Serve four locales | Partial · W1 navigation and reviewed page fallback. Complete remaining forms, mail and translation review |
| V6 | Continue work during outages | Queued |
| W1 | Explore the association | Local · Four-language navigation, independent guided edits, preview and publication. Confirm content with the association |
| W2 | Install the website | Local · Android emulator installation, offline retry, role checks and chat return. Verify physical iPhone and Android sessions |
| W3 | Publish from a phone | Local · Installed Android emulator, combined media, audience and replay passed. Check physical capture and passkeys |
| W4 | Protect shared phones | Local · Revocation, expiry, logout and back navigation covered. Check installed physical devices |
| W5 | Capture offline and recover | Local · Scoped capture, recovery and direct multipart resume. Verify physical devices and staging |

# Implementation map for the 46 approved screens

[Compare captures](screens/review.html) · [Component contracts](components.md) · [Implementation sequence](developer-handoff.md)

Each ID matches the review anchor, PNG basename and prototype key. The [interactive library](library.html) links every row to its HTML and desktop and phone references. The route column proposes stable paths relative to /[locale]. Square brackets denote a route parameter. Preserve approved legacy redirects separately. Names and slugs alone never identify a protected record. Each row inherits shared state, accessibility and responsive rules.

Access terms describe server decisions. Public allows approved content only. Member requires an authenticated account. Sponsor requires specific coverage, including eligible gift recipients and eligible historical entries. Payer owns the agreement or transaction. Editor requires an active staff grant and verified passkey session. An offline shell may allow new local capture without exposing any staff data.

## Public discovery and giving

| ID | Route | Access | Composition | Required data and release check |
|---|---|---|---|---|
| home | / | Public | PublicShell, PostcardDeck, PhotoPrint, StoryTiles, Heading | Keep the interactive postcard deck and animated cat on the homepage. Follow the mission and catalogue action with both regional stories and the association appeal. |
| stack | /katzen | Public | GalleryTools, AnimalCard, Favourite, Dock | Discovery only. Include every eligible cat exactly once across automatically appended batches. Preserve filter query, order, loaded results, scroll and focus on return. |
| profile | /katzen/[id] | Public | PhotoRail, Favourite, Offer, Article | Facts, needs, story, public news and availability by ID. Closed, withdrawn and deceased records cannot enter payment. |
| checkout | /patenschaft/[animalId] | Public selection, member payment | SignIn, PaymentMethod, PaymentSummary, PaymentState, Choice, Sheet | Start at /patenschaft. Preserve the selected animal, amount and currency across sign-in. Validate availability, minimum amount and consent. Refresh during pending and confirm only once. |
| about | /verein | Public | StoryHero, Article | Team roles and locations. Preserve the contact route when pictures are unavailable. |
| work | /#arbeit | Public | StoryTiles, Article | Redirect the former work overview here. Link both published locations to their own stories. Preserve reading order when stacked. |
| crete | /arbeit/chania | Public | StoryHero, Article | Chania, Piroska, colonies and feeding. Only link eligible local cats and current campaigns. |
| athens | /arbeit/peristeri | Public | StoryHero, Article | Peristeri, Dora and care. Keep stable location distinct from legacy URL spelling. |
| help | /helfen | Public | StoryTiles, Offer, Disclosure | Link Spenden to #hilfe for all three ways to help. Show open projects at #aktionen. Show past reports at #ergebnisse. Redirect the former /aktionen overview and archive links here. Existing contributors reach contact before a second agreement. |
| news | /aktuelles | Public | StoryTiles, Feedback | Lead with current stories or label an archive-only collection. Append older stories and memorials on scroll. Show the total. Keep historic appeals in archive context and restricted previews private. |
| story | /aktuelles/[slug] | Public | StoryHero, Article, MediaViewer | Approved revision, byline, date and source. Display labelled German fallback for missing translation. |
| memorial | /erinnerung/[slug] | Public | StoryHero, Article | Only after release. Preserve private history, omit animal sponsorship actions and avoid automatic suggestions. |
| contact | /kontakt | Public | Field, Choice, Dialog, Feedback | Topic, email and message. Validate, preview and confirm submission. Do not collect payment credentials. Retain safe input on error. |
| donate | /spenden | Public | Donation, PaymentMethod, PaymentSummary, PaymentState | Show the featured open campaign or association. Offer account and guest checkout. Preserve the chosen beneficiary and currency. Confirm settlement once. |
| campaign | /aktionen/[slug] | Public | StoryHero, CampaignMeter, Donation | Purpose, target, closing date and net receipts. Revalidate open state at payment. Late settlement goes to review. |
| gift | /schenken | Member | GiftBuilder, GiftCard, PaymentMethod, PaymentSummary, PaymentState | Eligible cat, start, term, names, message and delivery. Preview dates and single payment. One settlement produces one card. |
| login | /anmelden | Public | SignIn, Field, Feedback | Validated return intent. Code, resend, expiry, first-use account and staff second factor. Do not reveal account existence. |
| claim | /einladung/[token] | Public landing, member claim | Invitation, GiftCard, SignIn | Single-use invitation. Explicit claim after authentication. No billing data. Test expired, replaced, premature, late and duplicate claims. |
| install | /installieren | Public | Disclosure, Action | Browser-specific guidance and standard browser fallback. Test /launch with editor, public and expired sessions. |
| missing | /[...missing] | Public | StoryHero, Action | Unknown or unavailable content returns a helpful 404 with gallery search and contact. No private metadata in errors. |

## Supporter area

The four member destinations apply throughout the protected tree. Übersicht owns the latest eligible update and the favourites shortcut. Patenschaften includes animal timelines and media. Nachrichten contains private threads and individual notes. Account groups the profile and notification form, billing, gifts, impact, address change at `/mein-bereich/konto/email` and annual statements at `/mein-bereich/bescheinigungen`. Older `?cat=` links select a single animal on the overview. Pagination belongs to the timeline. The original component contracts below describe capabilities. AreaShell now provides four links and AnimalSwitcher can use direct animal rows.

| ID | Route | Access | Composition | Required data and release check |
|---|---|---|---|---|
| dashboard | /mein-bereich | Member | PublicShell, AnimalSwitcher, Update, Impact | Personal greeting, eligible animals and latest permitted update. Changing animal must immediately clear previous private content. Offer discovery when empty. |
| plans | /mein-bereich/patenschaften | Member | AreaShell, StoryTiles, AnimalSwitcher, Agreement | Own agreements and beneficiary entitlements. Gift recipients get access dates without payer controls. Cancel one of two agreements. |
| timeline | /mein-bereich/katzen/[animalId] | Sponsor | Timeline, Update, MediaViewer, AnimalSwitcher | Shared posts by original publication time. Check active, grace, gap, expired, overlapping periods and no updates. |
| video | /mein-bereich/medien/[attachmentId] | Permitted viewer | MediaViewer, Disclosure | Reauthorise media and range requests. Check captions, transcript, network failure and revoked access. Capture depicts unavailable video. |
| note | /mein-bereich/nachrichten/[entryId] | Named recipient | Update, PhotoPrint, Article | Individual note. Another sponsor of the same animal must not see the post, title or thumbnail. |
| questions | /mein-bereich/fragen/[animalId] | Thread participant | Thread, Field, Feedback | List own conversations or start one with eligible access. Validate ownership on every message. Closed threads become read-only. |
| saved | /mein-bereich/favoriten | Member | AnimalCard, Favourite, Feedback | Save and remove across devices. Empty state links to gallery. Sign-out clears cached user data. |
| impact | /mein-bereich/wirkung | Payer | Impact, RecordList, Article | Selected period, settled amounts and refunds. Pending excluded. Link an independent impact story. Zero state on no payments. |
| gifts | /mein-bereich/geschenke | Gift buyer | GiftCard, Invitation, RecordList | List or select owned gift, show delivery and claim status, download card and replace invitation with confirmation. Buyer alone cannot read private updates. |
| billing | /mein-bereich/zahlungen | Payer | Agreement, RecordList, Dialog | Per-contract provider, cadence, next charge and paid end. Confirm cancellation or revocation and track provider acknowledgement. |
| retry | /mein-bereich/zahlungen/[agreementId] | Payer | Agreement, PaymentMethod, PaymentState | Deadline from first failed renewal only. Confirm authoritative recovery once. No extra grace from repeated failures. |
| alerts | /mein-bereich/benachrichtigungen | Member | Preferences, Choice, Feedback | Save optional message categories and email language. Essential notices remain. Recheck preferences at delivery. |
| settings | /mein-bereich/konto | Member | Preferences, Field, Choice, Action | Profile and interface language. Confirm save, restore failed input, sign out and recheck browser back navigation. |

## Administration

Heute, Katzen, Inhalte, Posteingang, Beiträge and Verlauf are browsing views. The action components listed below render inside the session-scoped assistant. Its launcher persists across these routes. The verified installed launch adds `assistant=1` and may restore a section and language. This parameter opens the interface only. See the [workspace parity matrix](../assistant-workflows.md#task-and-action-matrix) for action boundaries.

| ID | Route | Access | Composition | Required data and release check |
|---|---|---|---|---|
| admin | /admin | Editor | Chat, Composer, TaskList, PublicationReview, LanguageReview, PublicationPreview | Verified installed launch, personal briefing, resumable task and private draft. Changing audience resets approvals. No model or chat action can publish. |
| tasks | /admin/entwuerfe | Editor | AreaShell, TaskList, UploadQueue | Task status, timestamp, attachments and resumable text. Interrupt one task with a second and resume without mixing either context. |
| imports | /admin/instagram | Editor | ImportReview, Choice, PhotoPrint | New posts and Reels, attribution, sync status, evidence, matches and correction. Deduplicate IDs and split multi-cat imports. Test denied connection. |
| animals | /admin/katzen | Editor | RecordList, Action | ID, name, location and eligibility. Support creation, maintenance and featured ordering through preview. Distinguish duplicate names. |
| edit | /admin/katzen/[animalId] | Editor | ContentEditor, PhotoPrint, PublicationReview, LanguageReview, PublicationPreview | Reserve /neu for creation. Verify name, location, personality, history, needs, media, rights and separate availability. Withdrawal closes old checkout links. |
| pages | /admin/inhalte/[entryId] | Editor | ContentEditor, LanguageReview, PublicationReview, PublicationPreview | Independent page revisions, public stories and gallery selection. Edit manually during AI outage. Compare base revision and preview each locale. |
| inbox | /admin/posteingang/[threadId] | Editor | Thread, Dialog, RecordList | Direct protected question list and thread. Review named recipient and answer, send once and close. Exclude from AI context. |
| funds | /admin/beitraege | Editor | RecordList, Field, Feedback | Search references. Show payment and sponsorship status, unmatched records, refunds, unclaimed gifts, last sync and next retry. No AI context. |
| cases | /admin/beitraege/[caseId] | Editor | LedgerCase, RecordList, Feedback | Provider events, discrepancies and manual status refresh. Recheck cannot debit or overwrite ledger history. |
| fundraiser | /admin/aktionen/[campaignId] | Editor | CampaignMeter, ContentEditor, PublicationReview, LanguageReview, PublicationPreview | Staff controls target, end and closure. Review public copy. Never edit settled totals. Reject new payments after closure. |
| farewell | /admin/gedenken/[animalId] | Editor | MemorialCase, Dialog, ContentEditor, LanguageReview, PublicationReview, PublicationPreview | Private stop first. Resolve each agreement, prepaid balance and outreach task before separate public memorial approval. Test provider outage. |
| history | /admin/verlauf | Editor | RevisionLog, RecordList, Action | Actor, previous revision, scope and queued versus delivered notifications. Restore as a new draft and repeat approval. |
| offline | /admin/offline | Enrolled device, editor sync | UploadQueue, Composer, Feedback, Dialog | Disconnected reopen shows neutral count and new capture. Test full storage, interrupted transfer, reauthentication, account change and explicit discard. |

## Additional states within routes

Return from a provider to the originating intent’s status view. Use a protected, opaque status handle for guests. Login, review and confirmation can be steps on the same route. Distinct states still need reload and back-button handling. The animal, content, campaign, thread and case detail routes need list or create entry points where shown in the prototypes. Keep query parameters for non-sensitive search, sorting, pagination and public selection. Keep claim secrets out of referrers, telemetry and cached HTML. Handle access denial and expired sessions before rendering a protected layout. See [shared phone checks](../../README.md#shared-phones) for launch and sign-out behaviour.


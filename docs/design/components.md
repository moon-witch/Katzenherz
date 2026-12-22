# KatzenHerz component library

[Visual specimens and interactive states](library.html) · [Screen composition](screen-map.md) · [Tokens](design-tokens.json) · [Behaviour at each width](responsive-behaviour.md)

Names below are proposed Svelte component exports. Use these as reusable responsibilities. A slot can be a Svelte snippet. Props are read-only views. The parent owns selection, URLs, pending operations and persisted outcomes. Action names describe typed callbacks or enhanced form intents. Nest base controls within patterns. The map lists the distinctive components on each route. All pages inherit a shell, heading, feedback region, skip link and shared primitives as needed.

## Shared state contract

| State | Required presentation and behaviour |
|---|---|
| Rest | Stable text, reserved media dimensions, one clear primary action per decision. Never use a placeholder as the visible label. |
| Hover and press | Fine pointers only. Rose primary darkens to hover then pressed. Secondary links underline. A tile may lift 3px. Pressing keeps the hit box stationary. Touch needs no hover. |
| Focus | Use the focus outline and offset tokens on every keyboard stop. Use an opaque white separation ring over images. Preserve outline through clipping and sticky rows. Return focus after dismissal. |
| Selected | Show checked radio, tick, filled heart or underlined current link plus its native or ARIA state. Keep text readable. Selection and focus are independent. |
| Loading | Reserve shape. Hide decorative skeletons from assistive technology. Mark the updating region busy. Keep the last safe value during refresh. Use a single status message. Lock duplicate submit immediately while retaining focus. |
| Empty | Distinguish no data, no matches and insufficient access. Give a suitable recovery such as “Filter zurücksetzen”. Never substitute another account’s content. |
| Invalid or failed | Identify the field or affected item, explain how to fix it, keep safe input and offer a retry. An unknown payment outcome stays pending. Never automatically repeat a payment, message or publication. |
| Disabled | Explain the unmet condition next to the control. Use native disabled where appropriate. Use aria-disabled with explicit activation guards to retain focus or discoverability. Hide actions the user cannot access. |
| Success | Confirm the actual result in the current context. Use persistent summaries for money, access, email and publication. A transient status is sufficient for a saved favourite. |
| Offline or stale | Show connection and last confirmed state. Pause network actions. Offer only supported local work. Revalidate identity, revision and permissions before resuming. Keep text during a conflict, compare and request a new review. |

## Foundations and navigation

| Component | Inputs and outputs | Rendering and edge behaviour |
|---|---|---|
| PublicShell | locale, current, account, editorVerified, main | Full logo links home. Desktop exposes cats, news, help, association, favourites, account and giving. Keep the four-item Dock on phones. Use a sage identity and appeal footer with contact, installation and language utilities. Omit the appeal during checkout and private tasks. Footer language choices open above their own button. Keep a separate group in the mobile menu. |
| AreaShell | account or editor, links, current, main | Account keeps PublicShell. Editor uses task context, chat and “Zur Website”. Rail 220px with current route marked. Move links into a labelled dialog below desktop. Keep deep-link back paths. |
| Dock | items, current | Four equal columns in order Unsere Katzen, Favoriten, Spenden, Mein Bereich. Icon above label. Set aria-current on one actual destination. Allow label wrap. No dock over the editor composer. |
| Heading | level, title, optional accent, supporting text | Logical heading levels. One page h1. Emphasise a name or short phrase at most once. Use actual text in reading order. Never force uppercase or insert markup from translations. |
| Action | label, href or submit or callback, tone, icon, busy | Link for navigation, button for mutations. Primary 50px pill, featured 52px, text or icon 44px. Keep a complete accessible name on icon actions. Destructive confirmations spell out the result. Enter activates links, Enter and Space activate buttons. |
| Field | id, label, value, kind, hint, error, required, onChange | Text, email, numeric, date, search, one-time code or textarea. Label above, 6px gap, persistent help and inline error. Use inputmode and autocomplete. Allow paste. Multi-line text grows without covering submit. Never discard edits on validation. |
| Choice | legend, options, selected, mode, onChange | Native select, checkbox or radio. Whole labelled row activates the control. Fieldset groups related choices. Use a separate checkbox for recurring consent, unchecked on first render. Never preselect optional mail by inference. |
| Sheet | tone, title, content, footer | Raised form or quiet cream summary. Level geometry. Use field gaps for vertical rhythm. A sheet has no implicit interactive role. Avoid nesting multiple bordered sheets. |
| Dialog | labelled title, opener, content, actions, onDismiss | Native modal, inert page behind. Focus heading for reading, least destructive control for confirmation. Escape or visible close returns focus. Preserve unsaved input or ask before discarding. Use a route for long workflows with reloadable state. |
| Feedback | tone, message, detail, action, fieldId | Inline, banner, empty block, skeleton or toast. Use polite status by default. Alert blocking errors once. Pair symbol and copy. Keep actions available without a timer. No personal details on a locked surface. |
| RecordList | rows keyed by stable ID, status, amount, link or action | Optional 60px portrait, title and secondary text, trailing action. Stack on narrow screens. One focus stop per action. Use a table with headers when columns are compared. Include a distinct empty result. |
| Disclosure | title, content, expanded | Native details and summary with 44px target. Preserve state on local form errors. Keep price, audience, required consent and deadlines visible outside collapsed sections. |

## Storytelling and discovery

| Component | Inputs and outputs | Rendering and edge behaviour |
|---|---|---|
| PhotoPrint | asset, alt, focalPoint, caption, location, variant | Single, collage, postcard, compact or gift. Use intrinsic dimensions, responsive variants and reserved ratio. Hide tape, stamp and decorative heart from assistive technology. Fallback to an identified neutral frame on media failure. |
| StoryHero | heading, summary, one or two prints, actions | Homepage collage or single print beside copy. Mobile photo first, action below the short narrative. Memorial variant has no animal checkout or conversion prompt. |
| StoryTiles | ordered items with href, image, title, summary | Two locations or three editorial links. One link per tile. Preserve source order on collapse. If a link becomes unavailable route to a helpful message and search. |
| Article | blocks, byline, publishedAt, locale, visibility | 680px reading column. Render approved, structured blocks with real headings and captions. Show source-language fallback and author/date. Public and protected revisions stay separate. |
| PostcardDeck | featured, activeId, onSelect, onOpen, onSave | Home only. Explicitly ordered, eligible entries only. Desktop moves the whole hero, phone moves prints and replaces stationary copy. Support buttons, picker, arrows and horizontal drag. No autoplay. One card hides navigation, zero offers a catalogue link. See responsive spec for gestures. |
| GalleryTools | query, location, sex, age, need, sort, onApply, onClear | Pin search, filter and sort under the measured returning header. Keep the count and chips in flow. Use shareable GET search and sort. Show 24 matching cats per page and count all matches including featured cats. The filter disclosure edits sex, age, need and location together. Cancel, outside dismissal and Escape discard changes. Removable chips retain search and sort. Global reset clears all. |
| AnimalCard | id, name, location, agePrecision, need, image, saved, availability | Portrait link and sibling Favourite. Show name, location, relevant need and approximate or unknown age. Always distinguish unnamed colony animals. Avoid nested buttons. Action goes to the matching ID. |
| Favourite | animalId, selected, pending, onToggle | 44px heart, stable accessible name with animal, aria-pressed. Signed-out flow returns after sign-in to complete the intended save once. Roll back failed optimistic changes, announce removal and retain list focus. |
| PhotoRail | media, activeId, onChoose | Main print with thumbnail buttons named by animal and index. Set pressed state. Hide rail for one item. Keep focal point and alt in sync. Provide arrows if thumbnails overflow. |
| Offer | animal, availability, monthlyPrice, onContinue | CHF 15 pro Monat, shared support, updates, questions, cancellation and methods. Accessible jump from phone price to offer. If closed replace checkout with a reason. No automatic transfer to another cat. |
| MediaViewer | kind, authorised attachment, alt, captions, transcript, poster | Native playback controls, keyboard seek, captions and descriptive transcript. No autoplay. On failure offer text and retry where useful. Check authorisation on every private thumbnail, stream and seek. |

## Identity and giving

| Component | Inputs and outputs | Rendering and edge behaviour |
|---|---|---|
| SignIn | purpose, returnIntent, email, challenge, resendAt | Explain the intended action and offer free registration or sign-in. Lead with sign-in for the account area. Both paths use one email identity and a pasteable code. Show expiry, server resend delay and change-address option. First use explains account creation. Editor must complete passkey verification, with second registered device recovery. Preserve only validated return intents. |
| PaymentMethod | availableMethods, selected, onSelect | Radio rows for PayPal and TWINT only. Show method name and hint. Selection has rose outline and checked indicator. Explain unavailable methods. Disable continuation if none work. No card or bank fields. |
| PaymentSummary | purpose, animal or campaign, CHF amount, cadence, nextDate, agreement | Read-only summary at final consent. Distinguish single donation, prepaid gift and monthly commitment. Keep amounts attached to CHF. A changed purpose or mandate requires a fresh confirmation. |
| PaymentState | intentId, outcome, confirmedAmount, nextAction | Ready → submitting → pending → confirmed, failed or under review. On return refresh server truth. Pending shows “Zahlung wird geprüft”. Failure permits a safe retry. Confirmation names purpose, amount, next date if recurring and management link. |
| Donation | purpose, amountInput, campaignState, onReview | Guest path accepts one CHF amount. Parse local decimal separators into rappen, reject ambiguous input, zero, negatives and excess precision. Show beneficiary and “einmalig”. Closed campaigns block submission and require a new explicit choice. |
| CampaignMeter | goal, netSettled, endDate, status | Native progress with readable totals, close date and status. Cap visual bar at 100% while showing true amounts. Hide undefined goals. Exclude pending and subtract settled refunds. Closed state gives results. |
| GiftBuilder | eligibleCats, startDate, term, buyer, recipient, message, delivery | Signed-in buyer. Recalculate card, total and end after changes. Self-sharing hides and excludes recipient email. Scheduled delivery requires a validated address. Review dates, method and delivery before payment. |
| GiftCard | names, animal, image, message, start, endExclusive, locale | Personalised preview and downloadable print layout. Allow long names and Greek. Render the inclusive last day. Exclude billing, invitation secrets, app chrome and unrelated content. No clipping in PDF. |
| Invitation | giftStatus, deliveryMode, claimWindow, onClaim, onReplace | Buyer tracks delivery. Replacement needs confirmation and invalidates the old invite. Opening a link never claims it. Recipient signs in and explicitly confirms. Distinguish scheduled, active, expired, used and invalid. No billing data on recipient screen. |

## Supporter patterns

| Component | Inputs and outputs | Rendering and edge behaviour |
|---|---|---|
| AnimalSwitcher | eligible animals, selectedId, onChoose | Labelled portrait buttons with pressed state on dashboard or links on plans. Selection refreshes only that animal’s feed. Abort stale responses. No sponsorships shows discovery and existing gifts. |
| Timeline | animalId, access, orderedEntries, nextCursor | Newest first with original publication dates. Load earlier entries without losing scroll or keyboard position. Distinguish empty, expired coverage and load failure. Retain only eligible history. |
| Update | entry, audience, media, author, publishedAt | Name, location and lock label above photo, readable title and copy below. Distinguish “Für Paten” and “Nur für dich”. Use the same component in preview. Suppress other recipients and any financial information. |
| Thread | threadId, animalId, messages, state, onSend, onClose | Private two-party messages with named sender and time. Editor reviews recipient before replying. Preserve unsent text on failure. Prevent duplicate replies. Closed state becomes read-only. Exclude from AI and public search. |
| Impact | period, netCHF, ledger, story | Show confirmed net for the period. Distinguish commitments from money already settled. Explain refunds. Link a separate editorial story. Never imply a specific paid expense without evidence. |
| Agreement | agreementId, provider, nextCharge, accessEnd, status, onCancel, onRevoke | Separate action per contract. Confirmation names the animal and effective date. Show pending provider cancellation separately. A failed renewal gets a recovery deadline. Preserve other contracts. |
| Preferences | profile, optionalMail, locale, dirty, onSave | Separate update and answer options from essential account notices. Persist after acknowledgement. On failure retain edits. Confirm pending loss on navigation. Sign-out clears protected content. |

## Editorial patterns

| Component | Inputs and outputs | Rendering and edge behaviour |
|---|---|---|
| TaskList | taskId, title, status, updatedAt, mediaProgress, onResume | Personal briefing with counts. Separate drafts even for the same animal. Resume text, media, audience and revision by task. Locked offline view shows neutral count only. |
| Chat | taskId, messages, draft, streamState, onStop | Concise German briefing then one next action. Present a structured draft with source, target, photo and audience. Stream proposals with cancel, manual editing and retry. Never render an approval action inside model output. |
| Composer | taskId, text, attachments, connectivity, onSubmit | Labelled expanding textarea between media and send controls. Enter inserts a line break. Explicit send and optional Ctrl or Cmd+Enter, respecting IME composition. Camera and library support photos and video. Preserve draft on interruption. |
| UploadQueue | clientDraftId, files, progress, storageState, sessionState | Per-file state, transfer progress, cancel, retry or replace. Only confirm storage after commit. Pause when offline, full, interrupted or identity changes. Retry from acknowledged checkpoints. Sync creates a draft only. |
| ImportReview | sourceId, sourceMedia, caption, candidates, location, destination | Side-by-side evidence and editable matches with stable IDs. Allow reject, unresolved, manual upload and reconnect. Split multi-animal content by audience. Preserve public source attribution. No automatic publication. |
| ContentEditor | kind, targetId, baseRevision, source, media, onSave | Profile, site page, story, update, campaign or memorial. Compare proposed patch and current facts. Separate availability from visibility. Permit manual editing without AI. Show conflicts and require explicit merge. |
| LanguageReview | sourceRevision, locale, proposals, reviewStatus, onAccept | German source beside or above selected version. Editable de-CH, en and el. Explicit reviewed fallback per missing version. Show count. Source edit resets dependent reviews. No automatic approval. |
| PublicationReview | target, changes, assets, audience, reviewedLocales, blockers | Stage one checks target, location, source, rights, alt, captions, scope and language versions. Require explicit human checks. Changed audience or media invalidates prior approvals. Keep reasons visible while blocked. |
| PublicationPreview | revision, viewerContext, locale, summary, dispatchCount, onPublish | Stage two renders destination in context. Jump to changes and recipients. Distinguish visible population from expected email count. Back to review or one “Jetzt veröffentlichen” outside chat. Prevent stale, offline or duplicate publication. |
| LedgerCase | reference, provider, timeline, mismatch, retryAt, onRecheck | Editor-only search, discrepancies and last sync. Distinguish disputed, refunded, missing and unmatched. Recheck is idempotent and preserves history. No manual reversal through chat. |
| MemorialCase | animalId, lifeStatus, cancellations, giftCases, outreach | Private explicit confirmation. Block new charges and routine notices immediately. Track each provider and human contact. Escalate unresolved cases. Prepare a memorial only after required resolution and outreach. Keep earlier audiences intact. |
| RevisionLog | revisionId, actor, time, change, audience, dispatchStatus | Latest first. Show delivery separately from approval. Restore a previous version as a new draft and repeat review. Sent mail remains in history. |

## Composition rules

Pass one typed state per decision. Avoid independent flags that can describe both success and failure. Emit intents with stable record IDs. Derive role and permissions on the server. Keep text localised at the rendering boundary, including statuses and accessible names. Compose forms using native submit and enhanced responses. Route a failed submit back to the same fields. The [screen map](screen-map.md) assigns each pattern to live examples. The [handoff](developer-handoff.md) specifies shared types, transitions and fixtures.


# Authenticated workspace verification

All captures use disposable local accounts. The images show application screens at 1440 × 960 and 390 × 844. They contain no staging records. The browser test is in `tests/browser/workspace.spec.ts`. Run with `pnpm e2e workspace` after building. Set `KH_WORKSPACE_CAPTURE=1` to refresh the after images using the isolated fixture. Open [the member baseline](before-chromium-member-1440.png), [member overview](after-chromium-member-1440.png), [the editor baseline](before-chromium-admin-1440.png), [Heute](after-chromium-admin-1440.png) and [the assistant](after-chromium-assistant-390.png).

## Page and tab transitions

Watch the [desktop editor and assistant](tabs-1440.webm) and [mobile member area, catalogue and profile](tabs-390.webm) in real time. Run `KH_TAB_CAPTURE=1 pnpm e2e workspace` to refresh these recordings with synthetic accounts. The suite also checks keyboard focus, interrupted animations and reduced motion.

## Screen comparisons

| State | Desktop | Phone |
|---|---|---|
| Member before | [Chromium](before-chromium-member-1440.png) | [WebKit](before-webkit-member-390.png) |
| First visit | [Chromium](after-chromium-member-1440.png) | [WebKit](after-webkit-member-390.png) |
| Active sponsorship | [Overview](after-chromium-returning-1440.png) | [Overview](after-chromium-returning-390.png) |
| Selected animal | [Timeline](after-chromium-timeline-1440.png) | [Timeline](after-chromium-timeline-390.png) |
| Editor before | [Editor](before-chromium-admin-1440.png) | [Editor](before-chromium-admin-390.png) |
| Editor after | [Heute](after-chromium-admin-1440.png) | [Heute](after-chromium-admin-390.png) |
| Hier weiterarbeiten | [Desktop](after-chromium-context-1440.png) | [Mobile](after-chromium-context-390.png) |
| Contribution trend | [Desktop](after-chromium-trend-1440.png) | [Mobile](after-chromium-trend-390.png) |
| Recent activity | [Desktop](after-chromium-recent-1440.png) | [Mobile](after-chromium-recent-390.png) |
| My activities | [Desktop](after-chromium-activity-1440.png) | [Mobile](after-chromium-activity-390.png) |
| Releases | [Desktop](after-chromium-releases-1440.png) | [Mobile](after-chromium-releases-390.png) |
| Selected event | [Desktop](after-chromium-event-1440.png) | [Mobile](after-chromium-event-390.png) |
| Resume a chat | [Desktop](after-chromium-chats-1440.png) | [Mobile](after-chromium-chats-390.png) |
| Editable summary | [Desktop](after-chromium-summary-1440.png) | [Mobile](after-chromium-summary-390.png) |
| Public proposal | [Desktop](after-chromium-proposal-1440.png) | [Mobile](after-chromium-proposal-390.png) |
| Private draft preview link | [Desktop](after-chromium-draft-1440.png) | [Mobile](after-chromium-draft-390.png) |
| Task selection | [Panel](after-chromium-assistant-1440.png) | [Overlay](after-chromium-assistant-390.png) |
| Review | [Preview](after-chromium-preview-1440.png) | [Preview](after-chromium-preview-390.png) |
| Decision | [Audience](after-chromium-confirm-1440.png) | [Audience](after-chromium-confirm-390.png) |

The two Lunas, their sponsorships, the story and all task dates come from local fixtures. The attached photo is a local sample for testing private media. No claim is made about a real animal or supporter. The test checks the first visit in all four locales at 320, 390, 768, 1024 and 1440 CSS pixels. It also checks the editor panel at those widths in WebKit. Chromium performs the passkey ceremony and shares only the isolated test session with a temporary WebKit context. WebKit checks mobile Back, portrait-to-landscape resizing, duplicate name detection, and the explicit application of a synthetic profile proposal to an unsaved form.

## Member routes

The shared layout covers `/mein-bereich`, `/patenschaften`, `/katzen/[animalId]`, `/medien/[attachmentId]`, `/fragen` and its thread routes, `/nachrichten/[entryId]`, `/konto`, `/zahlungen` and its details, `/geschenke`, `/wirkung` and `/benachrichtigungen`. Nested paths are relative to the localised member root. The test suite also exercises the separate favourites list, gift claim and sign-in return paths. Member pages retain their server checks for the payer, recipient and question owner.

## Task and action matrix

An editor needs a verified passkey session on every request. The list below maps the task chooser to the existing protected action handlers. The route column omits the locale and `/admin`. The chat loads one selected card with the SvelteKit loader. The data flag for presentation never grants a permission. The panel intercepts the chosen form submission and sends the protected request to the selected card’s own route. Changing the view behind the panel leaves that route pinned. GET requests cannot authorise an action.

| Task | Route and commands | Decision and recovery | Coverage |
|---|---|---|---|
| New cat, profile and placement | katzen/neu or katzen/[animal] · save, review, publish | Confirm identity, location, rights, translations, visibility, eligibility and rank. Review again after a conflict. | editor W1, D2, V4 |
| Shared or named update | entwuerfe/neu and entwuerfe/[id] · save, review, publish | Select the animal then the audience. The reviewed audience snapshot binds the decision. Recheck preferences and coverage before queueing. | workspace, editor S1 and S3 |
| Draft conversation | ?task=[id] · note, revise | Scope notes to actor and task. Duplicate submissions reuse the note ID. Media replacement requires new approval. | editor S1 |
| Import | instagram · sync, review | Select source, position, animal, region and draft type. Reject or split explicitly. Review imported material separately. | imports V1 and V2 |
| Association | seiten/[section] · propose, discard, review, publish | Compare source and translated fields. Discard requires confirmation. Publication uses the reviewed head. | editor W1 |
| Story and impact | inhalte/[entryId] · save, review, publish | Check location, source, credit, rights, languages and campaign link. | editor D6 |
| Fundraiser | aktionen/[campaignId] · save, review, publish, close | Verify target, date and visibility. Closure requires its own confirmation. No ledger editing. | editor D6 |
| Private inbox | posteingang/[threadId] · review, send, close | Check the named recipient and exact text. Stale thread versions block sending. No model tools. | workspace, editor S2 |
| Contributions | beitraege, beitraege/[caseId] · reconciliation, recheck, retry | Local provider state only. Explicit retry for permitted failed stops. No debit or refund command. | editor D3, D7, G4 |
| Life status | gedenken/[animalId] · record, retry, complete | Verify identity and date before the private transition. Keep stop acknowledgements, gifts and outreach separate. | editor G4 |
| Memorial | gedenken/[animalId]/seite · save, review, publish | Private prerequisites and public approval are independent. | editor G4 |
| History | verlauf · restore | Select the source and verify the current base. Restore into a draft and restart review. | editor V4 |
| Capture and sync | offline, /api/admin/transfers | Enrolled IndexedDB scope, explicit local discard, verified reconnect, resumable transfer. Completion produces a draft. | editor F4, offline W5 |
| Device | ?device=1 · approve | Fresh second factor, request belonging to the same editor and expiring grant. | editor F4 |
| Writing assistance | /api/admin/suggestions | Explicit consent, selected editorial facts only. Verify author and version. Model tools return wording or a title and body. Applying text changes only the form. | assistant and workspace unit tests, editor W1 |

## Interaction and privacy

One composer handles Enter and the send arrow. Public writing requests default to OpenAI. Task shortcuts and protected commands use the German registry in `src/lib/kai/workspace.ts`. Named cats are resolved against authorised records. Private conversation, financial, device and memorial commands open human-operated forms. The public conversation travels with each writing request. On WebKit, the fixture deliberately proposes replacing Luna’s name with Chania during a two-turn story edit. The server drops the unrelated change. The model cannot access records, save changes or approve publication. Guided inputs use existing server actions. The preview link requires editor access and checks the requested version. Server-saved drafts and scoped offline captures survive reload. A selected unsaved form survives minimising and browsing, and switching away from an edited form requires confirmation. Unsaved note text is retained by task in memory only. Browser tests use a synthetic model transport, local media storage, simulated providers and Mailpit.


## Limits of this verification

The prototypes illustrate recognisable animal photos and a populated work queue. The seeded profiles have no approved image, so photo slots are omitted until the fixture supplies one. A submitted update has a real uploaded image. The queue is a snapshot of authorised server records, refreshed on actions or reconnect. Enrolled local uploads keep a separate device queue. There is no live push stream or new-message jump control. Task notes belong to saved updates. Other workflows resume from their own domain drafts and version history. Chats restores saved guided responses and composer text. Independent forms outside the assistant and unsynchronised changes are excluded.

The local German router also works without an API key. Public writing instructions use the current conversation only. Restoring a chat does not call OpenAI. The test transport verifies the request and response schema without a paid generation. There is no general model access to editorial records or autonomous multi-step execution. Real installation, camera and keyboard hardware, screen readers and complete zoom and contrast coverage require further verification.

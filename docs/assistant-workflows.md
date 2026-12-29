# Kai (介) · KatzenHerz assistant workflows

[Existing workflows](#existing-workflows) · [Task and action matrix](#task-and-action-matrix) · [Proposed workflows](#proposed-workflows) · [CMS comparison](#comparison-with-a-conventional-cms)

Updated on 29 December 2026. The German labels match the [task registry](../src/lib/kai/workspace.ts). The [admin routes](../src/routes/%5Blocale=lang%5D/admin/) enforce permissions and approvals.

## Existing workflows

Open **Kai (介) → Start → Alle Aufgabenbereiche** to browse 31 entries by topic. Expand **Katzen & Profile**, **Patenschaften & Nachrichten**, **Website & Medien**, **Spenden & Zahlungen**, **Entwürfe & Freigaben** or **Geräte & Offline**. Some guide the editor through a conversation. Others open a record, a list or a protected action. Only a verified editor can complete these workflows.

Use **Aufgaben** to see the next task and **Chats → Fortsetzen** to resume a conversation. When you have saved drafts, **Chats → Gespeicherte Entwürfe** opens them even if you deleted the original chat.

Search by purpose as well as task name. For example, “frühere Spenden” finds donor invitations. During guided entry, use **Alle Angaben bearbeiten** after confirming a field to finish in the same form. Open **Bisheriger Chat** to check previous answers. The missing-field shortcut opens the relevant section in the selected language. Only the explicit release or send step publishes content or contacts a recipient.

Use **Nur offene Fragen** in the inbox to focus on unanswered conversations. In the annual review, search by email or name, open the individual record and review its evidence before approval. **Nachricht kopieren** copies the current personal thank-you draft without sending it.

**Media rights** are requested when you add a photo or video, use an unverified import or change its audience. Text-only work skips this step. Previously confirmed media can stay in place during text edits.

**Profil endgültig löschen** checks the selected cat and location. Any payment order (including past, pending and gift orders), private question, supporter update or another editor’s draft blocks deletion. Confirm the named cat in the anchored dialog to remove all profile versions, your saved draft, favourites and Instagram associations. Photo removal is queued after commit. The audit entry remains. **Profil ausblenden** is the reversible alternative for stopping public visibility and new sponsorships while retaining existing records. For unsupported operations Kai directs editors to Joshua.

**Choosing the right audience** matters when asking Kai to update a cat. Use **Profil bearbeiten** to change the public profile and **Update für Paten** to send news to supporters. Check the name and location before editing. Without active sponsors, a shared update goes to the private timeline for future eligible sponsors. No email is sent. The public profile stays unchanged.

### Internal MCP operations

Ask **Welche Aufgaben sind offen?** to see the current count and a link to each task in priority order. Choose a link to start that task in Kai. **Kai → Aufgaben** also shows the date for each item. Use **Bereite den Jahresabschluss für 2025 vor** to open the corresponding review. The association still approves each statement individually.

| Workflow | Registered operations | How to use it |
| --- | --- | --- |
| Cats | `search_cats`, `get_cat`, `create_cat_draft`, `prepare_profile_update` | Ask “Welche Katzen auf Kreta haben momentan weniger als drei Paten?” Select a cat by name and location. Save a draft from the new or existing profile. |
| Sponsorships | `list_sponsors`, `get_sponsorship` | Ask “Wie viele Paten hat Luna?” or choose **Patenschaften** on a profile row or **Patenschaften ansehen** in the results. Counts refer to supporters. More than one agreement can belong to a person. Choose a reference for details. |
| Invitations | `prepare_invitation`, `send_reviewed_invitation` | Use **Bestehende Spender einladen** for a new invitation and **Einladungen verwalten** for an existing record. Verify the destination, agreements, amounts, language and message. Only a confirmed form can request delivery. Check the original attempt if delivery is unclear. |
| Payments | `get_payment_history`, `investigate_payment` | Expand **Beiträge → Vorgänge** or search by reference, then open a payment to compare accepted totals and up to twelve posting months with the expected amounts for each period. A discrepancy needs review. |
| Content | `create_article_draft`, `translate_content`, `preview_publication` | Save a story, request language drafts and check the revision against the previous publication. Private replies and personal updates cannot be translated through this workflow. Check all content and media rights before final release. |
| Administration | `list_pending_tasks`, `prepare_annual_certificates` | Review tasks, then open the Zurich payment year and resolve exceptions in **Jahresabschluss**. |
| Farewells and outreach | `preview_affected_sponsors`, `prepare_farewell` | Ask “Bereite für alle bisherigen Paten von Luna eine persönliche Nachricht vor.” Select the matching cat. Copy the temporary draft before closing it. **Abschied & Nachsorge** estimates tasks for today. Recording the actual date is a separate confirmation. |

The [MCP server](../src/lib/server/kai/operations.ts) lives inside each request. The regular connection exposes twelve read and preview tools. An editorial form adds its own draft or translation tool for that submission. The invitation form grants a separate one-use delivery capability. Session checks run at execution. The hosted writing model receives no business tool connection, donor directory or payment data. Local routing and reviewed forms select operations. When translation is unavailable, continue with manual text and the existing draft and approval controls.

### Cats and supporter updates

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Ausgeblendete Katzen anzeigen | Ask „Welche Katzen sind ausgeblendet?“ to see hidden profiles and open their details. | Read-only list. New drafts and memorials are excluded. |
| Katze anlegen | Check similar names, enter identity, location, personality, care and availability, add photos, write and translate the profile, preview and approve. | The chat saves progress independently of the editorial draft. A cat without a cover photo uses the KatzenHerz icon. Uploaded photos require rights and alternative text. Editors can add permanent location and personality choices. Verify identity before creating a duplicate profile. |
| Profil bearbeiten | Select by name and location, revise several fields, integrate an instruction into the current story, manage up to five photos, descriptions, rights and listing settings. | Inspect highlighted changes and the preview. Use Lebensstatus for a death. |
| Fotogalerie bearbeiten | Ask “Galerie von Miau sortieren” or open **Fotogalerie bearbeiten** in the profile editor. Choose **Als Titelbild** or use the arrows. For a new photo, add a description and confirm image rights. | The first image is the cover. Changing the order keeps translated descriptions with each photo. Check the profile caption and preview before publication. Use **Bearbeiten** on a photo to replace it or edit its descriptions. Additional profile photos can be removed and restored before saving. Stories use the same editor with one replaceable or removable cover. Campaigns keep their own cover field. |
| Update für Paten | Choose a cat and eligible audience, prepare shared news or an individual update, add photos or video with descriptions and rights, check recipients and publish. | Check the recipient list again before release. Private notes and individual messages stay outside hosted writing assistance. |
| Lebensstatus prüfen | Verify the profile location, identifier and date, record a death privately, stop affected subscriptions, handle retries, review gifts and record personal outreach. Prepare a memorial separately. | Reporting a death never publishes a memorial by itself. |

### Website, stories and campaigns

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Webseite ändern | Revise and translate predefined sections of Verein, Arbeit, Helfen, Aktuelles and Kontakt. Compare, preview, discard or approve. | Page structure and homepage composition are constrained by templates. |
| Blogeintrag schreiben | Write, revise, preview and publish a news or impact story. Include the author and location. A public source, photo and campaign link are optional. | Use Artikel oder Aktion suchen to edit an existing article. |
| Spendenaktion anlegen | Set the purpose, goal, deadline, photo and featured placement. An internal source is optional. Review language versions and publish. | Historic promotions must remain archival. |
| Aktion prüfen | Ask “Bitte lösche die Aktion Winter” and select the campaign. Discard a draft or close an active campaign with separate confirmation. **Zurück zum Gespräch** returns to Kai. You can also inspect contributions, refunds and net progress, edit eligible projects and link a report. | Closed results remain readable. Closing a campaign does not refund payments. |
| Instagram prüfen | Match an imported item to animals or region, split or ignore it, prepare a protected update or an eligible public story. | Manual upload works without a connection. Reels stay private. The live connector has fixture coverage only. |

### Private messages and payments

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Privat antworten | Open a protected conversation, read the thread, check the reply and recipient, send or close the thread. | Separate from publishing an update to all sponsors. |
| [Bestehende Spender einladen](direct-donors.md) | Select a verified account or enter contact details. Add sponsorships and past donations, check the preview and invite one person. | Protected editor form. Donors verify their email and choose separately whether to switch payments. |
| [Einladungen verwalten](direct-donors.md#einladungen-verwalten) | Search by name, address or status. Review delivery, resend or withdraw an invitation. | Protected editor form. Withdrawal keeps the draft and invalidates pending access. |
| Zahlung prüfen | Inspect contribution records, investigate unmatched payments, reconcile available provider evidence and retry failed cancellations. | Simulated provider paths exist. Live settlement and refund issuance cannot be assumed. |

### Drafts, recovery and devices

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Update aus Timeline entfernen | Choose the cat, review one of your published updates and confirm withdrawal with a reason. | Removes member access to text and attachments, suppresses queued notices and preserves the audit record. Sent mail cannot be recalled. |
| Paten-Entwürfe fortsetzen | Search your unpublished sponsor updates by cat, location or excerpt. Review notes and revisions and continue editing. | Other content drafts also appear in Aufgaben. Deleting a chat and discarding a saved record are separate actions. |
| Version vergleichen | Inspect activity, revisions and notification history. Restore eligible profile, story and campaign versions into drafts. | Restored revisions require fresh approval. Coverage varies by content type. |
| Offline erfassen | Prepare the device, save notes with photo or video locally and resume interrupted uploads online. | Transfer creates a private update draft. Keep the device until transfer succeeds. |
| Zweites Gerät einrichten | Approve a pending passkey enrolment request for an additional device from a verified editor session. | First enrolment, lost-device recovery and administrative revocation need operator support. |

### Standard chat interaction

All 31 entries use the same conversation pattern. Show the current choice, input, review or protected action in a widget inside Kai. After a successful step, leave a short muted confirmation above the next widget. Keep earlier messages available when opening a record from a list. A saved editorial change can be expanded to inspect the submitted fields. Completed conversations retain the outcome without replaying controls.

When adding a workflow, use the [shared task card](../src/lib/components/kai/TaskCard.svelte) and [step confirmations](../src/lib/kai/workflow.ts). Keep the existing server checks. A selection or text suggestion is provisional. Record a successful save, publication or send only after the server confirms it. Never put device codes, payment references or recipient lists into confirmations. Keep device-local offline captures on that device until the editor transfers them.

### Shared actions across workflows

| Editor goal | How it works today |
| --- | --- |
| Start or continue work | Type an instruction or choose a suggestion in **Start**. On a detail page, **Hier weiterarbeiten** shows the path and opens the selected record in Kai, for example **Inhalte → Geschichten → Eine Testgeschichte**. **Entwurf** returns to the current task. |
| Manage an entry | Expand **Eintrag verwalten** in the editing widget. Depending on the record and your permissions, discard a draft, withdraw a published story, close a campaign or hide or delete a cat profile. Each action has a separate confirmation. Withdrawal keeps the historical version. Permanent profile deletion still requires the eligibility check. |
| Find pending work | **Aufgaben** lists outstanding items such as unanswered questions, rejected media, imports, drafts and failed cancellations. Select an item to open it. |
| Cancel a workflow | **Aufgabe abbrechen** opens a confirmation. **Weiterarbeiten** keeps the current step. Confirming deletes this chat and returns to Start. Saved drafts and completed actions remain. Wait for any submitted action to finish first. |
| Switch tasks without losing work | Wait for **Chat gespeichert**. Use **Chats → Fortsetzen** to resume a saved conversation, including after reload. **Abgeschlossen** shows completed conversations as read-only transcripts. Deleting a chat leaves separately saved drafts intact. |
| Edit several fields | Edit related fields together, including the photo, alternative text and caption. In a story, **Aktionsbericht** links the story to a specific campaign. Choose **Ohne Aktion** for an independent article. Use **Felder im Detail** for additional fields. Review the summary and reopen a field group to correct it. |
| Check spelling | After a pause in editing, OpenAI checks the edited text in context. Hover over or select an underlined phrase and choose the replacement. Private replies and individual supporter messages are excluded. Check names and wording before saving. |
| Refine a text proposal | When OpenAI is configured, ask for a change and refine it in the same conversation. For profile edits, Kai includes the current profile story by default. Inspect highlighted additions and deletions before accepting the wording. Keep personal information out of public writing prompts. |
| Translate and compare | From a German original, review proposed Swiss Standard German, English and Greek versions using the language picker. [Translation support](../src/lib/editorial/translation.ts) covers profiles, fixed pages, stories, campaigns, shared sponsor updates and public memorial copy. An unavailable translation can use a reviewed German fallback. |
| Approve publication | Save a draft, check the changes and language versions, confirm the review, then inspect the preview. Publishing requires a separate explicit action. Editing a reviewed draft requires fresh approval. Private replies and financial actions follow their own checks. |

**Example · publishing a story.** Choose **Blogeintrag schreiben**, supply the facts and attribution, then refine the wording. Select **Entwurf speichern und prüfen**. Check each language, confirm the review and select **Zur Vorschau**. Only **Geschichte veröffentlichen** makes the article public.

### Checking a cat’s coat

Save the draft with one to five photos and confirm the image rights. In **Prüfung**, check **Fellfarbe**. You can select a colour yourself, keep the local estimate or choose **Ohne Farbzuordnung**. A colour already chosen in the profile takes priority. The 140 reviewed catalogue profiles keep their original assignments unless you edit them.

For a new cat, **Zustimmen und mit Kai prüfen** authorises sending the saved photo set to OpenAI. Only use it for cleared photos without identifiable people. Kai uses smaller copies with embedded metadata removed. Anything visible in the image itself, including signs and lettering, remains visible. An upload or a text edit alone never sends photos. You can continue reviewing while the suggestion loads.

Check the result against the photos, especially for cats with large white areas or several colours. Choose **Dreifarbig / Schildpatt** yourself when appropriate. Kai leaves uncertain results open. Your manual choice wins even if you make it while Kai is working. Confirm the review and check the final selection before publishing.

### Search and sharing in existing workflows

Kai derives the preview from the public wording in profiles, stories, campaigns and standalone pages. Open **Vorschau für Suche & Teilen** to check the result. **Klareren Einstieg vorschlagen** offers a first-sentence edit for review. The [search and sharing guide](search-and-sharing.md) describes the language fallback, MCP input boundaries and publication checks.

### First customer release

Find the following workflows in **Kai → Start → Alle Aufgabenbereiche**. The protected lists run locally in the application. Opening a writing step can enable the usual editorial tools. The [server actions](../src/lib/server/kai/kaiWork.ts) check the editor and current revision again before a change.

| Kai entry | What to do | Result and limits |
| --- | --- | --- |
| Veröffentlichung zurückziehen | Choose your story or sponsor update, check reach, give a reason and confirm removal. Choose whether to open a correction. | The published story disappears without reviving an older version. A withdrawn update and its protected attachments stop resolving for members. Queued notices are suppressed. Mail already handed off cannot be recalled. The correction starts with German text, keeps the audience type and requires new media, review and a notification choice. Public articles send no mail. |
| Artikel oder Aktion suchen | Try **Bearbeite die Geschichte „Luna“**. Compare type, title, status and date before choosing a result. | Search includes current publications and your drafts. Selecting an existing record opens the editor. Closed campaigns stay closed. |
| Alle Entwürfe verwalten | Filter your saved work by kind. Resume at review or preview, edit again or confirm discard. | Published material stays intact. The separate device and chat sections open offline work or resume the saved conversation. |
| Seitenversion wiederherstellen | Each publication of a fixed page automatically saves a version. Choose an earlier version after the next publication. Expand the comparison for each language. | Recovery copies all languages to a fresh draft and records the source and result. An existing draft blocks recovery. Use the normal review and publication steps. |
| Übersetzungen prüfen | Search the list of editable entries with gaps in Swiss Standard German, English or Greek. Choose **Übersetzen** for the entry, then **Prüfen und veröffentlichen**. Check the languages, save the draft, approve and publish, then return to the list. | Kai shows the affected fields and keeps other manual texts. An unchanged translation after a source edit is a review signal. The list cannot judge meaning or reconstruct missing historical baselines. Published sponsor updates require a correction. |
| Wer wartet auf ein Paten-Update? | Show each cat with an active sponsor waiting at least 30 days, longest wait first. Count from the last shared or personal update available to that sponsor, or the start of continuous sponsorship. | Start an update for the chosen animal. The reminder does not schedule or send messages. |
| Zahlungsfälle klären | Check an unmatched event, stopped sponsorship or affected gift. Verify details with the authorised provider, record the external case number and enter the settlement reference. | Test journal only. A matching processed event must confirm the stop or an accepted ledger entry must confirm the amount. Duplicate tickets and evidence are rejected. Unconfirmed cases remain open. For a gift, enter the agreed unused amount. No refund is issued by Kai. |

**Before accepting customer payments** — demonstrate PayPal and TWINT with the intended provider configuration, including cancellation, refund reconciliation, idempotent retries and the resulting access dates. The [product plan](product-plan.md) requires both integrations. Verify notification delivery, failed-job alerts, editor recovery and a backup restore separately. These are operational launch checks. This audit did not exercise live transactions or send messages.

### Depending on the association’s routine

| Kai entry | What to do | Result and limits |
| --- | --- | --- |
| Instagram prüfen | With a configured account, connect or reconnect after the operator replaces an expired token. Use **Manuell hochladen** for a photo or clip up to 8 MiB and supply a description and source. | New items enter a private review queue. Check identity, rights, destination and preview before approval. Unsupported files need manual capture. Live Instagram access remains disabled on staging. |
| Startseite gestalten | Edit the gallery, lead campaign, featured stories and regional profiles together. Search and order up to three available cats with approved covers and three published stories. Choose one profile each from Chania and Peristeri. Preview the full homepage, then confirm one release. | Gallery cards follow the latest approved profile and disappear when unavailable. An empty gallery shows the general cover. Stories and regional highlights are pinned to reviewed versions. The first story can lead Aktuelles. An expired campaign falls back to automatic ordering. |
| Profiloptionen pflegen | Add a permanent location or personality, or select an existing one to correct, merge or retire. Return to the affected profiles from each edit. Open the history to review each affected profile. | One confirmation applies a location or personality correction or merge to all matching profiles. Existing drafts retain their review status and stay private. Historical publications stay unchanged. Retiring a choice only removes it from the picker. |
| Fotos wiederverwenden | Search approved public images, inspect uses of the selected and outgoing photos, choose a record and placement, and confirm the new description and rights. | Reuses the published image sizes for a single draft. The library covers current public profiles, galleries, stories and campaigns. Private files, static design assets and original uploads are excluded. Review translations before release. |

## Finding Kai’s functions

Ask **Welche Funktionen sind verfügbar?** or **Was kann ich dich fragen?** at any point in a conversation. Kai opens the same searchable six topics as **Alle Aufgabenbereiche** without sending the question to OpenAI. A workflow button starts the task. An example copies the question into the composer for editing before sending. Replace Luna with a cat’s name. Ask **Welche Katzen auf Kreta haben keine Paten?** or **Welche Katzen in Athen haben keine Paten?** for regional lists of public profiles without active sponsorships.

## Editor history

**Zuletzt passiert** shows the editor’s five most recent completed tasks. Open **Zum Verlauf** for **Meine Aktivitäten**, which also includes saved drafts, previews, sign-ins, Kai lookups and pending or failed attempts. **Freigaben** lists published versions across the team. Unsaved conversations remain in Kai’s chat history.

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

## Proposed workflows

### Later possibilities

- Schedule an approved publication and allow the editor to cancel it before release.
- Apply changes to multiple records after previewing the affected items.
- Build custom page layouts beyond the existing templates.
- Delegate editorial permissions across multiple teams.

---

## Comparison with a conventional CMS

WordPress core is the reference here. Other products and plugins differ.

| Typical CMS workflow | KatzenHerz today | Consequence for the association |
| --- | --- | --- |
| [Find, filter, edit, schedule, trash and bulk manage posts](https://wordpress.org/documentation/article/posts-screen/) | Structured animal, story, page and campaign records with editorial review. Search and lifecycle actions vary by type. | Use Kai for title search, draft management and withdrawal. Scheduling and bulk editing remain separate proposals. |
| [Browse and reuse a media library](https://wordpress.org/documentation/article/media-library-screen/) | Kai lists public placements and reuses approved sizes. | Check rights for each new use. Protected attachments stay with their audience. |
| [Compare and restore revisions](https://wordpress.org/documentation/article/revisions/) | Selected records restore through a new approval. History includes operational events and notifications. | Restore a page as a draft or withdraw a protected update and review a correction. |
| [Delegate by role and capability](https://wordpress.org/documentation/article/roles-and-capabilities/) | Verified editor access and separate supporter permissions. Device setup is partly assisted. | Keep access recovery documented. A general user and role console can wait for a larger team. |
| Site-specific functionality usually supplied by extensions | Sponsorship eligibility, private timelines, individual replies, gift review, payment exceptions, memorial safeguards and multilingual review. | Preserve these workflows when improving everyday CMS operations. |

# Kai (介) · KatzenHerz assistant workflows

[Existing workflows](#existing-workflows) · [Proposed workflows](#proposed-workflows) · [CMS comparison](#comparison-with-a-conventional-cms)

Reviewed against revision `a75d5e7` on 23 December 2026. The German labels match the [task registry](../src/lib/workspace.ts). The [admin routes](../src/routes/%5Blocale=lang%5D/admin/) enforce permissions and approvals.

## Existing workflows

Open **Kai (介) → Start → Alle Aufgabenbereiche** to see all 15 entries. Some guide the editor through a conversation. Others open a record, a list or a protected action. Only a verified editor can complete these workflows.

**Choosing the right audience** matters when asking Kai to update a cat. Use **Profil bearbeiten** to change the public profile and **Update für Paten** to send news to supporters. Check the name and location before editing. If the cat has no active sponsors, Kai offers profile editing instead.

### Cats and supporter updates

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Katze anlegen | Check similar names, enter identity, location, personality, care and availability, add photos, write and translate the profile, preview and approve. | Editors can add permanent location and personality choices. Verify identity before creating a duplicate profile. |
| Profil bearbeiten | Select by name and location, revise several fields, integrate an instruction into the current story, manage up to five photos, descriptions, rights and listing settings. | Inspect highlighted changes and the preview. Use Lebensstatus for a death. |
| Update für Paten | Choose a cat and eligible audience, prepare shared news or an individual update, add photos or video with descriptions and rights, check recipients and publish. | Check the recipient list again before release. Private notes and individual messages stay outside hosted writing assistance. |
| Lebensstatus prüfen | Record a death privately, stop affected subscriptions, handle retries, review gifts and record personal outreach. Prepare a memorial separately. | Reporting a death never publishes a memorial by itself. |

### Website, stories and campaigns

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Webseite ändern | Revise and translate predefined sections of Verein, Arbeit, Helfen, Aktuelles and Kontakt. Compare, preview, discard or approve. | Page structure and homepage composition are constrained by templates. |
| Geschichte schreiben | Write, revise, preview and publish a news or impact story. Include attribution, a source and optionally a photo or campaign link. | To edit an existing article, open its record under Inhalte and use Hier weiterarbeiten. |
| Spendenaktion anlegen | Set the purpose, goal, deadline, photo and featured placement. Review language versions and publish. | Historic promotions must remain archival. |
| Aktion prüfen | Open a project, inspect contributions, refunds and net progress, edit eligible projects or close one and link a report. | Closed results remain readable. Closing a campaign does not refund payments. |
| Instagram prüfen | Match an imported item to animals or region, split or ignore it, prepare a protected update or an eligible public story. | The import path uses sample assets. Reels cannot become public stories. Live ingestion still needs integration and verification. |

### Private messages and payments

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Privat antworten | Open a protected conversation, read the thread, check the reply and recipient, send or close the thread. | Separate from publishing an update to all sponsors. |
| Zahlung prüfen | Inspect contribution records, investigate unmatched payments, reconcile available provider evidence and retry failed cancellations. | Simulated provider paths exist. Live settlement and refund issuance cannot be assumed. |

### Drafts, recovery and devices

| Kai entry | What the editor can do | Limits and next steps |
| --- | --- | --- |
| Entwürfe öffnen | Reopen unfinished sponsor updates, review notes and revisions and continue editing. | Other content drafts also appear in Aufgaben. Deleting a chat and discarding a saved record are separate actions. |
| Version vergleichen | Inspect activity, revisions and notification history. Restore eligible profile, story and campaign versions into drafts. | Restored revisions require fresh approval. Coverage varies by content type. |
| Offline erfassen | Prepare the device, save notes with photo or video locally and resume interrupted uploads online. | Transfer creates a private update draft. Keep the device until transfer succeeds. |
| Zweites Gerät einrichten | Approve a pending passkey enrolment request for an additional device from a verified editor session. | First enrolment, lost-device recovery and administrative revocation need operator support. |

### Standard chat interaction

All 15 entries use the same conversation pattern. Show the current choice, input, review or protected action in a widget inside Kai. After a successful step, leave a short muted confirmation above the next widget. Keep earlier messages available when opening a record from a list. A saved editorial change can be expanded to inspect the submitted fields. Completed conversations retain the outcome without replaying controls.

When adding a workflow, use the [shared task card](../src/lib/TaskCard.svelte) and [step confirmations](../src/lib/workflow.ts). Keep the existing server checks. A selection or text suggestion is provisional. Record a successful save, publication or send only after the server confirms it. Never put device codes, payment references or recipient lists into confirmations. Keep device-local offline captures on that device until the editor transfers them.

### Shared actions across workflows

| Editor goal | How it works today |
| --- | --- |
| Start or continue work | Type an instruction or choose a suggestion in **Start**. On a detail page, **Hier weiterarbeiten** carries the selected record into Kai. **Entwurf** returns to the current task. |
| Find pending work | **Aufgaben** lists outstanding items such as unanswered questions, rejected media, imports, drafts and failed cancellations. Select an item to open it. |
| Switch tasks without losing work | Wait for **Gespeichert**. Use **Chats → Fortsetzen** to resume a saved conversation, including after reload. **Abgeschlossen** shows completed conversations as read-only transcripts. Deleting a chat leaves separately saved drafts intact. |
| Edit several fields | Change fields together in the chat widget. Use **Felder im Detail** for additional fields. Review the summary and reopen a field group to correct it. |
| Refine a text proposal | When OpenAI is configured, ask for a change and refine it in the same conversation. For profile edits, Kai includes the current profile story by default. Inspect highlighted additions and deletions before accepting the wording. Keep personal information out of public writing prompts. |
| Translate and compare | From a German original, review proposed Swiss Standard German, English and Greek versions using the language picker. [Translation support](../src/lib/translation.ts) covers profiles, fixed pages, stories, campaigns, shared sponsor updates and public memorial copy. An unavailable translation can use a reviewed German fallback. |
| Approve publication | Save a draft, check the changes and language versions, confirm the review, then inspect the preview. Publishing requires a separate explicit action. Editing a reviewed draft requires fresh approval. Private replies and financial actions follow their own checks. |

**Example · publishing a story.** Choose **Geschichte schreiben**, supply the facts and attribution, then refine the wording. Select **Entwurf speichern und prüfen**. Check each language, confirm the review and select **Zur Vorschau**. Only **Geschichte veröffentlichen** makes the article public.

## Proposed workflows

These are recommendations for the association. Priority reflects the suggested order of delivery. Where part of a workflow already exists, the tables describe the remaining work.

### First customer release

| Priority | Workflow to finish | Customer acceptance test |
| --- | --- | --- |
| 1 | Correct or withdraw published material | Hide an incorrect story or revoke access to an update and its protected attachments. See who may have received it, record a reason, review the correction and explicitly decide whether to notify anyone. Already delivered mail cannot be recalled. |
| 2 | Find and edit the intended record from chat | Ask to change an existing article or campaign by title. Show matching records with dates and status, resolve ambiguity and open the correct version. Today generic story and campaign prompts can start creation. |
| 3 | Manage all unfinished work in one place | Filter drafts by type, see last changes, reopen the exact step and discard with confirmation. Clearly distinguish local edits, saved drafts and chat history. Discarding must leave the published version intact. |
| 4 | Recover from a bad page edit | Compare a fixed page with a known good revision, restore it as a new draft and approve each affected language through normal review. Keep an audit trail. |
| 5 | Finish outstanding translations | List missing or outdated versions by language after a German edit. Open only affected texts, compare, correct, preview and approve without overwriting unaffected manual translations. |
| 6 | Plan the weekly sponsor updates | Find sponsored cats with no recent news and sponsors still waiting for a first update. Start a draft for the selected animal. Use the proposed 30-day pilot window as a configurable reminder, never an automatic send. |
| 7 | Resolve provider exceptions end to end | From an unmatched payment, cancelled sponsorship or affected gift, identify the next action, hand off any refund to the authorised provider, verify settlement and record the outcome once. Prevent duplicate handling. |

**Before accepting customer payments** — demonstrate PayPal and TWINT with the intended provider configuration, including cancellation, refund reconciliation, idempotent retries and the resulting access dates. The [product plan](product-plan.md) requires both integrations. Verify notification delivery, failed-job alerts, editor recovery and a backup restore separately. These are operational launch checks. This audit did not exercise live transactions or send messages.

### Depending on the association’s routine

| Proposed workflow | What would be added |
| --- | --- |
| Connect a live Instagram source | Import new posts reliably, reconnect an expired account and offer manual capture when unavailable. Keep editorial review before publication. |
| Curate the homepage | Select the story and regional highlights, then preview and approve the composition. |
| Maintain location and personality choices | Correct, merge or retire permanent options with permission checks and a record of affected profiles. Preserve historical identities. |
| Reuse public media | Find approved photos, check rights and see every placement before replacement. Keep protected files separate. |

### Later possibilities

- Schedule an approved publication and allow the editor to cancel it before release.
- Apply changes to multiple records after previewing the affected items.
- Build custom page layouts beyond the existing templates.
- Manage search metadata and social sharing previews.
- Delegate editorial permissions across multiple teams.

---

## Comparison with a conventional CMS

WordPress core is the reference here. Other products and plugins differ.

| Typical CMS workflow | KatzenHerz today | Consequence for the association |
| --- | --- | --- |
| [Find, filter, edit, schedule, trash and bulk manage posts](https://wordpress.org/documentation/article/posts-screen/) | Structured animal, story, page and campaign records with editorial review. Search and lifecycle actions vary by type. | Finish cross-type find, resume and withdrawal before adding scheduling or bulk editing. |
| [Browse and reuse a media library](https://wordpress.org/documentation/article/media-library-screen/) | Attachments, permissions, descriptions and offline capture live mainly with individual records. | A reusable public gallery would save time. Protected media needs strict audience separation. |
| [Compare and restore revisions](https://wordpress.org/documentation/article/revisions/) | Selected records restore through a new approval. History includes operational events and notifications. | Extend safe recovery to fixed pages and provide a correction path for protected updates. |
| [Delegate by role and capability](https://wordpress.org/documentation/article/roles-and-capabilities/) | Verified editor access and separate supporter permissions. Device setup is partly assisted. | Keep access recovery documented. A general user and role console can wait for a larger team. |
| Site-specific functionality usually supplied by extensions | Sponsorship eligibility, private timelines, individual replies, gift review, payment exceptions, memorial safeguards and multilingual review. | Preserve these workflows when improving everyday CMS operations. |

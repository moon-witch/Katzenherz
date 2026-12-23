# KatzenHerz assistant · customer launch review

23 December 2026 · [Task registry and routing](../src/lib/workspace.ts) · [Admin actions](../src/routes/%5Blocale=lang%5D/admin/) · [Product goals](product-plan.md)

**Recommendation** — prioritise finding the right record, correcting mistakes and following up with supporters. A volunteer should be able to finish the weekly editorial work from a phone without developer help.

## What an editor can do today

These are all 15 registered tasks. Some open a guided conversation, others open a protected screen or a list where the editor selects a record. The assistant does not independently execute every step. This inventory covers the implemented paths and identifies provider limitations. It is not a live transaction test.

| Assistant entry | Supported work | Boundary or way to resume |
| --- | --- | --- |
| Katze anlegen | Check similar names, enter identity, location, personality, care and availability, add photos, write and translate the profile, preview and approve. | Editors can add permanent location and personality choices. Verify identity before creating a second cat. |
| Profil bearbeiten | Select by name and location, revise several fields, integrate an instruction into the current story, manage up to five photos, descriptions, rights and listing settings. | Inspect highlighted changes and the preview. Use Lebensstatus for a death. |
| Update für Paten | Choose a cat and eligible audience, prepare shared news or an individual update, add photos or video with descriptions and rights, check recipients and publish. | Private notes and individual messages stay outside hosted writing assistance. |
| Instagram prüfen | Match an imported item to animals or region, split or ignore it, prepare a protected update or an eligible public story. | The import path uses sample assets. Reels cannot become public stories. Live ingestion still needs integration and verification. |
| Webseite ändern | Revise and translate predefined sections of Verein, Arbeit, Helfen, Aktuelles and Kontakt. Compare, preview, discard or approve. | Page structure and homepage composition are constrained by templates. |
| Geschichte schreiben | Create a news or impact story with photo, source, attribution and optional campaign association. | To edit an existing article, open its record under Inhalte and use Hier weiterarbeiten. |
| Spendenaktion anlegen | Set purpose, goal, deadline, photo and featured placement, review language versions and publish. | Historic promotions must remain archival. |
| Aktion prüfen | Open a project, inspect contributions, refunds and net progress, edit eligible projects or close one and link a report. | Closed results remain readable. Closing a campaign does not refund payments. |
| Privat antworten | Open a protected conversation, read the thread, check the reply and recipient, send or close the thread. | Separate from publishing an update to all sponsors. |
| Zahlung prüfen | Inspect contribution records, investigate unmatched payments, reconcile available provider evidence and retry failed cancellations. | Simulated provider paths exist. Live settlement and refund issuance cannot be assumed. |
| Lebensstatus prüfen | Record a death privately, stop affected subscriptions, handle retries, review gifts and record personal outreach. Prepare a memorial separately. | Reporting a death never publishes a memorial by itself. |
| Version vergleichen | Inspect activity, revisions and notification history. Restore eligible profile, story and campaign versions into drafts. | Restored revisions require fresh approval. Coverage varies by content type. |
| Offline erfassen | Prepare the device, save notes with photo or video locally and resume interrupted uploads online. | Transfer creates a private update draft. Keep the device until transfer succeeds. |
| Zweites Gerät einrichten | Initiate additional passkey setup from a verified editor session. | First enrolment, lost-device recovery and administrative revocation need operator support. |
| Entwürfe öffnen | Reopen unfinished sponsor updates, review notes and revisions and continue editing. | Other content drafts also appear in Aufgaben. Deleting a chat and discarding a saved record are separate actions. |

**Across tasks** — Start accepts suggestions and typed instructions. Aufgaben surfaces pending work, including unanswered questions, rejected media, imports, drafts and failed cancellations. Chats resumes saved conversations. Hier weiterarbeiten carries the selected record into the assistant. Felder im Detail gives direct access to the underlying fields. Approval and access checks still apply.

[Translation support](../src/lib/translation.ts) covers German originals for profiles, site pages, stories, campaigns, shared sponsor updates and public memorial copy. Editors can review Swiss Standard German, English and Greek suggestions. Missing approved language versions use the German fallback. Hosted text generation requires configuration. Private correspondence and financial decisions remain protected.

## Comparison with a conventional CMS

WordPress core is the reference here. Other products and plugins differ.

| Typical CMS workflow | KatzenHerz today | Consequence for the association |
| --- | --- | --- |
| [Find, filter, edit, schedule, trash and bulk manage posts](https://wordpress.org/documentation/article/posts-screen/) | Structured animal, story, page and campaign records with editorial review. Search and lifecycle actions vary by type. | Finish cross-type find, resume and withdrawal before adding scheduling or bulk editing. |
| [Browse and reuse a media library](https://wordpress.org/documentation/article/media-library-screen/) | Attachments, permissions, descriptions and offline capture live mainly with individual records. | A reusable public gallery would save time. Protected media needs strict audience separation. |
| [Compare and restore revisions](https://wordpress.org/documentation/article/revisions/) | Selected records restore through a new approval. History includes operational events and notifications. | Extend safe recovery to fixed pages and provide a correction path for protected updates. |
| [Delegate by role and capability](https://wordpress.org/documentation/article/roles-and-capabilities/) | Verified editor access and separate supporter permissions. Device setup is partly assisted. | Keep access recovery documented. A general user and role console can wait for a larger team. |
| Site-specific functionality usually supplied by extensions | Sponsorship eligibility, private timelines, individual replies, gift review, payment exceptions, memorial safeguards and multilingual review. | Preserve these workflows when improving everyday CMS operations. |

## Missing or partial workflows for the first customer release

These are recommendations in priority order. Each row describes a customer test for the remaining work.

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

**Conditional on the customer’s routine** — if Instagram is the daily source, prove ingestion and reconnection or document manual capture as the fallback. If volunteers maintain the homepage independently, add previewable controls for story selection and regional highlights. Agree who can correct or merge permanent location and personality choices without changing historic identities. For frequent photo reuse, add a rights-aware public media picker and a way to find all uses before replacing a file.

**Can wait** — scheduled publishing, bulk changes, unrestricted page building, advanced SEO controls and multi-team role management. The initial customer benefits more from reliable correction and recovery, especially for private material.

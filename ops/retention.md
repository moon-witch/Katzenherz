# Monthly record review

The maintainer runs `pnpm exec tsx ops/checks/retention.ts` from the reviewed checkout with DATABASE_URL provided by the secret store. Use a read-only role and a quiet period. Each aggregate has a 15-second timeout. Investigate timeouts separately. The report reads a single database snapshot and emits counts and database bytes including indexes. It excludes media contents, mail text, identifiers and object-store bytes. Record the three bucket sizes and backup volume sizes separately from infrastructure metrics.

Recent means under 30 days, older means 30 through 364 days, and year_plus means at least 365 days. Pending jobs use the due time, including future jobs. Completed jobs use completion time. Drafts and transfers use last update. For staged assets the timestamp estimates the start of the cleanup window from its current deadline, so retries shift this estimate. Attention identifies active work or conservatively protected categories. A zero never authorizes deletion.

| Records | Review owner | Trigger and purpose | Retain and verify |
| --- | --- | --- | --- |
| Job receipts and diagnostic failures | Platform maintainer | Completion or retry exhaustion | Keep operation keys through any archival. Resolve outstanding leases and failed handoffs. Review diagnostic text separately. |
| Notices, invitations and account imports | Donor team | Handoff or withdrawal | Check pending or uncertain mail against delivery logs. Preserve consent, revocation and duplicate prevention. |
| Ledger, cases, transfers and statements | Association lead | Settlement, correction or annual review | Preserve signed evidence, original references, approval and all open disputes. Never infer retention from the payment year alone. |
| Audit and editorial suggestions | Editor and recovery operator | Review completed or access changed | Keep access history, source versions and review decisions. Separate optional suggestion content from decision evidence. |
| Drafts, supporter updates and offline notes | Pascale | Last edit, publication or device change | Reconcile local drafts on the device. Confirm the editor can recover the server version before retirement. |
| Media and transfer metadata | Storage operator | Abandonment or successful attachment | Existing cleanup handles incomplete transfers after seven days, unattached playback after 24 hours and unclaimed imports after seven days. Preserve completed receipts and referenced assets. Check failed claims before retry. |

No new deletion schedule is approved. Keep these records under existing controls until the association records a duration, legal holds, start event, owner, disposal proof and backup expiry for each category. Revisit quarterly. Check restored data against later corrections and withdrawals before reconnecting delivery. Keep archive and production histories separate. Treat the current same-server copies as a shared failure risk. Add independent encrypted storage and a restore rehearsal after launch.

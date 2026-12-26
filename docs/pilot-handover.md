# Weekly pilot handover

Keep completed reports in the restricted operations folder. Use the reviewed checkout with a read-only database role. Do not copy donor details, credentials, query output or message bodies into Git or the public issue tracker.

Run `pnpm exec tsx ops/checks/pilot.ts` with DATABASE_URL from the secret store. The report includes the [retention inventory](../ops/retention.md) from a second read-only snapshot. For the disposable rehearsal only, run `KH_PILOT_REHEARSAL=1 pnpm integration` to write `.local/pilot-synthetic.json`. This report includes deliberate failures and fixture data.

## Read the report

- The reporting week runs Monday to Monday in Zurich. The end is exclusive. Orders count checkouts created that week and their confirmed first payments as of the snapshot. Renewals do not count again. Refunds do not erase a historical conversion.
- News measures first confirmed online monthly payments whose 30-day observation window closed that week. It counts sponsors with a readable update for their first cat in that window. Direct histories and gift buyers are excluded because they do not establish the first online confirmation. Readability reflects withdrawals at report time.
- Coverage counts currently supported living cats on linked accounts. Missing means at least one active supporter has no readable post in the previous 30 days. A private message to one person cannot satisfy everyone.
- Use confirmed / started and reached / eligible within each cohort. Leave zero denominators blank. For a supervised pilot pass an optional argument like `'{"profileSessions":8,"checkoutSessions":3,"medianMinutesFromReceipt":45}'`. Tally eligible profile sessions, the subset starting checkout, and median minutes from photo and notes receipt to approval and publication during that week. Leave unknown effort null. No session tracking is installed.
- Exceptions are open or potentially stale signals as of the run. Reconcile against current state before acting. Small counts stay private. A missing report or timed-out query is not a zero.

## Shift checks

| Signal | Owner and action | Evidence before closure |
| --- | --- | --- |
| Invitations | Donor team compares pending handoffs older than two minutes and uncertain handoffs with mail logs. Confirm only a proven send. | Original timestamp retained, expired invitation still expired, no duplicate |
| Mail | Operator reconciles failed and uncertain mail. Respect muted preferences. After opt-in use a new eligible notice. | Old suppression intact, new notice delivered once |
| Statements and payment cases | Association lead reviews changed evidence, cross-year refunds and duplicate records. Authorize a separate correction. | Prior evidence retained, corrected total and single delivery checked |
| Jobs and offline work | Maintainer inspects exhausted attempts, storage quota and interrupted uploads. Keep the editor tab open until the draft is saved. | Free space, retry once, reopen and verify one saved copy |
| Access | Maintainer revokes lost keys and sessions. Use the enrolled fallback key. | Old session denied, fallback verified, no private cached response |
| Unanswered questions and coverage | Editorial lead assigns private follow-up and missing posts. Check translations and import exceptions separately. | Verify intended recipients and record the next review |

## Private handover record

Record release SHA and image, environment, week, report location, operator and deputy, exception counts, outstanding case references, owner and deadline per exception, restore evidence, device and passkey results, next review date and written go/no-go. Follow the [pilot script](product-plan.md#pilot-script) before live acceptance. Keep the launch on hold for unresolved payment or privacy incidents. Escalate to the association lead. This checklist authorizes no deletion, live charge or external delivery.

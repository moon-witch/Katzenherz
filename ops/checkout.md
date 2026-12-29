# Payment routes and incident checks

The only implemented payment adapter is the local simulator. PayPal simulates CHF and EUR. TWINT is offered for CHF only. The web server requires a loopback origin with no deployment stage. A deployment stage blocks new orders and simulated journal processing. No provider webhook or automatic live renewal is enabled.

## Currency and reporting

The server looks up the connection address in the bundled IP country database. Switzerland defaults to CHF. Other countries and unknown addresses default to EUR. Language is independent. A footer choice lasts one year in the `kh-currency` cookie. Auto removes it. No address is sent to a location service. Review the pinned database when updating dependencies.

Staging expects one trusted reverse proxy. In production set `KH_COUNTRY_PROXY=1` only behind a single ingress that appends the client address to `X-Forwarded-For` and blocks direct access to the application. Test Swiss and non-Swiss connections before enabling live checkout.

New sponsorships start at 15 with suggested amounts of 15, 25 and 50 in either currency. Donors confirm the displayed amount and currency at checkout. Repricing never changes an existing agreement. The original currency stays on receipts, reminders, refunds and contribution changes. Imported bank records remain CHF.

For each accepted EUR payment, use the [ECB CHF per EUR reference rate](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml) from the last published business day **before** the provider settlement date in Europe/Zurich. This gives early and late payments on the same day the same rate. The simulator uses the paid event timestamp. The continuous worker imports the previous 90 days hourly. Rates are append-only. A missing observation within the prior seven days leaves the payment pending for reconciliation. Check feed connectivity and restore any missing historical observations from the ECB archive before retrying.

Migration 0056 keeps native cents in `ledger.amount` and persists `ledger."rateDay"` and rounded `ledger."reportingChf"` in Swiss rappen. Join the day to `ecb_rates.day` to inspect the exact decimal rate. A refund reuses the charge rate and reverses the difference between rounded balances. Campaign totals, member totals and annual evidence use the CHF values. Public EUR campaign figures marked ≈ are estimates at the current reporting rate. Reconciliation compares provider and ledger evidence separately in each original currency.

## Stop new orders

Set `KH_PAUSED_CHECKOUTS` on all web instances and restart them. Use exact comma-separated pairs such as `monthly:TWINT,gift:PayPal`. The purposes are `donation`, `campaign`, `monthly` and `gift`. A malformed nonempty value stops every route. To pause all deliberately, set `all`. Remove the setting to restore the previous local routes. This cannot enable a live provider.

Check both the server response to a stale form (503) and the available methods after reload. A matched idempotent retry may return an existing order. The stop leaves history, staff review, existing payment settlement, refund processing and cancellation available. It does not stop provider-managed renewals. Coordinate suspension of affected agreements with the provider before resuming. Record time, operator, affected routes and outstanding orders privately.

## Adapter contract for PayPal and TWINT

| Operation                             | Local evidence and boundary                                                                                                             | Required provider evidence before activation                                                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guest or member donation and campaign | `giving.pay` validates the beneficiary and revision. `checkout` records integer minor units with currency and a unique request.         | Bind provider account, checkout identity, beneficiary, currency and amount. Confirm by verified event before receipt.                                 |
| Gift purchase                         | The gift form and `giftInput` bind a one-off term, card and recipient to the order.                                                     | Fixed 45, 90 or 180 in CHF or EUR only. Never create a recurring agreement.                                                                           |
| Monthly and direct switch             | `checkout`, contribution terms and `reconcile` bind amount, mandate, period and opt-in.                                                 | Capture consent and provider agreement. One scheduler per agreement. Verify changed amount, lead time and separate confirmation of the first payment. |
| Renewal and arrears                   | `scheduleRenewals` queues notices. The simulator supplies payment events. `scheduleOverdue` waits 336 hours from accepted reminder.     | Verify period identity and refuse duplicate collection. Exercise late, failed and out-of-order events. A reminder never initiates a debit.            |
| Cancellation and revocation           | `cancel` queues a durable stop. `requestCancellation` simulates confirmation.                                                           | Idempotent stop reference, interruption recovery and external confirmation before marking cancelled.                                                  |
| Refund and dispute                    | `reconcile` preserves signed evidence and holds disputed monthly collection for review.                                                 | Authenticate event origin and correlate original charge and amount. Reconcile cross-year corrections with staff.                                      |
| Journal and settlement                | `recordSimulation` scopes event identity to provider and account. `report` compares signed CHF and EUR totals separately by Zurich day. | Independently retrieve provider evidence, including missing events. Compare source totals and full versus incremental results.                        |

On the editor payments page expand **Stand des Zahlungsabgleichs**. Inspect outstanding event count, earliest known arrival, dirty days, last full check and days with unequal totals. An unknown historical arrival time is not proof of freshness. Check individual cases even when totals agree. Reconcile late evidence and recheck affected days before lifting a stop. A successful local comparison proves internal consistency only.

## Merchant boundary

Migration 0064 binds each order to one merchant account and external agreement. Register a trusted server adapter only after sandbox verification. Its verify method must check authenticity, recipient and replay policy and supply provider occurrence times with seconds and timezone. Bind after authenticated order creation. Use receive for durable evidence and syncJournal for recovery. Cancellation retries use the same stop key and require a matching confirmation. The worker currently has no merchant registrations. Keep the simulator isolated and routes paused.

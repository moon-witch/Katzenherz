export const providers = ['PayPal', 'TWINT'] as const
export const purposes = ['donation', 'campaign', 'monthly', 'gift'] as const
export type Purpose = (typeof purposes)[number]
type Provider = (typeof providers)[number]
export function purpose(order: {
  gift?: unknown
  animal: string | null
  campaign: string | null
}): Purpose {
  return order.gift ? 'gift' : order.animal ? 'monthly' : order.campaign ? 'campaign' : 'donation'
}
export function localSimulation(origin: string, stage = process.env.KH_STAGE) {
  return !stage && ['localhost', '127.0.0.1'].includes(new URL(origin).hostname)
}
// A misspelled stop must never silently enable a payment.
export function checkoutRoutes(setting = process.env.KH_PAUSED_CHECKOUTS, currency = 'CHF') {
  const paused = new Set(setting?.trim() ? setting.split(',').map((s) => s.trim()) : [])
  const valid = new Set(purposes.flatMap((p) => providers.map((m) => p + ':' + m)))
  const blocked = [...paused].some((key) => !valid.has(key))
  const enabled = (p: Purpose): Provider[] =>
    providers.filter(
      (m) => (currency === 'CHF' || m === 'PayPal') && !blocked && !paused.has(p + ':' + m),
    )
  return {
    donation: enabled('donation'),
    campaign: enabled('campaign'),
    monthly: enabled('monthly'),
    gift: enabled('gift'),
  }
}
export class CheckoutPaused extends Error {}
export function requireRoute(
  order: Parameters<typeof purpose>[0] & { currency?: string; method: Provider },
) {
  if (
    process.env.KH_STAGE ||
    !checkoutRoutes(undefined, order.currency)[purpose(order)].includes(order.method)
  )
    throw new CheckoutPaused('Checkout paused')
}
export function requireSimulator() {
  if (process.env.KH_STAGE) throw Error('Local payment adapter unavailable')
}

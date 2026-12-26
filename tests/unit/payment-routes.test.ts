import { expect, test, vi } from 'vitest'
import {
  localSimulation,
  checkoutRoutes,
  providers,
  purposes,
  purpose,
  requireSimulator,
  requireRoute,
} from '../../src/lib/server/payments/routes'
test.each(providers)('pause only the named %s route and reject malformed control', (method) => {
  for (const p of purposes) {
    const order = {
      method,
      gift: p === 'gift',
      animal: ['monthly', 'gift'].includes(p) ? 'cat' : null,
      campaign: p === 'campaign' ? 'campaign' : null,
    }
    expect(purpose(order)).toBe(p)
    const map = checkoutRoutes(p + ':' + method)
    for (const target of purposes)
      expect(map[target]).toEqual(providers.filter((m) => target !== p || method !== m))
  }
  expect(Object.values(checkoutRoutes('donation:typo')).flat()).toHaveLength(0)
})
test('real origins and deployed stages never activate the local journal', () => {
  expect(localSimulation('http://localhost:5173')).toBe(true)
  expect(localSimulation('https://katzenherz.ch')).toBe(false)
  for (const stage of ['production', 'staging']) {
    vi.stubEnv('KH_STAGE', stage)
    try {
      expect(localSimulation('http://localhost')).toBe(false)
      expect(() => requireSimulator()).toThrow()
      expect(() => requireRoute({ method: 'PayPal', animal: null, campaign: null })).toThrow()
    } finally {
      vi.unstubAllEnvs()
    }
  }
})

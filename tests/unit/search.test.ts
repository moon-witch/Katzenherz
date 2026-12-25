import { test, expect } from 'vitest'
import { indexPolicy, excerpt, jsonLd } from '../../src/lib/search'
test('canonical pages keep pagination and drop tracking, filters never become canonical pages', () => {
  const policy = (query: string) => indexPolicy('/katzen', new URLSearchParams(query))
  expect(policy('page=3&ref=test')).toMatchObject({ index: true, suffix: '?page=3' })
  expect(policy('page=1&catalogue=1').suffix).toBe('')
  expect(policy('location=Peristeri&page=3').index).toBe(false)
  for (const param of ['filter=archive', 'q=Jaron'])
    expect(indexPolicy('/aktuelles', new URLSearchParams(param)).index).toBe(false)
  for (const path of [
    '/admin',
    '/mein-bereich',
    '/einladung/secret',
    '/schenken',
    '/patenschaft/1',
    '/anmelden',
    '/beitrag/1',
  ])
    expect(indexPolicy(path, new URLSearchParams()).index).toBe(false)
})
test('metadata stays plain text, bounded and safe inside a script', () => {
  const source = '</script><script>alert("cat")</script>'
  expect(jsonLd(source)).not.toContain('<')
  expect(JSON.parse(jsonLd(source))).toBe(source)
  expect(excerpt('  Katze\n   in Chania  ')).toBe('Katze in Chania')
  expect(Array.from(excerpt('🐈'.repeat(200)))).toHaveLength(160)
})

import { leadInput, splitLead } from '../../src/lib/searchCopy'
import { proposeLead } from '../../src/lib/server/kai/assistant'
test('MCP returns a lead for review with no action, private scope, extra fields or altered amounts', async () => {
  const input = leadInput.parse({
    scope: 'campaign',
    language: 'de',
    heading: 'Futter für Chania',
    opening: 'Wir benötigen CHF 300.',
    consent: true,
  })
  for (const bad of [
    { scope: 'update' },
    { scope: 'reply' },
    { consent: false },
    { opening: 'test@example.test' },
    { history: [] },
    { recipient: '123' },
  ]) {
    expect(leadInput.safeParse({ ...input, ...bad }).success).toBe(false)
  }
  const request = (args: unknown) =>
    proposeLead(input, 'test', 'test', { input: null, output: null }, async (_, init) => {
      const body = JSON.parse(String(init?.body))
      expect(body.store).toBe(false)
      expect(body.tools.map((t: { name: string }) => t.name)).toEqual(['propose_public_lead'])
      expect(Object.keys(JSON.parse(body.input)).sort()).toEqual([
        'heading',
        'language',
        'opening',
        'scope',
      ])
      return Response.json({
        status: 'completed',
        output: [
          { name: 'propose_public_lead', type: 'function_call', arguments: JSON.stringify(args) },
        ],
      })
    })
  const copy = { opening: 'Für Futter in Chania benötigen wir CHF 300.' }
  await expect(request(copy)).resolves.toEqual(copy)
  for (const bad of [
    { ...copy, publish: true },
    { opening: 'Wir brauchen CHF 600.' },
    { opening: '<b>CHF 300</b>' },
  ])
    await expect(request(bad)).rejects.toThrow()
  expect(splitLead('Μια γάτα.\n\nΔεύτερη πρόταση.', 'el').rest).toBe('\n\nΔεύτερη πρόταση.')
})

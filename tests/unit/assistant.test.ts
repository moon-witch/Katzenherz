import { expect, test } from 'vitest'
import { suggest, selection } from '../../src/lib/server/kai/assistant'
const data = selection.parse({
  section: 'verein',
  language: 'el',
  version: crypto.randomUUID(),
  notes: 'Test a@example.org +49 12345678 sk-secret https://example.com',
  consent: true,
})
const call = {
  type: 'function_call',
  name: 'propose_wording',
  arguments: JSON.stringify({ text: 'Γεια σας' }),
}
function run(output: unknown[], usage = {} as Parameters<typeof suggest>[3]) {
  return suggest(data, 'synthetic', 'test-model', usage, async (url, init) => {
    expect(String(url)).toBe('https://api.openai.com/v1/responses')
    const body = JSON.parse(String(init?.body))
    expect(body.store).toBe(false)
    expect(JSON.parse(body.input)).toEqual({
      section: 'verein',
      language: 'el',
      notes: 'Test [redacted] [redacted] [redacted] [redacted]',
    })
    expect(body.tools.map((tool: { name: string }) => tool.name)).toEqual(['propose_wording'])
    return Response.json({
      status: 'completed',
      output,
      usage: { input_tokens: 33, output_tokens: 8 },
    })
  })
}
test('selected notes reach a single in-memory wording tool', async () => {
  const usage = { input: null, output: null }
  await expect(run([call], usage)).resolves.toBe('Γεια σας')
  expect(usage).toEqual({ input: 33, output: 8 })
})
test('reject unsolicited actions, duplicate calls and extra data', async () => {
  for (const output of [
    [],
    [call, call],
    [{ ...call, name: 'publish' }],
    [{ ...call, arguments: '{"text":"a","approve":true}' }],
  ])
    await expect(run(output)).rejects.toThrow()
  expect(selection.safeParse({ ...data, actor: 'admin' }).success).toBe(false)
  expect(selection.safeParse({ ...data, consent: false }).success).toBe(false)
})

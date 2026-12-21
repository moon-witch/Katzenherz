// Preload only in the disposable Playwright server. No network access to OpenAI.
if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
process.env.OPENAI_API_KEY = 'synthetic'
const network = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.hostname !== 'api.openai.com') return network(input, init)
  const body = JSON.parse(String(init.body))
  if (
    url.pathname !== '/v1/responses' ||
    body.store !== false ||
    JSON.parse(body.input).notes !== 'Tierschutz'
  )
    return Response.json({ error: { message: 'unavailable' } }, { status: 503 })
  return Response.json({
    status: 'completed',
    output: [
      {
        type: 'function_call',
        name: 'propose_wording',
        arguments: JSON.stringify({ text: 'Ein sicherer Platz für Katzen.' }),
      },
    ],
    usage: { input_tokens: 22, output_tokens: 8 },
  })
}

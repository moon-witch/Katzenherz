// Preload only in the disposable Playwright server. No network access to OpenAI.
if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
process.env.OPENAI_API_KEY = 'synthetic'
const network = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.hostname !== 'api.openai.com') return network(input, init)
  const body = JSON.parse(String(init.body))
  if (body.tool_choice.name === 'plan_editorial_turn') {
    const { instruction, scope } = JSON.parse(body.input)
    if (
      !['Testgeschichte über Luna', 'Bitte kürzer schreiben'].includes(instruction) ||
      !['clarify', 'story'].includes(scope)
    )
      return Response.json({}, { status: 400 })
    const proposal = {
      intent: 'story',
      subject: 'Luna',
      section: '',
      question: 'Wer ist die Autorin?',
      edits: [
        { field: 'title', value: 'Luna in Chania' },
        {
          field: 'story',
          value: scope === 'story' ? 'Luna spielt.' : 'Luna spielt in der Morgensonne.',
        },
        { field: 'location', value: 'Chania' },
      ],
    }
    return Response.json({
      status: 'completed',
      output: [
        { name: 'plan_editorial_turn', type: 'function_call', arguments: JSON.stringify(proposal) },
      ],
    })
  }
  if (
    url.pathname !== '/v1/responses' ||
    body.store !== false ||
    JSON.parse(body.input).notes !== 'Tierschutz'
  )
    return Response.json({ error: { message: 'unavailable' } }, { status: 503 })
  const publicCopy = body.tool_choice.name === 'prepare_public_copy'
  if (
    publicCopy &&
    JSON.stringify(JSON.parse(body.input)) !==
      JSON.stringify({ section: 'profile', language: 'de', notes: 'Tierschutz' })
  )
    return Response.json({}, { status: 400 })
  return Response.json({
    status: 'completed',
    output: [
      {
        type: 'function_call',
        name: publicCopy ? 'prepare_public_copy' : 'propose_wording',
        arguments: JSON.stringify({
          ...(publicCopy ? { title: 'Testvorschlag' } : {}),
          text: 'Ein sicherer Platz für Katzen.',
        }),
      },
    ],
    usage: { input_tokens: 22, output_tokens: 8 },
  })
}

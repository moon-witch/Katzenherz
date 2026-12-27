// Preload only in the disposable Playwright server. No network access to OpenAI.
if (!process.env.DATABASE_URL?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
process.env.OPENAI_API_KEY = 'synthetic'
const network = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.hostname !== 'api.openai.com') return network(input, init)
  const body = JSON.parse(String(init.body))
  if (body.text?.format?.name === 'cat_coat') {
    const images = body.input[0].content
    if (
      body.store !== false ||
      images.length !== 3 ||
      !images.every(
        (i) => i.type === 'input_image' && i.image_url.startsWith('data:image/webp;base64,'),
      )
    )
      return Response.json({}, { status: 400 })
    return Response.json({
      object: 'response',
      model: body.model,
      status: 'completed',
      output: [
        {
          type: 'message',
          role: 'assistant',
          content: [
            { type: 'output_text', text: JSON.stringify({ evidence: 'clear', coat: 'tabby' }) },
          ],
        },
      ],
      usage: { input_tokens: 300, output_tokens: 8 },
    })
  }
  if (body.text?.format?.name === 'proofread') {
    const { text } = JSON.parse(body.input)
    const fixes =
      text === 'Eine Katzze' ? [{ original: 'Katzze', context: text, replacement: 'Katze' }] : []
    return Response.json({
      object: 'response',
      status: 'completed',
      output: [
        {
          type: 'message',
          role: 'assistant',
          content: [{ type: 'output_text', text: JSON.stringify({ fixes }) }],
        },
      ],
    })
  }
  if (body.tool_choice.name === 'propose_public_lead') {
    const source = JSON.parse(body.input)
    if (
      source.opening !== 'In Chania spielt sie.' ||
      source.heading !== 'Test Kai Mond' ||
      JSON.stringify(source).includes('Zweiter Satz')
    )
      return Response.json({}, { status: 400 })
    return Response.json({
      status: 'completed',
      output: [
        {
          name: 'propose_public_lead',
          type: 'function_call',
          arguments: JSON.stringify({ opening: 'Mond spielt in Chania.' }),
        },
      ],
    })
  }
  if (body.tool_choice.name === 'draft_translation') {
    const { source } = JSON.parse(body.input)
    if (source.title === 'Fixture Translation')
      await new Promise((resolve) => setTimeout(resolve, 400))
    const copies = Object.fromEntries(
      ['de-CH', 'en', 'el'].map((lang) => [
        lang,
        Object.fromEntries(
          Object.entries(source).map(([field, text]) => [
            field,
            text === 'Luna spielt.'
              ? { 'de-CH': 'Luna spielt.', en: 'Luna is playing.', el: 'Η Λούνα παίζει.' }[lang]
              : lang + ' ' + text,
          ]),
        ),
      ]),
    )
    return Response.json({
      status: 'completed',
      output: [
        { name: 'draft_translation', type: 'function_call', arguments: JSON.stringify(copies) },
      ],
      usage: { input_tokens: 40, output_tokens: 90 },
    })
  }
  if (body.tool_choice.name === 'plan_editorial_turn') {
    const { instruction, scope, history, focus } = JSON.parse(body.input)
    const chat = history.map((m) => m.text).join('\n')
    if (scope === 'profile' && focus === 'story') {
      const { profile } = JSON.parse(body.input)
      if (
        profile?.name !== 'Nino' ||
        profile.location !== 'Patras' ||
        !profile.story.startsWith('Synthetisches Testprofil') ||
        !body.instructions.includes('entire revised story') ||
        (instruction === 'Kürzer bitte' && !chat.includes('besonders gerne Fisch'))
      )
        return Response.json({}, { status: 400 })
      const detail =
        instruction === 'Kürzer bitte' ? 'Nino liebt Fisch.' : 'Nino isst besonders gerne Fisch.'
      const value = profile.story.includes('Am Abend')
        ? profile.story.replace('Am Abend', detail + ' Am Abend').replace('schläft', 'ruht')
        : profile.story + ' · ' + detail
      return Response.json({
        status: 'completed',
        output: [
          {
            name: 'plan_editorial_turn',
            type: 'function_call',
            arguments: JSON.stringify({
              intent: 'profile',
              subject: 'Nino',
              section: '',
              question: '',
              edits: [{ field: 'story', value }],
            }),
          },
        ],
      })
    }
    if (scope === 'newCat') {
      if (
        focus !== 'story' ||
        ![
          'Katze anlegen',
          'Luna',
          'Chania',
          'Wie heisst die Katze?',
          'Welchen Ort soll ich angeben?',
        ].every((x) => chat.includes(x))
      )
        return Response.json({}, { status: 400 })
      const shorter = instruction === 'Kürzer bitte'
      if (
        shorter &&
        !['Sie spielt im Hof', 'Luna spielt im Hof in Chania'].every((x) => chat.includes(x))
      )
        return Response.json({}, { status: 400 })
      await new Promise((resolve) => setTimeout(resolve, 500))
      return Response.json({
        status: 'completed',
        output: [
          {
            name: 'plan_editorial_turn',
            type: 'function_call',
            arguments: JSON.stringify({
              intent: 'newCat',
              subject: 'Chania',
              section: '',
              question: 'Wie heisst die Katze?',
              edits: [
                { field: 'name', value: 'Chania' },
                {
                  field: 'story',
                  value: shorter ? 'Luna spielt.' : 'Luna spielt im Hof in Chania.',
                },
              ],
            }),
          },
        ],
      })
    }
    if (
      scope === 'story' &&
      (!chat.includes('Testgeschichte über Luna') ||
        !chat.includes('Luna spielt in der Morgensonne.'))
    )
      return Response.json({}, { status: 400 })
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

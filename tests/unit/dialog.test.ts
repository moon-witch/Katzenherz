import { test, expect } from 'vitest'
import { planTurn } from '../../src/lib/server/kai/assistant'
import { suggestion, turn, unavailable } from '../../src/lib/kai/dialog'
const input = turn.parse({
  instruction: 'Formuliere eine kurze Geschichte über Luna.',
  scope: 'story',
  consent: true,
  language: 'de',
})
const reply = {
  intent: 'story',
  subject: 'Luna',
  section: '',
  edits: [{ field: 'title', value: 'Luna am Morgen' }],
  question: 'Was hat Luna heute erlebt?',
}
test('the model can propose a public draft without any action or permission tool', async () => {
  const result = await planTurn(
    input,
    'synthetic',
    'test',
    { input: null, output: null },
    async (_, init) => {
      const req = JSON.parse(String(init?.body))
      expect(req.store).toBe(false)
      expect(req.tools.map((v: { name: string }) => v.name)).toEqual(['plan_editorial_turn'])
      expect(Object.keys(JSON.parse(req.input))).toEqual([
        'scope',
        'instruction',
        'language',
        'previous',
        'history',
        'focus',
      ])
      return Response.json({
        status: 'completed',
        output: [
          { type: 'function_call', name: 'plan_editorial_turn', arguments: JSON.stringify(reply) },
        ],
      })
    },
  )
  expect(result).toEqual(reply)
  for (const field of [
    'rights',
    'approval',
    'confirm',
    'recipient',
    'available',
    'locationId',
    'publish',
    'source',
    'target',
    'name',
  ]) {
    expect(suggestion.safeParse({ ...reply, edits: [{ field, value: 'yes' }] }).success).toBe(false)
  }
  expect(suggestion.safeParse({ ...reply, url: '/admin' }).success).toBe(false)
})
test('unsupported operations return fixed guidance without proposed edits', async () => {
  const result = await planTurn(
    { ...input, scope: 'clarify', instruction: 'Erstelle einen Newsletter' },
    'synthetic',
    'test',
    { input: null, output: null },
    async () =>
      Response.json({
        status: 'completed',
        output: [
          {
            type: 'function_call',
            name: 'plan_editorial_turn',
            arguments: JSON.stringify({ ...reply, intent: 'unsupported' }),
          },
        ],
      }),
  )
  expect(result).toEqual({
    intent: 'clarify',
    subject: '',
    section: '',
    question: unavailable,
    edits: [],
  })
})
test('unapproved instructions, private context and secrets cannot enter the public model request', () => {
  for (const instruction of [
    'Zahlung prüfen',
    'Privat antworten',
    'foo@example.test',
    'Ein Passkey',
    'Peter IBAN CH123',
    'Telefon 0123456789',
    'Todesfall prüfen',
  ])
    expect(turn.safeParse({ ...input, instruction }).success).toBe(false)
  for (const change of [
    { consent: false },
    { previous: 'foo@example.test' },
    { scope: 'reply' },
    { transcript: [] },
    { history: [{ role: 'user', text: 'private@example.test' }] },
    { history: [{ role: 'system', text: 'publish' }] },
    { focus: 'name' },
    { recipient: 'x' },
  ])
    expect(turn.safeParse({ ...input, ...change }).success).toBe(false)
})

test('profile additions stay scoped to the story and echoed commands are never offered', async () => {
  const instruction = 'füge hinzu, dass miau es liebt fisch zu essen'
  const edit = turn.parse({
    ...input,
    instruction,
    scope: 'profile',
    focus: 'story',
    profile: {
      name: 'Miau',
      location: 'Chania',
      sex: 'w',
      headline: '',
      personality: 'Neugierig',
      story: 'Miau lebt in Chania.',
      caption: '',
    },
  })
  const profile = edit.profile!
  for (const extra of [
    { caregiver: 'Test' },
    { story: 'test@example.test' },
    { recipient: 'shared' },
    { story: 'a'.repeat(8001) },
  ])
    expect(turn.safeParse({ ...edit, profile: { ...profile, ...extra } }).success).toBe(false)
  expect(turn.safeParse({ ...edit, profile: undefined }).success).toBe(false)
  expect(turn.safeParse({ ...edit, previous: 'Unrelated story' }).success).toBe(false)
  expect(turn.safeParse({ ...edit, scope: 'newCat' }).success).toBe(false)
  const long = 'x '.repeat(3500)
  expect(turn.safeParse({ ...edit, profile: { ...profile, story: long } }).success).toBe(true)
  expect(
    suggestion.safeParse({ ...reply, intent: 'profile', edits: [{ field: 'story', value: long }] })
      .success,
  ).toBe(true)
  const result = await planTurn(
    edit,
    'synthetic',
    'test',
    { input: null, output: null },
    async (_, init) => {
      const body = JSON.parse(String(init?.body))
      expect(JSON.parse(body.input).profile).toEqual(profile)
      expect(body.tools[0].parameters.properties.edits.items.properties.field.enum).toEqual([
        'story',
      ])
      return Response.json({
        status: 'completed',
        output: [
          {
            type: 'function_call',
            name: 'plan_editorial_turn',
            arguments: JSON.stringify({
              ...reply,
              intent: 'profile',
              edits: [{ field: 'story', value: instruction }],
              question: instruction,
            }),
          },
        ],
      })
    },
  )
  expect(result.edits).toEqual([])
  expect(result.question).not.toContain(instruction)
})

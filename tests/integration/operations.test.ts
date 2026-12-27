import { drizzle } from 'drizzle-orm/postgres-js'
import { record } from '../../src/lib/server/supporters/direct'
import {
  invitationProof,
  executeInvitation,
} from '../../src/lib/server/supporters/approvedInvitation'
import { afterAll, test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { withKai, kaiSearch, kaiPreview, kaiInvite } from '../../src/lib/server/kai/operations'
import { searchCats } from '../../src/lib/server/supporters/audience'
import { operationPath } from '../../src/lib/kai/operations'

if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
drizzle(sql)
afterAll(() => sql.end())
const uuid = () => crypto.randomUUID()
async function editor() {
  const [{ actor }] = await sql`select "userId" actor from staff where active`
  const sid = uuid()
  await sql`insert into sessions(id,"userId",token,"expiresAt")values(${sid},${actor},${uuid()},now()+interval '1 hour')`
  await sql`insert into passkeys(id,"userId","publicKey",counter)values(${actor},${actor},${actor},0) on conflict do nothing`
  await sql`insert into elevated(session,credential)values(${sid},${actor})`
  return {
    origin: 'https://preview.example.test',
    db: { $client: sql },
    editor: actor,
    sid,
    requestId: uuid(),
  } as unknown as App.Locals
}
test('Kai discovery, bounded manual parity, active direct sponsors and session revocation', async () => {
  const locals = await editor(),
    cat = uuid(),
    donor = uuid()
  await sql`insert into locations(name) values('Chania') on conflict do nothing`
  await sql`insert into animals(id,name,sex,"locationId",listed) select ${cat},'000 Pilot','w',id,true from locations where name='Chania'`
  await sql`insert into direct_donors(id,email,name,language,address,phone,history,member,accepted,delivery)values(${donor},${locals.editor + '@example.test'},'Example','de','','','[]',${locals.editor!},now(),'accepted')`
  await sql`insert into direct_sponsorships(donor,animal,amount,starts)values(${donor},${cat},1500,current_date-10)`
  expect(operationPath('Welche Katzen auf Kreta haben momentan weniger als drei Paten?')).toBe(
    '/katzen/paten?kai=1&region=crete&below=3',
  )
  const input = { region: 'crete', below: 3, offset: 0 } as const
  const { schedule } = await import('../../src/lib/server/kai/kaiWork')
  const planned = async () => (await schedule(sql)).find((row) => row.id === cat)
  expect(await planned()).toBeUndefined()
  await sql`update direct_sponsorships set starts=current_date-45 where donor=${donor}`
  expect(await planned()).toMatchObject({ total: 1 })
  const { sponsors, sponsorship, getCat, farewell } =
    await import('../../src/lib/server/kai/relationshipTools')
  await withKai(locals, async (c) => {
    const catInfo = await getCat.call(c, { animal: cat })
    expect(catInfo.location).toBe('Chania')
    const roster = await sponsors.call(c, { animal: cat, offset: 0 })
    expect(roster.active).toBe(1)
    const details = await sponsorship.call(c, {
      animal: cat,
      relationship: roster.items[0].relationship,
    })
    expect(details.amount).toBe(1500)
    expect(JSON.stringify([roster, details])).not.toContain(locals.editor)
    const [{ today }] = await sql`select (now() at time zone 'Europe/Zurich')::date::text today`
    expect(await farewell.call(c, { animal: cat, day: today })).toMatchObject({
      direct: 1,
      sponsor: 0,
      gifts: 0,
    })
    expect(await sql`select from followups where animal=${cat}`).toHaveLength(0)
  })
  const result = await kaiSearch(locals, input)
  expect(result).toEqual(await searchCats(locals, input))
  expect(result.cats.find((c) => c.id === cat)?.active).toBe(1)
  expect(JSON.stringify(result)).not.toContain(locals.editor)
  expect((await kaiSearch(locals, { ...input, below: 1 })).cats.some((c) => c.id === cat)).toBe(
    false,
  )
  expect(
    operationPath('Bereite für alle bisherigen Paten von Luna eine persönliche Nachricht vor.'),
  ).toContain('name=Luna')
  const before = await sql`select count(*) from notices`
  expect(await kaiPreview(locals, { animal: cat })).toMatchObject({ active: 1, past: 0 })
  await sql`update direct_sponsorships set ends=current_date-2 where donor=${donor}`
  expect(await planned()).toBeUndefined()
  const preview = await kaiPreview(locals, { animal: cat })
  expect(preview).toMatchObject({ active: 0, past: 1 })
  expect(JSON.stringify(preview)).not.toContain('@')
  expect(await sql`select count(*) from notices`).toEqual(before)
  await withKai(locals, async (client) => {
    expect((await client.listTools()).tools.map((t) => t.name).sort()).toEqual(
      [
        'search_cats',
        'get_cat',
        'list_sponsors',
        'get_sponsorship',
        'preview_affected_sponsors',
        'prepare_farewell',
        'prepare_invitation',
        'investigate_payment',
        'get_payment_history',
        'list_pending_tasks',
        'prepare_annual_certificates',
        'preview_publication',
      ].sort(),
    )
    await sql`delete from elevated where session=${locals.sid!}`
    expect((await client.callTool({ name: 'search_cats', arguments: input })).isError).toBe(true)
  })
})
async function reviewed(locals: App.Locals) {
  const [{ id }] =
    await sql`insert into direct_donors(email,name,language,address,phone,history) values(${uuid() + '@example.test'},'Example','de','','','[]') returning id`
  const row = (await record(sql, id))!
  return {
    id,
    input: { version: row.version, proof: invitationProof(locals, row), confirm: 'yes' as const },
  }
}
test('only a reviewed session may send one invitation, even across concurrent interfaces', async () => {
  const locals = await editor()
  const { input, id } = await reviewed(locals)
  const { prepareInvite } = await import('../../src/lib/server/kai/relationshipTools')
  expect(
    await withKai(locals, (c) => prepareInvite.call(c, { donor: id, version: input.version })),
  ).toMatchObject({
    eligible: true,
    agreements: 0,
    preview: { text: expect.stringContaining('https://preview.example.test/de/mein-bereich') },
  })
  expect(await sql`select from invitation_attempts where donor=${id}`).toHaveLength(0)
  let sent = 0
  const send = async () => {
    sent++
    return { accepted: ['fixture'] }
  }
  await withKai(locals, async (client) => {
    expect((await client.listTools()).tools.map((t) => t.name)).not.toContain(
      'send_reviewed_invitation',
    )
  })
  expect(await kaiInvite(await editor(), input, send)).toBeUndefined()
  const results = await Promise.all([
    kaiInvite(locals, input, send),
    executeInvitation(locals, input, send),
  ])
  expect(results[0]?.attempt).toBeTruthy()
  expect(results[0]?.attempt).toEqual(results[1]?.attempt)
  expect(await kaiInvite(locals, input, send)).toMatchObject({ donor: id, outcome: 'accepted' })
  expect(sent).toBe(1)
  expect(
    await sql`select from audit where request=${input.version} and actor=${locals.editor!} and target=${id} and action='direct-sent'`,
  ).toHaveLength(1)
})
test('changed recipients, revoked sessions and uncertain delivery never trigger an automatic resend', async () => {
  const locals = await editor()
  const changed = await reviewed(locals)
  await sql`update direct_donors set email=${uuid() + '@example.test'} where id=${changed.id}`
  let attempts = 0
  const interrupt = async () => {
    attempts++
    throw Error('interrupted')
  }
  expect(await kaiInvite(locals, changed.input, interrupt)).toBeUndefined()
  expect(attempts).toBe(0)
  const lost = await reviewed(locals)
  for (let i = 0; i < 2; i++)
    expect((await kaiInvite(locals, lost.input, interrupt))?.outcome).toBe('uncertain')
  const revoked = await reviewed(locals)
  await sql`delete from elevated where session=${locals.sid!}`
  expect(await kaiInvite(locals, revoked.input, interrupt)).toBeUndefined()
  expect(attempts).toBe(1)
})
test('task, annual and financial MCP results suppress contacts and compare historical terms', async () => {
  const locals = await editor(),
    order = uuid()
  const { annual, pending, history, investigate } =
    await import('../../src/lib/server/kai/reviewTools')
  await sql`insert into payment_orders(id,request,payer,animal,method,rappen,locale) values(${order},gen_random_uuid(),${locals.editor!},'00000000-0000-4000-8000-000000000010','TWINT',1500,'de')`
  await sql`insert into contribution_terms(contract,effective_period,amount) values(${order},2,2500)`
  for (const period of [1, 2])
    await sql`insert into local_provider_events(id,reference,intent,method,account,currency,amount,kind,period,occurred)values(gen_random_uuid(),gen_random_uuid()::text,${order},'TWINT','kh-local','CHF',1500,'paid',${period},now())`
  await withKai(locals, async (client) => {
    const review = await investigate.call(client, { order })
    expect(review.examples).toEqual([{ period: 2, expected: 2500, received: 1500 }])
    expect((await history.call(client, { order })).entries).toBe(0)
    await sql`insert into ledger(event,reference,intent,period,amount,currency,accepted) select id,reference,intent,period,amount,currency,true from local_provider_events where intent=${order} and period=1`
    expect(await history.call(client, { order })).toMatchObject({
      entries: 1,
      net: 1500,
      months: [{ net: 1500 }],
    })
    expect(operationPath('Bereite den Jahresabschluss für 2025 vor')).toBe(
      '/beitraege/jahresabschluss?year=2025',
    )
    expect(operationPath('Wie viele Paten hat Luna?')).toBe('/katzen/paten/details?name=Luna')
    expect(operationPath('Wie viele Paten hat kontakt@example.test?')).toBeUndefined()
    const tasks = await pending.call(client, {})
    expect(tasks.groups.reduce((n, g) => n + g.count, 0)).toEqual(tasks.total)
    const batch = await annual.call(client, { year: 2026 })
    expect(JSON.stringify([batch, review, tasks])).not.toContain('@')
    expect(
      (
        await client.callTool({
          name: 'prepare_annual_certificates',
          arguments: { year: 2026, approve: true },
        })
      ).isError,
    ).toBe(true)
  })
})
test('scoped Kai draft tools enforce versions and cannot approve or publish', async () => {
  const locals = await editor()
  const { blank } = await import('../../src/lib/profile')
  const { kaiProfile, kaiArticle } = await import('../../src/lib/server/kai/editorialTools')
  const { publication } = await import('../../src/lib/server/kai/reviewTools')
  const id = uuid(),
    entry = uuid()
  const content = { ...blank, name: 'Pilot', location: 'Athen', story: 'Test' }
  const first = await kaiProfile(locals, { id, content, base: null, version: null }, new FormData())
  const update = { id, content: { ...content, story: 'Neu' }, base: null, version: first.version }
  const revised = await kaiProfile(locals, update, new FormData())
  expect(revised.version).not.toBe(first.version)
  await expect(kaiProfile(locals, update, new FormData())).rejects.toThrow()
  const fields = new FormData()
  for (const [key, value] of Object.entries({
    version: '',
    title: 'Test',
    byline: 'Team',
    location: 'Kreta',
    story: 'Artikel',
    confirm: 'publish',
  }))
    fields.set(key, value)
  const article = await kaiArticle(locals, entry, fields)
  await withKai(locals, async (client) => {
    await expect(publication.call(client, { version: first.version })).rejects.toThrow()
    for (const version of [revised.version, article.version]) {
      const preview = await publication.call(client, { version })
      expect(preview.changed).toContain('story')
      expect(preview.reviewed).toBe(false)
    }
  })
  expect(await sql`select from animals where id=${id}`).toHaveLength(0)
  expect(await sql`select from published_stories where entry=${entry}`).toHaveLength(0)
  await sql`delete from elevated where session=${locals.sid!}`
  await expect(kaiArticle(locals, uuid(), fields)).rejects.toThrow()
})
test('MCP translation validates scope before transmission and rejects late responses after revocation', async () => {
  const locals = await editor()
  const { translateContent } = await import('../../src/lib/server/kai/translateContent')
  const source = { story: 'Luna schläft.' }
  const input = { scope: 'profile', source, version: '' } as const
  const copies = {
    'de-CH': source,
    en: { story: 'Luna sleeps.' },
    el: { story: 'Η Λούνα κοιμάται.' },
  }
  let sent = 0
  const call = (value: Parameters<typeof translateContent>[1]) =>
    translateContent(
      locals,
      value,
      'synthetic',
      'test',
      { input: null, output: null },
      async () => {
        sent++
        if (sent === 2) await sql`delete from elevated where session=${locals.sid!}`
        return Response.json({
          status: 'completed',
          output: [
            { name: 'draft_translation', type: 'function_call', arguments: JSON.stringify(copies) },
          ],
        })
      },
    )
  await expect(call({ ...input, source: { story: 'private@example.test' } })).rejects.toThrow()
  await expect(call({ ...input, scope: 'update', task: uuid(), version: uuid() })).rejects.toThrow()
  expect(sent).toBe(0)
  expect(await call(input)).toEqual(copies)
  await expect(call(input)).rejects.toThrow()
  expect(sent).toBe(2)
})

test('removing a story cover clears the draft image and captions without altering the published version', async () => {
  const { changeStory, workingStory, published } =
    await import('../../src/lib/server/content/stories')
  const locals = await editor()
  const entry = uuid(),
    photo = uuid()
  const content = {
    title: 'Foto',
    story: 'Test',
    location: 'Chania',
    byline: 'Redaktion',
    source: '',
    caption: 'Testbild',
    alt: 'Katze',
  }
  const [live] =
    await sql`insert into story_revisions(entry,author,content,photo,checksum,approval,review,published) values(${entry},${locals.editor!},${JSON.stringify({ ...content, translations: {} })}::jsonb,${photo},${uuid()},gen_random_uuid(),'{}',now()) returning version`
  const fields = new FormData()
  for (const [key, value] of Object.entries(content)) fields.set(key, value)
  fields.set('version', live.version)
  fields.set('removePhoto', 'on')
  fields.set('photo', new File(['test'], 'test.jpg'))
  await expect(changeStory(locals, entry, fields, 'save')).rejects.toMatchObject({ status: 422 })
  fields.delete('photo')
  await changeStory(locals, entry, fields, 'save')
  expect(await workingStory(sql, entry)).toMatchObject({
    photo: null,
    checksum: null,
    content: { alt: '', caption: '', story: 'Test' },
  })
  expect(await published(sql, entry)).toMatchObject({ version: live.version, image: true })
})

test('recent tasks skip previews and lookups before limiting while personal history keeps named steps', async () => {
  const { readActivity } = await import('../../src/lib/server/kai/activity')
  const { activity } = await import('../../src/lib/editorial/activity')
  const locals = await editor()
  const actor = locals.editor!
  const secret = uuid()
  const completed = [
    'profile-published',
    'story-publish',
    'kai-releaseHome',
    'direct-sent',
    'question-answered',
  ]
  const history = [
    'profile-draft',
    'story-review',
    'kai-compose',
    'get_cat',
    'direct-invite',
    'direct-failed',
    'editor-verified',
  ]
  const actions = [...completed, ...history, 'new-unclassified-operation']
  const ids: string[] = []
  for (const [i, action] of actions.entries()) {
    const [row] =
      await sql`insert into audit(actor,action,at,target,request,summary) values(${actor},${action},now()+${i + 1} * interval '1 minute',${secret},gen_random_uuid(),${secret}) returning id`
    ids.push(row.id)
  }
  const recent = await readActivity(locals, 5, { completedOnly: true })
  expect(recent.map((r) => r.action)).toEqual(completed.toReversed())
  const first = await readActivity(locals, 4)
  const next = await readActivity(locals, 3, { before: first[3].id })
  expect([...first, ...next].map((r) => r.action)).toEqual(history.toReversed())
  expect(JSON.stringify([...first, ...next, ...recent])).not.toContain(secret)
  expect(activity(next[2].action).label).toBe('Profilentwurf gespeichert')
  expect((await readActivity(locals, 1, { event: ids[7] }))[0].action).toBe('kai-compose')
  expect(await readActivity({ ...locals, editor: uuid() }, 1, { event: ids[7] })).toEqual([])
})

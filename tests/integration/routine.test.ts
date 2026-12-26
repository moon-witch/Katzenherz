import { drizzle } from 'drizzle-orm/postgres-js'
import { catalogue } from '../../src/lib/server/catalogue'
import { workingCopy } from '../../src/lib/server/animals/publication'
import { blank } from '../../src/lib/profile'
import { afterAll, expect, test } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { connect, pull, expireImports } from '../../src/lib/server/imports/instagramLive'
import { profileOptions } from '../../src/lib/server/animals/profileOptions'
import {
  affected,
  maintain,
  stamp,
  prepareHome,
  releaseHome,
  composition,
} from '../../src/lib/server/kai/routine'
if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
const sql = postgres(local.DATABASE_URL)
afterAll(() => sql.end())
const actor = '00000000-0000-4000-8000-000000000001'
test('Instagram fixtures pin identity, resume pages, deduplicate and keep media private', async () => {
  let user = '123',
    denied = false,
    offline = false,
    downloads = 0
  const send: typeof fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.hostname === 's.cdninstagram.com') {
      expect(init?.headers).toBeUndefined()
      downloads++
      return new Response('fixture')
    }
    expect(url.hostname).toBe('graph.instagram.com')
    if (denied) return Response.json({ error: { code: 190 } }, { status: 400 })
    if (url.pathname.endsWith('/me'))
      return Response.json({ user_id: user, username: 'katzenherz2020' })
    if (offline) throw Error('offline')
    const item = {
      id: '123456789',
      timestamp: new Date(Date.now() + 1000).toISOString(),
      media_url: 'https://s.cdninstagram.com/fixture',
      media_type: 'IMAGE',
    }
    return Response.json(
      url.searchParams.get('after')
        ? { data: [item, { ...item, id: '123456790', media_url: 'https://untrusted.invalid/img' }] }
        : {
            data: [item, { ...item, id: '123456788', timestamp: '2010-01-01T00:00:00Z' }],
            paging: { next: 'ignored', cursors: { after: 'page2' } },
          },
    )
  }
  const asset = async (_file: File, id = String(crypto.randomUUID())) => ({ id, checksum: 'test' })
  const sync = () =>
    pull(
      sql,
      'fixture',
      { prepare: asset, uploadVideo: asset, videoSource: async () => new Uint8Array() },
      send,
    )
  const link = () => sql.begin((tx) => connect(tx, 'fixture', send))
  await link()
  expect(await sync()).toBe(true)
  offline = true
  await expect(sync()).rejects.toThrow()
  expect((await sql`select cursor from kai_instagram`)[0].cursor).toBe('page2')
  offline = false
  expect(await sync()).toBe(false)
  expect(downloads).toBe(1)
  const rows =
    await sql`select media,closed from instagram_posts where source like 'meta-%' order by source`
  expect(rows).toHaveLength(2)
  expect(rows[0].closed).toBeNull()
  expect(rows[0].media[0]).toMatch(/^photo:/)
  expect(rows[1].media).toEqual(['unavailable'])
  expect(await sql`select from instagram_targets where source like 'meta-%'`).toHaveLength(0)
  denied = true
  await expect(sync()).rejects.toThrow()
  expect((await sql`select denied from kai_instagram`)[0].denied).toBe(true)
  denied = false
  user = '456'
  await expect(link()).rejects.toThrow()
  user = '123'
  await link()
  expect(await sync()).toBe(true)
  expect(downloads).toBe(1)
})
test('home preview cannot silently replace a later approval or pin unpublished stories', async () => {
  const f = new FormData()
  f.set('base', '')
  f.set('story', crypto.randomUUID())
  const draft = () => sql.begin((tx) => prepareHome(tx, actor, f))
  await expect(draft()).rejects.toMatchObject({ status: 409 })
  f.delete('story')
  const first = await draft(),
    stale = await draft()
  await sql.begin((tx) => releaseHome(tx, actor, first))
  await expect(sql.begin((tx) => releaseHome(tx, actor, stale))).rejects.toMatchObject({
    status: 409,
  })
  expect((await composition(sql)).base).toBe(first)
})
test('choice changes require a fresh usage check and retain the audit history', async () => {
  const change = async (prior: string, operation: string, replacement: string, stale = false) => {
    const f = new FormData()
    const rows = await affected(sql, 'personality', prior)
    for (const [key, value] of Object.entries({
      field: 'personality',
      prior,
      operation,
      replacement,
      stamp: stale ? 'old' : stamp(rows),
    }))
      f.set(key, value)
    return sql.begin((tx) => maintain(tx, actor, f))
  }
  await expect(change('Ruhig', 'retire', '', true)).rejects.toMatchObject({ status: 409 })
  await change('Ruhig', 'correct', 'ruhig')
  await change('ruhig', 'correct', 'Ruhig')
  await expect(change('Ruhig', 'correct', 'Freundlich')).rejects.toMatchObject({
    status: 422,
    body: { message: expect.stringContaining('Zusammenführen') },
  })
  await change('Ruhig', 'correct', 'Gelassen')
  await change('Gelassen', 'merge', 'Freundlich')
  await change('Freundlich', 'retire', '')
  const list = (await profileOptions(sql)).personality
  for (const value of ['Ruhig', 'Gelassen', 'Freundlich']) expect(list).not.toContain(value)
  expect(await sql`select from kai_options where actor=${actor}`).toHaveLength(5)
})
test('a location correction can be reversed for all live cats and drafts without changing text', async () => {
  const animal = crypto.randomUUID()
  await sql`insert into locations(name) values('Chania') on conflict do nothing`
  await sql`insert into animals(id,name,sex,"locationId",listed) select ${animal},'Test','w',id,false from locations where name='Chania'`
  await sql`insert into profile_drafts(animal,author,approval,content)values(${animal},${actor},gen_random_uuid(),'{"location":"Chania","story":"Keep"}')`
  for (const [prior, replacement] of [
    ['Chania', 'Chaniaa'],
    ['Chaniaa', 'chania'],
    ['chania', 'Chania'],
  ]) {
    const fields = new FormData()
    const rows = await affected(sql, 'location', prior)
    for (const [k, v] of Object.entries({
      field: 'location',
      operation: 'correct',
      prior,
      replacement,
      stamp: stamp(rows),
    }))
      fields.set(k, v)
    await sql.begin((tx) => maintain(tx, actor, fields))
    expect((await profileOptions(sql)).location).toContain(replacement)
    const [live] =
      await sql`select l.name,d.content,d.approval from animals a join locations l on a."locationId"=l.id join profile_drafts d on d.animal=a.id where a.id=${animal}`
    expect(live).toMatchObject({
      name: replacement,
      content: { location: replacement, story: 'Keep' },
      approval: null,
    })
  }
})

test('one option approval updates matching releases and preserves draft boundaries', async () => {
  const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]
  const approval = crypto.randomUUID()
  const initial = 'Test Gelasen'
  for (const [i, id] of ids.entries()) {
    const version = crypto.randomUUID(),
      asset = crypto.randomUUID()
    const content = {
      ...blank,
      name: 'Test ' + i,
      location: 'Chania',
      rights: true,
      story: 'Live',
      alt: 'Foto',
      personality: initial,
      translations: { en: { personality: 'Calm', story: 'Live', alt: 'Photo', caption: '' } },
    }
    await sql`insert into animals(id,name,sex,"locationId",listed) select ${id},${content.name},'w',id,true from locations where name='Chania'`
    await sql`insert into profiles(id,"animalId",author,story,"publishedAt",current,rights,photo,alt,languages) values(${version},${id},${actor},'Live',now(),true,true,${version},'Foto','{"en":"approved"}')`
    await sql`insert into profile_assets(id,author,animal,checksum)values(${asset},${actor},${id},${asset})`
    await sql`insert into profile_publications(operation,revision,asset,content,review,request)values(gen_random_uuid(),${version},${asset},${sql.json(content)},'{}',gen_random_uuid())`
    if (i < 2)
      await sql`insert into profile_drafts(animal,author,base,content,asset,approval,review)values(${id},${actor},${version},${sql.json({ ...content, story: 'Private' })},${asset},${i ? approval : null},${i ? sql.json({ audience: 'public' }) : null})`
  }
  const locals = {
    db: drizzle(sql),
    editor: actor,
    locale: 'de',
    member: null,
  } as unknown as App.Locals
  const apply = async (prior: string, replacement: string, operation: string) => {
    const rows = await affected(sql, 'personality', prior)
    expect(rows).toHaveLength(5)
    const f = new FormData()
    for (const [key, value] of Object.entries({
      prior,
      replacement,
      operation,
      field: 'personality',
      stamp: stamp(rows),
    }))
      f.set(key, value)
    await sql.begin((tx) => maintain(tx, actor, f))
  }
  await apply(initial, 'Test Gelassen', 'correct')
  for (const id of ids) {
    expect((await catalogue(locals, { id }))[0]).toMatchObject({
      personality: 'Test Gelassen',
      story: 'Live',
    })
    expect((await catalogue({ ...locals, locale: 'en' }, { id }))[0].personality).toBe('Calm')
  }
  await apply('Test Gelassen', 'Neugierig', 'merge')
  for (const [i, id] of ids.entries()) {
    const copy = await workingCopy(locals, id)
    expect(copy.prior?.personality).toBe('Neugierig')
    expect(copy.content.personality).toBe('Neugierig')
    expect(copy.content.story).toBe(i === 2 ? 'Live' : 'Private')
    expect(Boolean(copy.approval)).toBe(i === 1)
    expect(copy.approval).not.toBe(approval)
    expect((await catalogue({ ...locals, locale: 'en' }, { id }))[0]).toMatchObject({
      personality: 'Neugierig',
      story: 'Live',
    })
    const [stored] =
      await sql`select r.content from profile_publications r join profiles p on p.id=r.revision where p."animalId"=${id}`
    expect(stored.content.personality).toBe(initial)
  }
})
test('a late carousel failure resumes private staged media without a second write', async () => {
  const objects = new Map<string, Uint8Array>()
  const reads: string[] = []
  let outage = true
  const send: typeof fetch = async (input) => {
    const url = new URL(String(input))
    if (url.hostname === 's.cdninstagram.com') {
      reads.push(url.pathname)
      await sql.begin(async (tx) => {
        await tx`select from kai_instagram for update nowait`
      })
      if (outage && url.pathname === '/2') throw Error('offline')
      return new Response(url.pathname)
    }
    if (url.pathname.endsWith('/me'))
      return Response.json({ user_id: '123', username: 'katzenherz2020' })
    return Response.json({
      data: [
        {
          id: '333',
          timestamp: new Date(Date.now() + 1000).toISOString(),
          media_type: 'CAROUSEL_ALBUM',
          children: {
            data: ['1', '2'].map((id) => ({
              id,
              media_type: 'IMAGE',
              media_url: 'https://s.cdninstagram.com/' + id,
            })),
          },
        },
      ],
    })
  }
  const asset = async (file: File, id = String(crypto.randomUUID())) => {
    const bytes = new Uint8Array(await file.arrayBuffer())
    objects.set(id, bytes)
    const { createHash } = await import('node:crypto')
    return { id, checksum: createHash('sha256').update(bytes).digest('hex') }
  }
  const run = () =>
    pull(
      sql,
      'fixture',
      { prepare: asset, uploadVideo: asset, videoSource: async (id) => objects.get(id)! },
      send,
    )
  await sql.begin((tx) => connect(tx, 'fixture', send))
  await expect(run()).rejects.toThrow()
  expect(objects.size).toBe(1)
  expect(await sql`select from instagram_posts where source='meta-333'`).toHaveLength(0)
  outage = false
  await run()
  await run()
  expect(reads).toEqual(['/1', '/2', '/2'])
  expect(objects.size).toBe(2)
  expect(
    (await sql`select media from instagram_posts where source='meta-333'`)[0].media,
  ).toHaveLength(2)
  expect(await sql`select from instagram_staging where source='meta-333'`).toHaveLength(0)
})
test('abandoned staging cleanup leaves post references intact', async () => {
  const keep = crypto.randomUUID(),
    orphan = crypto.randomUUID()
  await sql`insert into instagram_account(handle,activated)values('cleanup',now())`
  await sql`insert into instagram_posts(source,handle,posted,kind,caption,media)values('cleanup-test','cleanup',now(),'image','',array[${'photo:' + keep}::text])`
  await sql`insert into instagram_staging(id,kind,source,piece,expires)values(${orphan},'photo','old','1','2000-01-01'),(${keep},'photo','old','2','2000-01-01')`
  const erased: string[] = []
  await expireImports(sql, {
    erasePhoto: async (key) => {
      erased.push(key)
    },
  })
  expect(erased).toEqual(['asset:' + orphan])
})

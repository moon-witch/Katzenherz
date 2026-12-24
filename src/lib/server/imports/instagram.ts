import type { Sql } from 'postgres'
import { z } from 'zod'
import { simulateImport } from './import-proof'

export const handle = 'katzenherz2020'
const asset = z.enum(['cali', 'pirate', 'amber', 'sample-reel'])
export type Source = {
  source: string
  handle: string
  posted: Date
  caption: string
  kind: string
  media: string[]
}
type Account = { activated: Date; synced: Date | null; cursor: string | null; denied: boolean }
type Feed = (
  since: Date,
  cursor: string | null,
) => Promise<{ posts: unknown[]; next: string | null }>

// Scoped to the disposable database by ops/local/seed.ts. No external API or credentials.
export const sampleFeed: Feed = async (since, cursor) => {
  const items = [
    {
      id: 'IG-051',
      publishedAt: '2026-12-21T09:10:00Z',
      kind: 'image',
      caption: 'Elio hat heute zwischen den Gänseblümchen gefrühstückt. #Patras',
      media: ['cali'],
    },
    {
      id: 'IG-052',
      publishedAt: '2026-12-20T08:30:00Z',
      kind: 'carousel',
      caption: 'Luna und Nino beim Frühstück.',
      media: ['amber', 'pirate'],
    },
    {
      id: 'IG-053',
      publishedAt: '2026-12-19T10:00:00Z',
      kind: 'reel',
      caption: 'Ein ruhiger Morgen in #Athen.',
      media: ['sample-reel'],
    },
    {
      id: 'IG-050',
      publishedAt: '2026-12-12T10:00:00Z',
      kind: 'image',
      caption: 'Archiv',
      media: ['amber'],
    },
  ].filter((p) => Date.parse(p.publishedAt) >= since.getTime())
  const start = Number(cursor)
  return {
    posts: items.slice(start, start + 2),
    next: start + 2 < items.length ? String(start + 2) : null,
  }
}

export async function syncImports(sql: Sql, feed: Feed) {
  for (let page = 0; page < 50; page++) {
    const done = await sql.begin(async (tx) => {
      const [account] = await tx<
        Account[]
      >`select * from instagram_account where handle=${handle} for update`
      if (!account || account.denied) return true
      const since = new Date(
        Math.max(
          +new Date(account.activated),
          account.synced ? +new Date(account.synced) - 86400000 : 0,
        ),
      )
      const result = await feed(since, account.cursor)
      for (const raw of result.posts) {
        const [post] = simulateImport([raw], new Date(account.activated), new Set())
        if (!post) continue
        const { media } = z.object({ media: asset.array().min(1).max(20) }).parse(raw)
        if (
          (post.kind === 'reel') !== (media[0] === 'sample-reel') ||
          (post.kind !== 'carousel' && media.length !== 1) ||
          (post.kind === 'carousel' && media.includes('sample-reel'))
        )
          throw Error('Invalid import media')
        await tx`insert into instagram_posts(source,handle,posted,caption,kind,media) values(${post.id},${handle},${post.publishedAt},${post.caption},${post.kind},${media}) on conflict(source) do nothing`
      }
      await tx`update instagram_account set cursor=${result.next},synced=case when ${result.next}::text is null then now() else synced end where handle=${handle}`
      return !result.next
    })
    if (done) return
  }
}
export type Candidate = {
  id: string
  name: string | null
  location: string
  aliases: string[]
  photo: string | null
}
function normalize(text: string) {
  return (
    ' ' +
    text
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim() +
    ' '
  )
}
export function suggest(caption: string, cats: Candidate[]) {
  const text = normalize(caption)
  const named = cats.filter((c) =>
    [c.name, ...c.aliases].some((n) => n && text.includes(normalize(n))),
  )
  const places = [
    ...new Set(cats.map((c) => c.location).filter((n) => text.includes(normalize(n)))),
  ]
  const matches = places.length ? named.filter((c) => places.includes(c.location)) : named
  return {
    named,
    places,
    choice:
      matches.length === 1 && places.length <= 1 && named.every((c) => c.name === matches[0].name)
        ? matches[0]
        : undefined,
  }
}

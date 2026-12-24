import { z } from 'zod'
const item = z.object({
  id: z.string().min(1),
  kind: z.enum(['image', 'carousel', 'reel']),
  publishedAt: z.iso.datetime(),
  caption: z.string(),
})
export function simulateImport(input: unknown, activated: Date, known: Set<string>) {
  const seen = new Set(known)
  return item
    .array()
    .parse(input)
    .flatMap((post) => {
      if (seen.has(post.id) || Date.parse(post.publishedAt) < activated.getTime()) return []
      seen.add(post.id)
      return [{ ...post, state: 'unreviewed' as const }]
    })
}

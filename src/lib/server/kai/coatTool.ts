import { allowedPhotos } from '../animals/allowedPhotos'
import { createHash } from 'node:crypto'
import { error } from '@sveltejs/kit'
import { z } from 'zod'
import { coats } from '../../coat'
import { profile } from '../../profile'
import { catalogueCoats } from '../animals/catalogueCoats'
import { requireEditor, limit } from '../auth/editor'
import { scopedOperation } from './operations'
import { coatModel, coatPolicy, suggestCoat, reviewedSuggestion } from './coatVision'
import type { Usage } from './assistant'

export const coatRequest = z.strictObject({ version: z.uuid(), consent: z.literal(true) })
const answer = z.strictObject({
  coat: z.enum([...coats, 'uncertain']),
  count: z.int().min(1).max(5),
  cached: z.boolean(),
})

// Resolve all objects from a saved draft. The client cannot supply an asset ID,
// URL, model, or profile text. No database lock is held during storage or AI I/O.
async function source(locals: App.Locals, version: string) {
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    const [draft] =
      await tx`select animal,asset,content,base from profile_drafts where version=${version}
      and author=${actor} and approval is null`
    if (!draft?.asset || catalogueCoats[draft.animal]) error(409)
    const content = profile.parse(draft.content)
    if (content.coat || content.placeholder || !content.rights) error(409)
    const ids = [draft.asset, ...(content.gallery ?? []).map((shot) => shot.asset)]
    const assets = await allowedPhotos(tx, draft.animal, draft.base, actor, ids)
    if (assets.length !== ids.length) error(409)
    const photoSet = createHash('sha256')
      .update(JSON.stringify([coatModel, coatPolicy, draft.animal, assets.map((a) => a.checksum)]))
      .digest('hex')
    return { actor, photoSet, ids }
  })
}
async function analyse(locals: App.Locals, version: string, key: string) {
  const sql = locals.db.$client
  const { actor, photoSet, ids } = await source(locals, version)
  const count = ids.length
  const [cached] =
    await sql`select coat from editorial_suggestions where "photoSet"=${photoSet} and state='generated'`
  if (cached) return { coat: reviewedSuggestion(cached.coat), count, cached: true }
  if ((await limit(sql, 'coat', actor, 12, 600)).blocked) error(429)
  // Release a reservation abandoned by a terminated request. Concurrent clicks
  // cannot each start a billable call for the same set of photos.
  await sql`update editorial_suggestions set "photoSet"=null,state='failed'
   where "photoSet"=${photoSet} and state='pending' and created < now()-interval '3 minutes'`
  const [entry] =
    await sql`insert into editorial_suggestions(actor,target,version,language,model,state,"photoSet")
  values(${actor},'cat-coat',${version},'de',${coatModel},'pending',${photoSet})
  on conflict ("photoSet") do nothing returning id`
  if (!entry) error(409)
  const usage: Usage = { input: null, output: null }
  let result
  try {
    const photos = await Promise.all(ids.map((id) => locals.media.read(id, 480, true)))
    await source(locals, version)
    result = await suggestCoat(photos, key, usage)
  } finally {
    await sql`update editorial_suggestions set state=${result ? 'generated' : 'failed'},
    coat=${result ?? null},"photoSet"=${result ? photoSet : null},"inputTokens"=${usage.input},"outputTokens"=${usage.output}
    where id=${entry.id} and state='pending'`
  }
  await source(locals, version)
  return { coat: reviewedSuggestion(result), count, cached: false }
}

export function kaiCoat(locals: App.Locals, input: z.input<typeof coatRequest>, key: string) {
  return scopedOperation(
    locals,
    {
      name: 'suggest_cat_coat',
      description:
        'Suggest a coat for a saved profile using its approved photos after explicit editor consent. Does not edit or publish.',
      input: coatRequest,
      output: answer,
      execute: ({ version }) => analyse(locals, version, key),
    },
    input,
  )
}

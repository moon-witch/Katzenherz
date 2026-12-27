import { allowedPhotos } from './allowedPhotos'
import { coats } from '../../coat'
import { estimateCoat } from './coat'
import { catalogueCoats } from './catalogueCoats'
import { error } from '@sveltejs/kit'
import type { TransactionSql } from 'postgres'
import { profileOptions, effectiveProfiles } from './profileOptions'
import { findOption } from '../../editorial/profileOptions'
import { z } from 'zod'
import {
  decision,
  alternatives,
  extraPhotos,
  parsePhotoOrder,
  profile,
  languageDecision,
  ready,
  blank,
  type Profile,
} from '../../profile'
import { requireEditor } from '../auth/editor'

export const reviewSchema = z.object({
  coat: z.enum([...coats, 'unclassified']).optional(),
  target: z.literal('confirmed'),
  source: z.literal('manual'),
  changes: z.literal('checked'),
  media: z.literal('checked'),
  audience: z.enum(['public', 'withdrawn']),
  languages: languageDecision,
})
type Review = z.infer<typeof reviewSchema>
type Draft = {
  animal: string
  restoredFrom: string | null
  author: string
  base: string | null
  version: string
  asset: string | null
  content: Profile
  approval: string | null
  review: Review | null
}
export class Conflict extends Error {}
function check(ok: unknown): asserts ok {
  if (!ok) throw new Conflict()
}

export async function workingCopy(locals: App.Locals, id: string) {
  const sql = locals.db.$client
  const [draft] = await sql<
    Draft[]
  >`select * from profile_drafts where animal=${id} and author=${locals.editor}`
  const [live] =
    await sql`select a.*,l.name as location,p.id as revision,p.story,p.alt,p.rights,r.asset,r.content
 from animals a join locations l on a."locationId"=l.id
 left join profiles p on p."animalId"=a.id and p.current left join ${sql.unsafe(effectiveProfiles)} r on r.revision=p.id
 where a.id=${id} and not a.memorial`
  if (!draft && !live) error(404)
  const prior = live
    ? profile.parse(
        live.content
          ? { ...live.content, location: live.location }
          : {
              ...blank,
              ...live,
              name: live.name ?? '',
              birth: live.birth ?? '',
              story: live.story ?? '',
              alt: live.alt ?? '',
              rights: !!live.rights,
              care: live.needs.includes('care'),
              colony: live.needs.includes('colony'),
            },
      )
    : null
  if (prior && catalogueCoats[id]) prior.detectedCoat = catalogueCoats[id]
  return {
    id,
    restoredFrom: draft?.restoredFrom ?? null,
    priorAsset: (live?.asset ?? null) as string | null,
    prior,
    base: (draft ? draft.base : live.revision) as string | null,
    version: draft?.version ?? null,
    content:
      draft && !draft.asset
        ? { ...draft.content, placeholder: true }
        : (draft?.content ?? prior ?? blank),
    asset: (draft ? draft.asset : live.asset) as string | null,
    approval: draft?.approval ?? null,
    review: draft?.review ?? null,
  }
}

// Serialize even the first save, before an animal row exists.
async function lock(tx: TransactionSql, locals: App.Locals, id: string) {
  const actor = await requireEditor(tx, locals)
  await tx`select pg_advisory_xact_lock(hashtextextended(${id},0))`
  const [draft] = await tx<Draft[]>`select * from profile_drafts where animal=${id} for update`
  check(!draft || draft.author === actor)
  return { draft, actor }
}
async function current(tx: TransactionSql, id: string, base: string | null) {
  const [animal] = await tx`select memorial from animals where id=${id} for update`
  const [live] = await tx`select id from profiles where "animalId"=${id} and current for update`
  check(!animal?.memorial && (live?.id ?? null) === base)
}
export async function saveDraft(
  locals: App.Locals,
  id: string,
  base: string | null,
  version: string | null,
  content: Profile,
  file: File | null,
  fields: FormData,
) {
  const order = parsePhotoOrder(fields.get('photoOrder')) ?? error(422)
  // Inspect only validated uploads, before taking database locks. Carry the
  // estimate with its photo so rearranging the gallery also changes the suggestion.
  async function preparePhoto(file: File) {
    const asset = await locals.media.prepare(file)
    const detectedCoat =
      catalogueCoats[id] ??
      (await file
        .arrayBuffer()
        .then((bytes) => estimateCoat(new Uint8Array(bytes)))
        .catch(() => undefined))
    return { ...asset, detectedCoat }
  }
  const upload = file ? await preparePhoto(file) : null
  const extras: { remove: boolean; alt: string; photo: typeof upload }[] = []
  for (const i of extraPhotos) {
    const input = fields.get('extra' + i)
    const remove = fields.has('remove' + i)
    const alt = String(fields.get('description' + i) ?? '').trim()
    const file = input instanceof File && input.size ? input : null
    if (!remove && (alt.length > 300 || (file && !alt))) error(422)
    extras.push({ remove, alt, photo: !remove && file ? await preparePhoto(file) : null })
  }
  return locals.db.$client.begin(async (tx) => {
    const { draft, actor } = await lock(tx, locals, id)
    check((draft?.version ?? null) === version && (!draft || draft.base === base))
    await current(tx, id, base)
    const [prior] = base
      ? await tx`select r.asset,r.content||jsonb_build_object('location',l.name) content from ${tx.unsafe(effectiveProfiles)} r join animals a on a.id=${id} join locations l on l.id=a."locationId" where revision=${base}`
      : []
    const previous: Profile | undefined = draft?.content ?? prior?.content
    // Preserve imported gallery order until the first homepage composition replaces it.
    content.featured = prior?.content.featured ?? 0
    const choices = await profileOptions(tx)
    for (const field of ['location', 'personality'] as const) {
      const value = content[field]
      if (value && value !== previous?.[field])
        content[field] = findOption(choices[field], value) ?? error(400)
    }
    // Resolve only positions in this locked draft. Never accept asset IDs from the client.
    const shots = new Map<number, NonNullable<Profile['gallery']>[number]>()
    for (const [i, { remove, alt, photo }] of extras.entries()) {
      if (remove) continue
      const asset = photo?.id ?? previous?.gallery?.[i]?.asset
      if (!asset) continue
      if (!alt) error(422)
      if (photo)
        await tx`insert into profile_assets(id,author,animal,checksum) values(${photo.id},${actor},${id},${photo.checksum})`
      const translations: Partial<Record<(typeof alternatives)[number], string>> = {}
      for (const lang of alternatives) {
        const text = String(fields.get(lang + '-description' + i) ?? '').trim()
        if (text.length > 300) error(422)
        if (text && content.translations[lang]) translations[lang] = text
      }
      shots.set(i + 1, {
        asset,
        alt,
        translations,
        detectedCoat: photo ? photo.detectedCoat : previous?.gallery?.[i]?.detectedCoat,
      })
    }

    // Only the server can mark a cover as the association icon.
    if (!upload && (previous?.placeholder || !(draft?.asset ?? prior?.asset)))
      content.placeholder = true
    else delete content.placeholder
    if (!upload && !extras.some((extra) => extra.photo) && previous?.rights) content.rights = true
    if (upload)
      await tx`insert into profile_assets(id,author,animal,checksum) values(${upload.id},${actor},${id},${upload.checksum})`
    let asset = upload?.id ?? draft?.asset ?? prior?.asset ?? null
    if (asset && !content.placeholder) {
      const translations: Partial<Record<(typeof alternatives)[number], string>> = {}
      for (const lang of alternatives) {
        const text = content.translations[lang]?.alt
        if (text) translations[lang] = text
      }
      shots.set(0, {
        asset,
        alt: content.alt,
        translations,
        detectedCoat: upload ? upload.detectedCoat : previous?.detectedCoat,
      })
    }
    const arranged = order.flatMap((slot) => shots.get(slot) ?? [])
    const cover = arranged.shift()
    if (cover) {
      asset = cover.asset
      delete content.placeholder
      content.alt = cover.alt
      for (const lang of alternatives) {
        const translation = content.translations[lang]
        if (translation) translation.alt = cover.translations?.[lang] ?? ''
      }
    }
    if (arranged.some((shot) => !shot.alt)) error(422)
    if (!fields.has('coat') && previous?.coat) content.coat = previous.coat
    content.detectedCoat = catalogueCoats[id] ?? cover?.detectedCoat
    content.gallery = arranged
    const [saved] = await tx`insert into profile_drafts(animal,author,base,content,asset)
 values(${id},${actor},${base},${JSON.stringify(content)}::jsonb,${asset})
 on conflict(animal) do update set content=excluded.content,asset=excluded.asset,version=gen_random_uuid(),approval=null,review=null,updated=now() returning version`
    await tx`insert into audit(actor,action,target,request)values(${actor},'profile-draft',${saved.version},${locals.requestId})`
    return String(saved.version)
  })
}

export async function reviewDraft(locals: App.Locals, id: string, version: string, review: Review) {
  await locals.db.$client.begin(async (tx) => {
    const { draft, actor } = await lock(tx, locals, id)
    check(draft && draft.version === version)
    if (!draft.asset) draft.content.placeholder = true
    if (review.coat) check(!draft.content.coat && !catalogueCoats[id] && !draft.content.placeholder)
    check(ready(draft.content))
    check(alternatives.every((l) => review.languages[l] === decision(draft.content, l)))
    check(review.audience === (draft.content.listed ? 'public' : 'withdrawn'))
    await current(tx, id, draft.base)
    if (!draft.asset) {
      const icon = await locals.media.placeholder()
      await tx`insert into profile_assets(id,author,animal,checksum) values(${icon.id},${actor},${id},${icon.checksum})`
      await tx`update profile_drafts set asset=${icon.id},content=jsonb_set(content,'{placeholder}','true') where animal=${id}`
    }
    await tx`update profile_drafts set approval=gen_random_uuid(),review=${JSON.stringify(review)}::jsonb where animal=${id}`
  })
}

export async function publish(locals: App.Locals, id: string, version: string, operation: string) {
  return locals.db.$client.begin(async (tx) => {
    const { actor, draft } = await lock(tx, locals, id)
    const [prior] =
      await tx`select r.content from profile_publications r join profiles p on p.id=r.revision
 where r.operation=${operation} and r."draftVersion"=${version} and p."animalId"=${id} and p.author=${actor}`
    if (prior) return profile.parse(prior.content).listed
    check(draft && draft.approval === operation && draft.version === version && draft.asset)
    await current(tx, id, draft.base)
    const p = profile.parse(draft.content)
    const review = reviewSchema.parse(draft.review)
    // Only the editor's approved choice is published. A delayed Kai response
    // cannot change the approved draft or override a colour set in the form.
    if (review.coat && !p.coat && !catalogueCoats[id]) {
      if (review.coat === 'unclassified') delete p.detectedCoat
      else p.coat = review.coat
    }
    check(alternatives.every((l) => review.languages[l] === decision(p, l)))
    check(ready(p) && review.audience === (p.listed ? 'public' : 'withdrawn'))
    const base = draft.base
    const photos = [draft.asset, ...(p.gallery ?? []).map((shot) => shot.asset)]
    check((await allowedPhotos(tx, id, base, actor, photos)).length === photos.length)
    const revision = crypto.randomUUID()
    // Objects stay inaccessible until the SQL publication pointer commits.
    if (p.listed) await locals.media.release(draft.asset, revision)
    for (const [i, shot] of (p.gallery ?? []).entries()) {
      if (p.listed) await locals.media.release(shot.asset, revision + '/' + (i + 1))
    }
    const [place] =
      await tx`insert into locations(name) values(${p.location}) on conflict(name) do update set name=excluded.name returning id`
    const needs = [...(p.care ? ['care'] : []), ...(p.colony ? ['colony'] : [])]
    await tx`insert into animals(id,"locationId",name,sex,birth,needs,listed,available)
 values(${id},${place.id},${p.name || null},${p.sex},${p.birth || null},ARRAY(select jsonb_array_elements_text(${JSON.stringify(needs)}::jsonb)),${p.listed},${p.available})
 on conflict(id) do update set "locationId"=excluded."locationId",name=excluded.name,sex=excluded.sex,birth=excluded.birth,needs=excluded.needs,listed=excluded.listed,available=excluded.available`
    await tx`update profiles set current=false where "animalId"=${id} and current`
    await tx`insert into profiles(id,"animalId",author,story,photo,alt,rights,languages,"publishedAt",current)
 values(${revision},${id},${actor},${p.story},${revision},${p.alt},true,${JSON.stringify(review.languages)}::jsonb,now(),true)`
    await tx`insert into profile_publications(operation,revision,previous,asset,content,review,request,"restoredFrom","draftVersion")
 values(${operation},${revision},${draft.base},${draft.asset},${JSON.stringify(p)}::jsonb,${JSON.stringify(review)}::jsonb,${locals.requestId},${draft.restoredFrom},${version})`
    await tx`insert into audit(actor,action,target,request) values(${actor},${p.listed ? 'profile-published' : 'profile-withdrawn'},${revision},${locals.requestId})`
    await tx`delete from profile_drafts where animal=${id}`
    return p.listed
  })
}

// Copy the historical content, never its approval or publication pointer.
export async function restoreProfile(
  locals: App.Locals,
  id: string,
  base: string,
  revision: string,
) {
  await locals.db.$client.begin(async (tx) => {
    const { actor, draft } = await lock(tx, locals, id)
    check(!draft && revision !== base)
    await current(tx, id, base)
    const [source] = await tx`select r.content,r.asset from profile_publications r
    join profiles p on p.id=r.revision join profile_assets m on m.id=r.asset
    where p."animalId"=${id} and not p.current and p.id=${revision} and m.animal=${id} and m.author=${actor}`
    check(source)
    const content = profile.parse({ ...source.content, rights: false })
    const [saved] =
      await tx`insert into profile_drafts(animal,author,base,content,asset,"restoredFrom")
   values(${id},${actor},${base},${JSON.stringify(content)}::jsonb,${source.asset},${revision}) returning version`
    await tx`insert into audit(actor,action,target,request) values(${actor},'profile-restored',${saved.version},${locals.requestId})`
  })
}

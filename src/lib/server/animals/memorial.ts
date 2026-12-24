import { error } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { alternatives, languageDecision, translationsFrom } from '../../profile'
import { updateContent, type Content } from '../../account/updates'
import { requireEditor } from '../auth/editor'
export type Revision = {
  version: string
  author: string
  content: Content
  photo: string | null
  approval: string | null
  published: string | null
}
export const animalId = (id: string) => z.uuid().safeParse(id).data ?? error(404)
export async function latest(sql: Sql | TransactionSql, id: string) {
  const [draft] = await sql<
    Revision[]
  >`select version,author,content,photo,approval,published from memorials where discarded is null and animal=${id} order by created desc,version desc limit 1`
  return draft ?? null
}
export async function source(sql: Sql | TransactionSql, id: string) {
  const [cat] = await sql<
    {
      name: string | null
      location: string
      asset: string | null
      alt: string | null
      ready: boolean
    }[]
  >`select a.name,l.name location,r.asset,p.alt,farewell_ready(a.id) ready
 from farewells f join animals a on f.animal=a.id join locations l on l.id=a."locationId"
 left join profiles p on p."animalId"=a.id and p.current and p.rights and p."publishedAt" is not null
 left join profile_publications r on r.revision=p.id where a.id=${id} and a.memorial`
  return cat ?? error(404)
}
export async function change(
  locals: App.Locals,
  id: string,
  fields: FormData,
  step: 'save' | 'review' | 'publish',
) {
  await locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    await tx`select from animals where id=${id} for update`
    const cat = await source(tx, id)
    const draft = await latest(tx, id)
    if (!cat.ready || fields.get('version') !== (draft?.version ?? '')) error(409)
    let version = draft?.version
    if (step === 'save') {
      if (draft?.published) error(409)
      const photo = fields.has('photo') ? cat.asset : null
      const content = updateContent.safeParse({
        story: fields.get('story'),
        alt: photo ? fields.get('alt') : '',
        caption: '',
        rights:
          !!photo && (fields.has('rights') || (draft?.photo === photo && draft.content.rights)),
        translations: translationsFrom(fields),
      })
      if (
        !content.success ||
        (fields.has('photo') && (!photo || !content.data.alt || !content.data.rights))
      )
        error(422)
      for (const copy of Object.values(content.data.translations))
        if (copy && (!copy.story || (photo && !copy.alt))) error(422)
      const [saved] =
        await tx`insert into memorials(animal,author,previous,photo,content,created) values(${id},${actor},${version ?? null},${photo},${JSON.stringify(content.data)}::jsonb,clock_timestamp()) returning version`
      version = saved.version
    } else {
      if (!draft || draft.author !== actor || (draft.photo && cat.asset !== draft.photo)) error(409)
      const [checks] =
        await tx`select coalesce(jsonb_agg(id order by id),'[]'::jsonb) as tasks from followups where animal=${id}`
      if (step === 'review') {
        if (draft.published) error(409)
        const languages = languageDecision.safeParse(Object.fromEntries(fields))
        if (
          !languages.success ||
          !['target', 'source', 'media', 'changes', 'public'].every(
            (key) => fields.get(key) === 'yes',
          )
        )
          error(422)
        for (const lang of alternatives)
          if (languages.data[lang] !== (draft.content.translations[lang] ? 'approved' : 'fallback'))
            error(422)
        const review = {
          actor,
          animal: id,
          version,
          photo: draft.photo,
          source: 'manual',
          audience: 'public',
          languages: languages.data,
          tasks: checks.tasks,
        }
        await tx`update memorials set review=${JSON.stringify(review)}::jsonb,approval=gen_random_uuid() where version=${draft.version}`
      } else {
        if (
          fields.get('confirm') !== 'publish' ||
          !draft.approval ||
          fields.get('approval') !== draft.approval
        )
          error(409)
        if (draft.published) return
        const [current] =
          await tx`select from memorials where version=${draft.version} and review->'tasks'=${JSON.stringify(checks.tasks)}::jsonb`
        if (!current) error(409)
        if (draft.photo) await locals.media.release(draft.photo, draft.version)
        const [released] =
          await tx`update memorials set published=now() where version=${draft.version} and farewell_ready(animal) returning version`
        if (!released) error(409)
      }
    }
    await tx`insert into audit(actor,action,target,request) values(${actor},${'memorial-' + step},${version!},${locals.requestId})`
  })
}

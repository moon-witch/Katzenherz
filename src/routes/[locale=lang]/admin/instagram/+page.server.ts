import { readFile } from 'node:fs/promises'
import { dev } from '$app/environment'
import { error, fail, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import {
  handle,
  suggest,
  syncImports,
  sampleFeed,
  type Source,
  type Candidate,
} from '$lib/server/instagram'
import { requireEditor } from '$lib/server/editor'
import { insertUpdate } from '$lib/server/updates'
import { updateContent } from '$lib/updates'
import { article } from '$lib/story'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  const sql = locals.db.$client
  const [account] = await sql<
    { synced: Date | null; denied: boolean }[]
  >`select synced,denied from instagram_account where handle=${handle}`
  const queue = await sql<
    { source: string }[]
  >`select source from instagram_posts where handle=${handle} and closed is null order by posted desc,source`
  const key = url.searchParams.get('post') ?? queue[0]?.source
  const [post] = key
    ? await sql<
        Source[]
      >`select * from instagram_posts where handle=${handle} and source=${key} and closed is null`
    : []
  if (key && !post) error(404)
  const cats = await sql<
    Candidate[]
  >`select a.id,coalesce(a.name,'Mitfutter-Katze') name,l.name location,
 array(select alias from instagram_aliases where animal=a.id) aliases,
 (select p.id from profiles p join profile_publications r on r.revision=p.id where p."animalId"=a.id and p.current and p.rights and a.listed and r.asset is not null) photo
 from animals a join locations l on l.id=a."locationId" where not a.memorial order by a.name,l.name,a.id`
  const drafts = await sql<
    { source: string; destination: string; draft: string }[]
  >`select source,destination,draft from instagram_targets where source=${key ?? null}`
  return {
    handle,
    account: account ?? null,
    post: post ?? null,
    cats: Array.from(cats),
    queue: queue.map((p) => p.source),
    evidence: suggest(post?.caption ?? '', cats),
    drafts: Array.from(drafts),
  }
}
export const actions = {
  sync: async ({ locals, request, url }) => {
    const sql = locals.db.$client
    const reconnect = (await request.formData()).has('reconnect')
    await sql.begin(async (tx) => {
      await requireEditor(tx, locals)
      if (reconnect) await tx`update instagram_account set denied=false where handle=${handle}`
    })
    await syncImports(sql, sampleFeed)
    redirect(303, url.pathname)
  },
  review: async ({ locals, request, url }) => {
    const fields = await request.formData()
    const source = String(fields.get('source'))
    if (source !== url.searchParams.get('post')) error(409)
    const target = fields.get('target')
    const position = Number(fields.get('position') ?? 0)
    const id = z.uuid().safeParse(fields.get('match')).data
    const region = String(fields.get('region'))
    const result = await locals.db.$client.begin(async (tx) => {
      const author = await requireEditor(tx, locals)
      const [post] = await tx<
        Source[]
      >`select * from instagram_posts where source=${source} and handle=${handle} and closed is null for update`
      if (!post) error(409)
      if (fields.has('ignore')) {
        await tx`update instagram_posts set closed=now(),reviewer=${author} where source=${source}`
        return { url: url.pathname + '?ignored=1' }
      }
      if (
        !id ||
        !Number.isInteger(position) ||
        !post.media[position] ||
        (target !== 'private' && target !== 'public')
      )
        return { problem: 'Bitte prüfe Tier, Medium und Ort.' }
      const [cat] =
        await tx`select a.name from animals a join locations l on l.id=a."locationId" where a.id=${id} and l.name=${region} and not a.memorial for share`
      if (!cat) return { problem: 'Bitte prüfe Tier und Ort vor dem Übernehmen.' }
      const [existing] =
        await tx`select draft from instagram_targets where source=${source} and animal=${id} and destination=${target}`
      if (existing) return { problem: 'Für dieses Tier und Ziel gibt es bereits einen Entwurf.' }
      const media = post.media[position]
      const reel = media === 'sample-reel'
      if (reel && target === 'public')
        return { problem: 'Videos sind nur für private Updates verfügbar.' }
      if (!['amber', 'pirate', 'cali', 'sample-reel'].includes(media)) error(422)
      const fileName = reel ? 'sample-reel.mp4' : media + '.webp'
      const asset = await (async () => {
        try {
          const bytes = await readFile((dev ? 'static' : 'build/client') + '/photos/' + fileName)
          const file = new File([bytes], fileName)
          return reel ? await locals.media.uploadVideo(file) : await locals.media.prepare(file)
        } catch {
          return null
        }
      })()
      if (!asset)
        return { problem: 'Medium nicht verfügbar. Erneut versuchen oder manuell hochladen.' }
      await requireEditor(tx, locals)
      const draft = crypto.randomUUID()
      const attribution = 'Instagram @' + handle + ' · ' + source
      const story = post.caption.trim() || attribution
      const base = '/' + locals.locale + '/admin'
      if (target === 'private') {
        const content = updateContent.parse({ story, caption: attribution, rights: false, alt: '' })
        await insertUpdate(
          tx,
          author,
          draft,
          id,
          null,
          content,
          reel ? null : asset,
          reel ? asset : null,
        )
        await tx`insert into editor_task_notes(task,author,body) values(${draft},${author},${attribution + ' · Öffentliche Quelle. Medium, Rechte und Ziel prüfen.'})`
      } else {
        const content = article.parse({
          title: cat.name ?? 'KatzenHerz',
          story,
          location: region,
          source: attribution,
          byline: '@' + handle,
          alt: '',
          caption: attribution,
          translations: {},
        })
        await tx`insert into story_revisions(entry,author,content,photo,checksum) values(${draft},${author},${JSON.stringify(content)}::jsonb,${asset.id},${asset.checksum})`
      }
      await tx`insert into instagram_targets(draft,source,animal,destination,position) values(${draft},${source},${id},${target},${position})`
      if (!fields.has('split'))
        await tx`update instagram_posts set closed=now(),reviewer=${author} where source=${source}`
      await tx`insert into audit(actor,action,target,request) values(${author},'instagram-draft',${draft},${locals.requestId})`
      return { url: base + (target === 'private' ? '?task=' : '/inhalte/') + draft }
    })
    if (result.problem)
      return fail(422, {
        problem: result.problem,
        id,
        region,
        target,
        position,
        split: fields.has('split'),
      })
    redirect(303, result.url!)
  },
} satisfies Actions

import { readActivity } from '$lib/server/kai/activity'
import { env } from '$env/dynamic/private'
import { error } from '@sveltejs/kit'
import { addNote, reviseTask } from '$lib/server/kai/tasks'
import { fail } from '@sveltejs/kit'
import { z } from 'zod'
import { permit, requireEditor, verified } from '$lib/server/auth/editor'
import type { Actions, PageServerLoad } from './$types'
export const actions = {
  note: addNote,
  revise: reviseTask,
  approve: async ({ locals, request }) => {
    const id = z.uuid().safeParse((await request.formData()).get('session'))
    if (!id.success) return fail(400, { approved: false })
    try {
      await locals.db.$client.begin(async (sql) => {
        const user = await requireEditor(sql, locals)
        const proof = await verified(sql, locals.sid, user)
        if (!proof?.fresh) throw Error()
        await permit(sql, id.data, user, proof.credential)
      })
      return { approved: true }
    } catch {
      return fail(403, { approved: false })
    }
  },
} satisfies Actions

export const load: PageServerLoad = async ({ locals, url }) => {
  const task =
    url.searchParams.has('_card') && url.searchParams.has('task')
      ? (z.uuid().safeParse(url.searchParams.get('task')).data ?? error(400))
      : null
  const drafts = await locals.db.$client<
    {
      id: string
      name: string | null
      location: string
      total: number
      version: string
      personal: boolean
      video: boolean
      image: boolean
      story: string
      alt: string
    }[]
  >`select count(*) over()::int total,u.id,u.version,u.video is not null as video,a.name,l.name location,u.recipient is not null as personal,u.photo is not null as image,
    u.content->>'story' story,u.content->>'alt' alt
    from supporter_updates u join animals a on a.id=u.animal join locations l on l.id=a."locationId"
    where u.discarded is null and u.id=${task} and u.author=${locals.editor} and u.published is null and not a.memorial
    limit 1`
  if (task && !drafts.some((d) => d.id === task)) error(404)
  const messages = await locals.db.$client<{ id: string; task: string; body: string }[]>`
     select n.id,n.task,n.body from editor_task_notes n where n.author=${locals.editor} and n.task=any(${drafts.map((d) => d.id)}::uuid[]) order by n.created,n.id`
  return {
    thanks: Array.from(
      await locals.db.$client<
        { id: string; name: string; n: number }[]
      >`select u.id,concat_ws(' · ',a.name,l.name) name,count(*)::int n from update_feedback f join supporter_updates u on u.id=f.post join animals a on a.id=u.animal join locations l on l.id=a."locationId" where f.heart and u.author=${locals.editor} and u.published>now()-interval '30 days' group by u.id,a.name,l.name order by u.published desc limit 3`,
    ),
    stalled: await locals.db.$client<
      { kind: string; interrupted: boolean; total: number }[]
    >`select kind,failure is distinct from 'handler failed' interrupted,count(*)::int total from jobs where done is null and attempts>=5 and (lease is null or due<=now()) group by 1,2 order by 1,2`,
    recent: await readActivity(locals, 5, { completedOnly: true }),
    total: drafts[0]?.total ?? 0,
    writing: Boolean(env.OPENAI_API_KEY),
    drafts: drafts.map((d) => ({
      ...d,
      notes: messages.filter((n) => n.task === d.id),
      key: crypto.randomUUID(),
    })),
    device: url.searchParams.has('device'),
  }
}

import { weeklyPlan } from '$lib/server/kai/kaiWork'
import { createHash } from 'node:crypto'
import { pendingTasks } from '$lib/server/kai/pending'
import type { LayoutServerLoad } from './$types'
import { env } from '$env/dynamic/private'
import { error } from '@sveltejs/kit'
export const load: LayoutServerLoad = async ({ locals, depends }) => {
  if (!locals.editor) error(403)
  depends('workspace:queue')
  const sql = locals.db.$client,
    actor = locals.editor
  const plan = await weeklyPlan(sql, actor)
  const queue = await pendingTasks(
    sql,
    actor,
    plan.filter((row) => !row.until),
  )
  const roster = await sql<
    { id: string; name: string; location: string; photo: string | null; active: boolean }[]
  >`select a.id,coalesce(a.name,'Mitfutter-Katze') name,l.name location,p.id photo,exists(select from supporters s where s.animal=a.id and has_access(s.person,a.id,null,now())) active from animals a join locations l on l.id=a."locationId" left join profiles p on p."animalId"=a.id and p.current and p.rights and a.listed and p."publishedAt" is not null where not a.memorial order by a.name,l.name,a.id`
  return {
    preferenceKey: createHash('sha256')
      .update('task-pins:' + actor)
      .digest('hex'),
    assistant: false,
    canSuggest: Boolean(env.OPENAI_API_KEY),
    queue: Array.from(queue),
    snoozed: plan.filter((row) => row.until).length,
    roster: Array.from(roster),
  }
}

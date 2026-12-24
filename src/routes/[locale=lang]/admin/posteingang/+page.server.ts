import type { PageServerLoad } from './$types'
import type { Summary } from '$lib/server/supporters/questions'
export const load: PageServerLoad = async ({ locals }) => {
  const rows = await locals.db.$client<
    (Summary & { email: string })[]
  >`select q.id,q.animal,u.email,a.name,l.name location,q.updated,q.closed,m.answer answered
 from questions q join users u on u.id=q.asker join animals a on a.id=q.animal join locations l on l.id=a."locationId"
 join question_messages m on m.id=q.version
 order by q.closed is not null,m.answer,case when not m.answer and q.closed is null then q.updated end asc,q.updated desc`
  return { items: Array.from(rows) }
}

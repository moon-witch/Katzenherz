import type { PageServerLoad } from './$types'
import type { Summary } from '$lib/server/supporters/questions'
export const load: PageServerLoad = async ({ locals, url }) => {
  const rows = await locals.db.$client<
    (Summary & { email: string; donor: string | null })[]
  >`select q.id,q.animal,u.email,u.name donor,left(m.body,90) preview,q."certificateYear",q."contactTopic" topic,a.name,coalesce(l.name,'Kontaktformular') location,q.updated,q.closed,m.answer answered
 from questions q join users u on u.id=q.asker left join animals a on a.id=q.animal left join locations l on l.id=a."locationId"
 join question_messages m on m.id=q.version
 order by q.closed is not null,m.answer,case when not m.answer and q.closed is null then q.updated end asc,q.updated desc`
  return { openOnly: url.searchParams.has('offen'), items: Array.from(rows) }
}

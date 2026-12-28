import { error, redirect } from '@sveltejs/kit'
import { id } from '$lib/server/supporters/questions'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const target = id(params.messageId)
  const root = locals.prefix
  if (!locals.member) redirect(303, root + '/anmelden?answer=' + target)
  const [thread] = await locals.db
    .$client`select q.id,q.animal from questions q join question_messages m on m.question=q.id where m.id=${target} and m.answer and q.asker=${locals.member}`
  if (!thread) error(404)
  redirect(
    303,
    root +
      '/mein-bereich/fragen/' +
      (thread.animal ?? 'kontakt') +
      '/' +
      thread.id +
      '#message-' +
      target,
  )
}

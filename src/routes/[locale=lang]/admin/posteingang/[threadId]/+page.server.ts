import { enqueue } from '$lib/server/supporters/notice'
import { error, fail, isHttpError, redirect } from '@sveltejs/kit'
import { requireEditor } from '$lib/server/auth/editor'
import { history, id, message } from '$lib/server/supporters/questions'
import type { PageServerLoad, Actions } from './$types'

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const thread = id(params.threadId)
  const sql = locals.db.$client
  const [row] = await sql<
    {
      animal: string | null
      certificateYear: number | null
      topic: number | null
      asker: string
      donor: string | null
      email: string
      name: string | null
      location: string
      photo: string | null
      alt: string | null
      version: string
      closed: string | null
      locale: string
    }[]
  >`
 select q.animal,q.asker,u.email,u.name donor,q."certificateYear",q."contactTopic" topic,a.name,coalesce(l.name,'Kontaktformular') location,p.photo,p.alt,q.version,q.closed,q.locale
 from questions q join users u on u.id=q.asker left join animals a on a.id=q.animal left join locations l on l.id=a."locationId"
 left join profiles p on p."animalId"=a.id and p.current and p.rights and a.listed and p."publishedAt" is not null
 where q.id=${thread}`
  if (!row) error(404)
  const [draft] = await sql<
    { body: string; approval: string; current: boolean }[]
  >`select body,approval,
 (version=${row.version} and recipient=${row.asker} and address=${row.email}) as current
 from answer_reviews where question=${thread} and editor=${locals.editor}`
  return {
    thread,
    row,
    entries: await history(sql, row.asker, row.animal, thread),
    notices: Array.from(
      await sql<
        { state: string; sent: string }[]
      >`select n.state,m.sent from question_messages m join notices n on m.id=n.target and n.purpose='answer' and n.recipient=${row.asker} where m.question=${thread} and m.answer order by m.sent desc`,
    ),
    note: (
      await sql<
        { body: string }[]
      >`select body from reply_notes where editor=${locals.editor!} and question=${thread} and version=${row.version}`
    )[0]?.body,
    draft: draft ?? null,
    review: !!draft?.current && url.searchParams.get('step') === 'review',
  }
}

function action(step: 'note' | 'review' | 'send' | 'close'): Actions[string] {
  return async ({ locals, params, request, url }) => {
    const thread = id(params.threadId)
    const fields = await request.formData()
    const sql = locals.db.$client
    try {
      await sql.begin(async (tx) => {
        const actor = await requireEditor(tx, locals)
        const [q] =
          await tx`select q.version,q.asker,q.closed,u.email,q.animal from questions q join users u on u.id=q.asker where q.id=${thread} for update of q for share of u`
        if (!q) error(404)
        const [cat] = q.animal
          ? await tx`select memorial from animals where id=${q.animal} for share`
          : []
        const approval = step === 'send' ? id(fields.get('approval')) : null
        if (step !== 'note' && step !== 'review' && fields.get('confirm') !== step) error(422)
        if (approval) {
          const [sent] =
            await tx`select from question_messages where id=${approval} and question=${thread} and author=${actor} and answer`
          if (sent) return
        }
        if (q.closed || q.version !== fields.get('version')) error(409)
        if (step === 'note') {
          const body = fields.get('message')
          if (typeof body !== 'string' || body.length > 4000) error(422)
          if (!body.trim()) {
            await tx`delete from reply_notes where editor=${actor} and question=${thread}`
            return
          }
          await tx`insert into reply_notes(editor,question,version,body)values(${actor},${thread},${q.version},${body}) on conflict(editor,question) do update set version=excluded.version,body=excluded.body`
          return
        }
        if (step === 'review') {
          await tx`delete from reply_notes where editor=${actor} and question=${thread}`
          const content = message.safeParse(fields.get('message'))
          if (!content.success) error(422)
          await tx`insert into answer_reviews(question,version,editor,recipient,address,body,edited)
 values(${thread},${q.version},${actor},${q.asker},${q.email},${content.data},now())
 on conflict(question) do update set edited=now(),version=excluded.version,editor=excluded.editor,recipient=excluded.recipient,address=excluded.address,body=excluded.body,approval=excluded.approval`
          return
        }
        if (approval) {
          const [review] =
            await tx`select body from answer_reviews where question=${thread} and approval=${approval} and version=${q.version} and editor=${actor} and recipient=${q.asker} and address=${q.email}`
          if (!review) error(409)
          await tx`insert into question_messages(id,question,author,answer,body) values(${approval},${thread},${actor},true,${review.body})`
          const [preference] =
            await tx`select answers from preferences where member=${q.asker} for share`
          const key = 'answer:' + approval
          if (!cat?.memorial && preference?.answers !== false)
            await enqueue(tx, q.asker, 'answer', approval, key)
          else
            await tx`insert into notices(operation,recipient,purpose,target,state) values(${key},${q.asker},'answer',${approval},'suppressed')`
        } else {
          await tx`update questions set closed=now(),"closedBy"=${actor},updated=now() where id=${thread}`
        }
        await tx`delete from reply_notes where question=${thread}`
        await tx`delete from answer_reviews where question=${thread}`
        await tx`insert into audit(actor,action,target,request) values(${actor},${approval ? 'question-answered' : 'question-closed'},${approval ?? thread},${locals.requestId})`
      })
    } catch (e) {
      if (isHttpError(e) && [409, 422].includes(e.status))
        return fail(e.status, {
          problem:
            e.status === 409
              ? 'Das Gespräch hat sich geändert. Bitte erneut prüfen.'
              : 'Antwort und Bestätigung prüfen.',
        })
      throw e
    }
    if (step === 'note') return { saved: true }
    redirect(303, url.pathname + (step === 'review' ? '?step=review' : ''))
  }
}
export const actions = {
  note: action('note'),
  review: action('review'),
  send: action('send'),
  close: action('close'),
} satisfies Actions

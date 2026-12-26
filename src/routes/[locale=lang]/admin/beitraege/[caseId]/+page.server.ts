import { withKai } from '$lib/server/kai/operations'
import { history, investigate } from '$lib/server/kai/reviewTools'
import { env } from '$env/dynamic/private'
import type { PageServerLoad, Actions } from './$types'
import { z } from 'zod'
import { error } from '@sveltejs/kit'
import { syncJournal } from '$lib/server/payments/settlements'
import { resolveCase } from '$lib/server/payments/review'
import { requireEditor } from '$lib/server/auth/editor'
const id = (value: string) => z.uuid().safeParse(value).data ?? error(404)
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const sql = locals.db.$client
  const [item] = await sql<
    {
      id: string
      currency: string
      method: string
      status: string
      rappen: number
      current_paid: number | null
      upcoming: number | null
      paused: boolean
      unresolved: boolean
      releasable: boolean
      evidence: string
      stopKind: string | null
      state: string | null
      retryable: boolean
    }[]
  >`select o.id,o.currency,o.method,o.status,o.rappen,s.current_paid,s.upcoming,s.paused,s.unresolved,s.releasable,s.evidence,m.state,m."stopKind",
 (j.done is null and (j.failure is not null or j.attempts>=5) and (j.lease is null or j.due<=now())) retryable
 from payment_orders o join payment_summary s on s.id=o.id left join mandates m on m.contract=o.id left join jobs j on j.operation='stop:'||o.id where o.id=${id(params.caseId)}`
  if (!item) error(404)
  const events = await sql<
    {
      reference: string
      result: string | null
      kind: string
      occurred: string
      amount: number
      currency: string
      reason: string | null
      checked: string | null
      resolution: string | null
    }[]
  >`select e.reference,e.result,e.kind,e.occurred,e.amount,e.currency,c.reason,c.checked,c.resolution from payment_events e left join payment_cases c on c.event=e.id where e.intent=${item.id} order by occurred`
  const reminders = await sql<{ id: string; due: string; created: string; state: string }[]>`
    select id,"renewalDue" due,created,state from notices
    where target=${item.id} and purpose='renewal' order by "renewalDue" desc`
  const [overdue] = await sql<
    { state: string; cancel_at: string | null }[]
  >`select state,cancel_at from overdue_notices where contract=${item.id}`
  const resolutions = await sql<
    { id: string; created: string; reason: string }[]
  >`select id,created,reason from payment_resolutions where contract=${item.id} order by created desc`
  return {
    diagnostics: url.searchParams.has('_card')
      ? await withKai(locals, async (client) => ({
          ledger: await history.call(client, { order: item.id }),
          review: await investigate.call(client, { order: item.id }),
        })).catch(() => null)
      : null,
    item,
    overdue,
    resolutions: Array.from(resolutions),
    events: Array.from(events),
    reminders: Array.from(reminders),
  }
}
export const actions = {
  default: async ({ locals, params, request }) => {
    const fields = await request.formData()
    const retry = fields.get('retry') === 'stop'
    const sql = locals.db.$client
    const target = id(params.caseId)
    await sql.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      if (fields.has('resolve')) {
        if (!(await resolveCase(tx, actor, target, locals.requestId, fields))) error(409)
        return
      }
      if (retry) {
        const [job] =
          await tx`update jobs j set attempts=0,due=now(),lease=null,failure=null from mandates m
 where j.operation='stop:'||m.contract and m.contract=${target} and m.state='cancelling' and j.done is null
 and (j.failure is not null or j.attempts>=5) and (j.lease is null or j.due<=now()) returning j.id`
        if (!job) error(409)
      }
      await tx`insert into audit(actor,action,target,request) values(${actor},${retry ? 'retry-stop' : 'payment-recheck'},${target},${locals.requestId})`
    })
    if (retry) return { retry, count: 0 }
    if (fields.has('resolve')) return { resolved: true, count: 0 }
    const count = await syncJournal(sql, env.BETTER_AUTH_SECRET, target)
    await sql`update payment_cases c set checked=now() from payment_events e where e.intent=${target} and e.id=c.event`
    return { retry, count }
  },
} satisfies Actions

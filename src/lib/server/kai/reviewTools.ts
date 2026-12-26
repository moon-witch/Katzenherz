import { z } from 'zod'
import { readTool } from './tools'
import { pendingTasks } from './pending'
import { annualReview } from '../supporters/annual'
const count = z.int().nonnegative()
const order = z.strictObject({ order: z.uuid() })
export const pending = readTool(
  'list_pending_tasks',
  'Count open editor tasks by priority',
  z.strictObject({}),
  z.strictObject({
    total: count,
    urgent: count,
    groups: z.array(z.strictObject({ area: z.string().max(30), count })).max(20),
  }),
  async (tx, _, actor) => {
    const work = await pendingTasks(tx, actor)
    const groups = new Map<string, number>()
    for (const item of work) {
      const area = item.path.split(/[/?]/)[1]
      const key = item.path.startsWith('?') ? 'entwuerfe' : area
      groups.set(key, (groups.get(key) ?? 0) + 1)
    }
    return {
      total: work.length,
      urgent: work.filter((r) => r.priority === 1).length,
      groups: Array.from(groups, ([area, count]) => ({ area, count })),
    }
  },
)
export const annual = readTool(
  'prepare_annual_certificates',
  'Prepare a Zurich annual statement review with exceptions, without issuance',
  z.strictObject({ year: z.int().min(1900).max(9998) }),
  z.strictObject({
    year: count,
    total: count,
    review: count,
    previous: count,
    unlinked: count,
    crossYear: count,
  }),
  async (tx, { year }) => {
    const [row] =
      await tx`select count(*)::int n from direct_donors where member is null and jsonb_array_length(history)>0`
    const rows = await annualReview(tx, year)
    return {
      year,
      total: rows.length,
      review: rows.filter((r) => r.flags.length || r.guest || r.duplicate).length,
      previous: rows.filter((r) => r.previous).length,
      unlinked: row.n,
      crossYear: rows.filter((r) => r.items.some((i) => i.cross_year)).length,
    }
  },
)
export const history = readTool(
  'get_payment_history',
  'Summarize accepted postings for a payment order in CHF minor units',
  order,
  z.strictObject({
    entries: count,
    paid: count,
    refunds: count,
    net: z.int(),
    months: z.array(z.strictObject({ month: z.string().max(7), net: z.int() })).max(12),
  }),
  async (tx, { order }) => {
    const [row] = await tx`with postings as (
 select l.id,l.amount,to_char(e.occurred at time zone 'Europe/Zurich','YYYY-MM') as month from ledger l join payment_events e on e.id=l.event where l.intent=${order} and l.accepted and l.currency='CHF')
 select coalesce((select jsonb_agg(m order by month desc) from (select month,sum(amount) net from postings group by month order by month desc limit 12) m),'[]') as months,count(l.id)::int entries,coalesce(sum(greatest(l.amount,0)),0)::float8 paid,
 coalesce(sum(greatest(-l.amount,0)),0)::float8 refunds,coalesce(sum(l.amount),0)::float8 net
 from payment_orders o left join postings l on true where o.id=${order} group by o.id`
    return row
  },
)
export const investigate = readTool(
  'investigate_payment',
  'Compare charges with the terms of their own period without changing the order',
  order,
  z.strictObject({
    paused: z.boolean(),
    open: z.boolean(),
    current: count.nullable(),
    next: count.nullable(),
    mismatches: count,
    examples: z
      .array(z.strictObject({ period: z.int(), expected: count, received: z.int() }))
      .max(10),
  }),
  async (tx, { order }) => {
    const [row] =
      await tx`select paused,unresolved,current_paid,upcoming from payment_summary where id=${order}`
    if (!row) throw Error()
    const issues = await tx`with charges as (
 select e.id,e.period,e.amount received,coalesce((select t.amount from contribution_terms t where t.contract=o.id and e.period>0 and t.effective_period<=e.period order by effective_period desc,version desc limit 1),o.rappen) expected
 from payment_orders o join payment_events e on o.id=e.intent where o.id=${order} and e.kind='paid' and e.recognized_account and e.method=o.method and e.currency='CHF')
 select period,expected,received,count(*) over()::int total from charges where expected<>received order by period desc,id limit 10`
    return {
      paused: row.paused,
      open: row.unresolved,
      current: row.current_paid,
      next: row.upcoming,
      mismatches: issues[0]?.total ?? 0,
      examples: issues.map(({ period, expected, received }) => ({ period, expected, received })),
    }
  },
)
// The review stays in the protected UI. Only changed fields and audience cross MCP.
export const publication = readTool(
  'preview_publication',
  'Inspect the exact working revision before publication without granting approval',
  z.strictObject({ version: z.uuid() }),
  z.strictObject({
    version: z.uuid(),
    kind: z.enum(['profile', 'campaign', 'story', 'page', 'memorial', 'update']),
    audience: z.enum(['public', 'supporters', 'withdrawn']),
    changed: z.array(z.string().max(64)).max(64),
    reviewed: z.boolean(),
  }),
  async (tx, { version }, actor) => {
    const [row] = await tx`select w.version,w.kind,w.approval is not null reviewed,
 case when w.kind='update' then 'supporters' when w.kind='profile' and w.content->>'listed'='false' then 'withdrawn' else 'public' end audience,
 array(select k from (select jsonb_object_keys(w.content) k union select jsonb_object_keys(w.baseline)) keys
 where w.content->k is distinct from w.baseline->k order by k) changed
 from kai_work w where w.version=${version} and w.author=${actor} and w.published is null and w.eligible and w.kind<>'reply'
 and (w.kind<>'update' or exists(select from supporter_updates u where u.version=w.version and u.recipient is null))`
    return row
  },
)
export const reviewTools = [publication, pending, annual, history, investigate]

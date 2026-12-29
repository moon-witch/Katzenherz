import { receivedGifts } from './received'
import { member } from '../auth/member'

import { minimum } from '../../contribution'
import { memberRecord } from '../supporters/direct'
import { accountAnimals } from '../supporters/coverage'
import { publishedSelection } from '../kai/routine'
import { results } from '../content/campaigns'

import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
import { contributions, cursor, period } from '../supporters/impact'
import { localSimulation, CheckoutPaused, checkoutRoutes } from './routes'
import { checkout, PaymentConflict } from './payments'
import { donationAmount, selectedMonthly } from './quote'
import { catalogue } from '../catalogue'
import { limit } from '../auth/editor'

export async function offers({
  locals,
  params,
  url,
}: Pick<RequestEvent, 'locals' | 'params' | 'url'>) {
  const selection = !!params.animalId && url.searchParams.get('auswahl') === '1'
  const monthly = params.animalId ? selectedMonthly(url.searchParams) : null
  const { animalId, slug } = params
  if (animalId !== undefined && !z.uuid().safeParse(animalId).success) error(404)
  if (animalId && !locals.member && !selection) {
    const q = new URLSearchParams({ sponsor: animalId })
    if (monthly) q.set('monthly', (monthly / 100).toFixed(2))
    redirect(303, locals.prefix + '/anmelden?' + q)
  }
  const cat = animalId
    ? (await catalogue(locals, { id: animalId, availableOnly: true, limit: 1 }))[0]
    : null
  if (animalId && !cat) error(404)
  const campaigns = animalId ? [] : await results(locals.db.$client).catch(() => null)
  if (slug && !campaigns) error(503)
  const campaign = campaigns?.find((c) => c.slug === slug)
  if (slug && !campaign) error(404)
  const [existing] =
    animalId && locals.member
      ? await locals.db
          .$client`select id,status from open_sponsorships where payer=${locals.member} and animal=${animalId} limit 1`
      : []
  if (existing)
    redirect(
      303,
      locals.prefix +
        (existing.status === 'paid' ? '/mein-bereich/patenschaften' : '/beitrag/' + existing.id),
    )
  const [direct] =
    animalId && locals.member
      ? await locals.db
          .$client`select s.amount from direct_sponsorships s join direct_donors d on s.donor=d.id where d.member=${locals.member} and s.animal=${animalId} and direct_access(d.member,s.animal,null,now())`
      : []
  const open = (campaigns ?? []).filter((c) => c.open)
  // Honour the same published homepage pin as the hero, unless the donor
  // has explicitly chosen a target. A closed pin falls back to the open list.
  let donation = !animalId && !slug ? url.searchParams.get('donation') : null
  if (!animalId && !slug && donation === null && open.length > 1) {
    const pinned = (await publishedSelection(locals.db.$client))?.selection.campaign
    donation = open.find((c) => c.id === pinned)?.id ?? null
  }
  return {
    selection,
    payment: !!monthly && !selection,
    donation,
    currency: locals.currency,
    methods: checkoutRoutes(undefined, locals.currency),
    direct: !!direct,
    bankAmount: direct ? Number(direct.amount) : null,
    initial: monthly ?? Math.max(minimum, Number(direct?.amount ?? minimum)),
    cat: cat ?? null,
    campaign: campaign ?? null,
    unavailable: campaigns === null,
    campaigns: open,
    key: crypto.randomUUID(),
  }
}
export async function pay(event: RequestEvent) {
  const { locals, params, request, cookies, getClientAddress } = event
  if (!localSimulation(locals.origin)) error(503)
  const data = await request.formData()
  if (data.get('currency') !== locals.currency) return fail(400, { invalid: true })
  const sql = locals.db.$client
  const animal = params.animalId ?? null
  if (animal && !locals.member) error(403)
  if ((await limit(sql, 'checkout', getClientAddress(), 60, 600)).blocked) error(429)
  const [campaign] = params.slug
    ? await sql`select id from campaigns where slug=${params.slug} and released is not null`
    : []
  if (params.slug && !campaign) error(404)
  const key = String(data.get('key'))
  if (
    (data.has('beneficiary') && (data.get('beneficiary') || null) !== (campaign?.id ?? null)) ||
    (data.get('campaign') || null) !== (campaign?.id ?? null) ||
    (!campaign && data.has('revision'))
  )
    return fail(400, { invalid: true })
  let id: string
  try {
    id = await checkout(sql, locals.member, {
      key,
      currency: locals.currency,
      method: data.get('method'),
      receiptEmail: data.get('receiptEmail') ?? undefined,
      animal,
      campaign: campaign?.id ?? null,
      campaignVersion: campaign ? data.get('revision') || null : null,
      rappen: donationAmount(String(data.get(animal ? 'monthly' : 'amount'))),
      display: data.get('publish') === 'yes' ? String(data.get('display') ?? '') : undefined,
      transfer: data.get('transfer') === 'yes',
      consent: !animal || data.get('consent') === 'yes',
      locale: locals.locale,
    })
  } catch (e) {
    if (e instanceof CheckoutPaused) error(503)
    if (e instanceof PaymentConflict || e instanceof z.ZodError) return fail(400, { invalid: true })
    throw e
  }
  if (!animal && !locals.member)
    cookies.set('kh-donation-' + id, key, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: event.url.protocol === 'https:',
      maxAge: 86400,
    })
  redirect(303, locals.prefix + '/beitrag/' + id)
}
type Plan = {
  current: number
  upcoming: number
  period: number
  editable: boolean
  id: string
  currency: string
  method: string
  animal: string
  name: string | null
  location: string
  state: 'active' | 'cancelling' | 'cancelled'
  due: string
  grace: string | null
  active: boolean
  stopKind: string | null
  confirmed: string | null
  paidEnd: string
  graceEnded: boolean
  paused: boolean
  cancelAt: string | null
}
type AccountRequest = Pick<RequestEvent, 'locals' | 'url'>
async function agreements({ locals, url }: AccountRequest) {
  const user = member(locals)
  const sql = locals.db.$client
  const plans = await sql<
    Plan[]
  >`select o.id,o.currency,o.method,o.animal,a.name,l.name as location,m.state,paid.amount as current,coalesce(m."nextAmount",o.rappen) upcoming,m.period,h.contract is not null paused,d.cancel_at "cancelAt",(h.contract is null and m.due>now() and m.failure is null and m.state='active') editable,m."stopKind",m.confirmed,m.due,m.failure+interval '168 hours' as grace,
 c.starts<=now() and now()<c.ends as active,c.ends "paidEnd",coalesce(m.failure+interval '168 hours'<=now(),false) as "graceEnded"
 from payment_orders o join mandates m on m.contract=o.id join coverage c on c.contract=m.contract and c.period=m.period
 left join collection_holds h on h.contract=m.contract left join overdue_notices d on d.contract=m.contract join ledger paid on paid.id=c.entry join animals a on o.animal=a.id join locations l on l.id=a."locationId"
 where o.payer=${user} order by o.created desc`
  return {
    direct: await memberRecord(sql, user, cursor(url.searchParams, 'transfer')),
    plans: Array.from(plans),
  }
}
export async function sponsorships(event: AccountRequest) {
  const { locals } = event,
    user = member(locals),
    sql = locals.db.$client
  const [cats, received, latest] = await Promise.all([
    accountAnimals(sql, user, locals.locale),
    receivedGifts(sql, user),
    sql<{ animal: string; published: string; teaser: string }[]>`
    select s.animal,u.published, left(coalesce(u.content->'translations'->${locals.locale}::text->>'story',u.content->>'story'),125) teaser
    from account_animals s join lateral (
      select content,published from supporter_updates p where p.animal=s.animal and p.published<=now() and may_read_update(${user},p)
      order by p.published desc,p.id desc limit 1
    ) u on true where s.person=${user}`,
  ])
  return {
    cats: cats.map((cat) => ({
      ...cat,
      published: latest.find((p) => p.animal === cat.id)?.published,
      teaser: latest.find((p) => p.animal === cat.id)?.teaser,
    })),
    received: Array.from(received),
  }
}
export async function billing(event: AccountRequest) {
  const { locals, url } = event
  const sql = locals.db.$client,
    user = member(locals)
  const [clock] = await sql`select (now() at time zone 'Europe/Zurich')::date::text today`
  const filters = new URLSearchParams(url.searchParams)
  if (!['from', 'to', 'period', 'month'].some((k) => filters.has(k))) filters.set('period', 'all')
  const range = period(filters, clock.today)
  return {
    range,
    ...(await agreements(event)),
    singles: await contributions(
      sql,
      user,
      null,
      cursor(url.searchParams, 'once'),
      true,
      locals.locale,
    ),
    ...(await contributions(
      sql,
      user,
      range,
      cursor(url.searchParams),
      false,
      locals.locale,
      true,
    )),
  }
}
export async function overview({ locals }: Pick<RequestEvent, 'locals'>) {
  const user = member(locals),
    sql = locals.db.$client
  const [summary] = await sql<{ gift: boolean; displayName: string }[]>`
 select name "displayName",exists(select from gifts g join payment_orders o on o.id=g.contract where o.payer=u.id) gift
 from users u where u.id=${user}`
  // Preserve native amounts for donors. Only impact estimates use the CHF settlement value.
  const groups = await sql<
    { currency: string; campaign: string | null; amount: number; chf: number }[]
  >`
    with entries as (
      select l.currency, o.campaign, l.amount, l."reportingChf" chf
      from payment_orders o join ledger l on l.intent=o.id join payment_events e on e.id=l.event
      where o.payer=${user} and l.accepted and l.currency=o.currency
      union all
      select 'CHF',null,t.amount,t.amount from current_transfers t join direct_donors d on d.id=t.donor
      where d.member=${user} and t.amount>0
    )
    select currency,campaign,sum(amount)::float8 amount,sum(chf)::float8 chf
    from entries group by grouping sets ((currency),(currency,campaign))
    having grouping(campaign)=1 or campaign is not null order by currency`
  const totals = groups.filter((g) => !g.campaign)
  return {
    ...summary,
    total: totals.reduce((sum, g) => sum + g.chf, 0),
    amounts: totals.filter((g) => g.amount > 0),
    participation: groups.filter((g) => g.campaign && g.amount > 0),
    direct: await memberRecord(sql, user, null, true),
    cats: await accountAnimals(sql, user, locals.locale),
  }
}

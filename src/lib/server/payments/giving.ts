import { receivedGifts } from './received'
import { member } from '../auth/member'
import { recognitionSettings } from './sponsorship'
import { minimum } from '../../contribution'
import { memberRecord } from '../supporters/direct'
import { accountAnimals } from '../supporters/coverage'
import { publishedSelection } from '../kai/routine'
import { results } from '../content/campaigns'
import type { Story } from '../../editorial/story'
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
import { contributions, cursor } from '../supporters/impact'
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
    initial: monthly ?? Math.max(minimum, Number(direct?.amount ?? minimum)),
    cat: cat ?? null,
    campaign: campaign ?? null,
    unavailable: campaigns === null,
    campaigns: open,
    reports: campaign
      ? Array.from(
          await locals.db.$client<
            Story[]
          >`select * from published_stories where campaign=${campaign.id} order by published desc,entry`,
        )
      : [],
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
    credits: await recognitionSettings(sql, user),
    direct: await memberRecord(sql, user, cursor(url.searchParams, 'transfer')),
    plans: Array.from(plans),
  }
}
export async function sponsorships(event: AccountRequest) {
  const { locals } = event,
    user = member(locals),
    sql = locals.db.$client
  return {
    ...(await agreements(event)),
    cats: await accountAnimals(sql, user),
    received: Array.from(await receivedGifts(sql, user)),
  }
}
export async function billing(event: AccountRequest) {
  const { locals, url } = event
  return {
    ...(await agreements(event)),
    ...(await contributions(locals.db.$client, member(locals), null, cursor(url.searchParams))),
  }
}
export async function overview({ locals }: Pick<RequestEvent, 'locals'>) {
  const user = member(locals),
    sql = locals.db.$client
  const [summary] = await sql<
    { total: number; grace: boolean; gift: boolean; displayName: string }[]
  >`
 select name "displayName",exists(select from gifts g join payment_orders o on o.id=g.contract where o.payer=u.id) gift,
 exists(select from payment_orders o join mandates m on m.contract=o.id where o.payer=u.id and m.state='active' and m.failure+interval '168 hours'>now()) grace,
 (select coalesce(sum(l."reportingChf"),0)::float8 from payment_orders o join ledger l on l.intent=o.id join payment_events e on e.id=l.event where o.payer=u.id and l.accepted and l.currency=o.currency) total
 from users u where u.id=${user}`
  return {
    ...summary,
    direct: await memberRecord(sql, user, null, true),
    cats: await accountAnimals(sql, user),
  }
}

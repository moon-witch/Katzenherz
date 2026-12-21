import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
import { checkout, PaymentConflict } from './payments'
import { donationAmount } from './quote'
import { catalogue } from './catalogue'
import { limit } from './editor'

export function member(locals: App.Locals) {
  if (!locals.member) redirect(303, '/' + locals.locale + '/anmelden')
  return locals.member
}
type Campaign = {
  id: string
  slug: string
  title: string
  purpose: string
  target: number
  total: number
  closes: string
  open: boolean
}
export async function offers({ locals, params }: Pick<RequestEvent, 'locals' | 'params'>) {
  const { animalId, slug } = params
  if (animalId && !locals.member)
    redirect(303, '/' + locals.locale + '/anmelden?sponsor=' + encodeURIComponent(animalId))
  const cat = animalId
    ? (await catalogue(locals)).find((c) => c.id === animalId && c.available)
    : null
  if (animalId && !cat) error(404)
  const campaigns = animalId
    ? []
    : await locals.db.$client<Campaign[]>`
 select c.id,c.title,c.slug,c.purpose,c.target,c.closes,c.open and c.closes>now() as open,
 coalesce(sum(l.amount) filter(where l.accepted),0)::int as total
 from campaigns c left join payment_orders o on o.campaign=c.id left join ledger l on l.intent=o.id
 where c.open group by c.id order by c.closes`
  const campaign = campaigns.find((c) => c.slug === slug)
  if (slug && !campaign) error(404)
  return {
    cat: cat ?? null,
    campaign: campaign ?? null,
    campaigns: Array.from(campaigns),
    key: crypto.randomUUID(),
  }
}
export async function pay(event: RequestEvent) {
  const { locals, params, request, cookies, getClientAddress } = event
  if (!['localhost', '127.0.0.1'].includes(new URL(locals.origin).hostname)) error(503)
  const data = await request.formData()
  const sql = locals.db.$client
  const animal = params.animalId ?? null
  if (animal && !locals.member) error(403)
  if ((await limit(sql, 'checkout', getClientAddress(), 60, 600)).blocked) error(429)
  const [campaign] = params.slug
    ? await sql`select id from campaigns where slug=${params.slug}`
    : []
  if (params.slug && !campaign) error(404)
  const key = String(data.get('key'))
  let id: string
  try {
    id = await checkout(sql, animal ? locals.member : null, {
      key,
      method: data.get('method'),
      animal,
      campaign: campaign?.id ?? null,
      rappen: animal ? Number(data.get('rappen')) : donationAmount(String(data.get('amount'))),
      consent: !animal || data.get('consent') === 'yes',
      locale: locals.locale,
    })
  } catch (e) {
    if (e instanceof PaymentConflict || e instanceof z.ZodError) return fail(400, { invalid: true })
    throw e
  }
  if (!animal)
    cookies.set('kh-donation-' + id, key, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: event.url.protocol === 'https:',
      maxAge: 86400,
    })
  redirect(303, '/' + locals.locale + '/beitrag/' + id)
}
type Plan = {
  id: string
  method: string
  animal: string
  name: string | null
  location: string
  state: 'active' | 'cancelling' | 'cancelled'
  due: string
  grace: string | null
  active: boolean
}
export async function account({ locals }: Pick<RequestEvent, 'locals'>) {
  const user = member(locals)
  const sql = locals.db.$client
  const plans = await sql<
    Plan[]
  >`select o.id,o.method,o.animal,a.name,l.name as location,m.state,m.due,m.failure+interval '168 hours' as grace,
 has_access(o.payer,o.animal,null,now()) as active from payment_orders o join mandates m on m.contract=o.id
 join animals a on o.animal=a.id join locations l on l.id=a."locationId"
 where o.payer=${user} order by o.created desc`
  const received = await sql<
    {
      animal: string
      name: string | null
      location: string
      start: string
      months: number
      expired: boolean
      started: boolean
    }[]
  >`select o.animal,a.name,l.name as location,g."startDay"::text as start,g.months,
 (now() at time zone 'Europe/Zurich')::date>=g."endDay" as expired,(now() at time zone 'Europe/Zurich')::date>=g."startDay" as started
 from gifts g join payment_orders o on g.contract=o.id join animals a on o.animal=a.id join locations l on a."locationId"=l.id where g.beneficiary=${user} and o.status='paid' order by g."startDay" desc`
  const payments = await sql<
    { id: string; amount: number; booked: string; method: string; name: string }[]
  >`select o.id,l.amount,l.booked,o.method,a.name from ledger l
 join payment_orders o on o.id=l.intent join animals a on a.id=o.animal where o.payer=${user} and l.accepted order by l.booked desc`
  return {
    plans: Array.from(plans),
    received: Array.from(received),
    payments: Array.from(payments),
    total: payments.reduce((sum, p) => sum + p.amount, 0),
  }
}

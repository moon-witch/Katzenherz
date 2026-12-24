import { accountAnimals } from '../supporters/coverage'
import { results } from '../content/campaigns'
import type { Story } from '../../editorial/story'
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit'
import { z } from 'zod'
import { contributions } from '../supporters/impact'
import { checkout, PaymentConflict } from './payments'
import { donationAmount } from './quote'
import { catalogue } from '../catalogue'
import { limit } from '../auth/editor'

export function destination(value?: string | null) {
  if (!value) return ''
  if (
    [
      'konto',
      'zahlungen',
      'wirkung',
      'benachrichtigungen',
      'fragen',
      'patenschaften',
      'geschenke',
      'favoriten',
    ].includes(value)
  )
    return value
  const [section, id, extra] = value.split('/')
  return extra === undefined &&
    ['nachrichten', 'katzen', 'fragen'].includes(section) &&
    z.uuid().safeParse(id).success
    ? value
    : ''
}
export function member(locals: App.Locals) {
  if (!locals.member)
    redirect(
      303,
      locals.prefix +
        '/anmelden' +
        (destination(locals.destination)
          ? '?next=' + encodeURIComponent(destination(locals.destination))
          : ''),
    )
  return locals.member
}
export async function offers({ locals, params }: Pick<RequestEvent, 'locals' | 'params'>) {
  const { animalId, slug } = params
  if (animalId && !locals.member)
    redirect(303, locals.prefix + '/anmelden?sponsor=' + encodeURIComponent(animalId))
  const cat = animalId
    ? (await catalogue(locals)).find((c) => c.id === animalId && c.available)
    : null
  if (animalId && !cat) error(404)
  const campaigns = animalId ? [] : await results(locals.db.$client).catch(() => null)
  if (slug && !campaigns) error(503)
  const campaign = campaigns?.find((c) => c.slug === slug)
  if (slug && !campaign) error(404)
  return {
    cat: cat ?? null,
    campaign: campaign ?? null,
    unavailable: campaigns === null,
    campaigns: (campaigns ?? []).filter((c) => c.open),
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
  if (!['localhost', '127.0.0.1'].includes(new URL(locals.origin).hostname)) error(503)
  const data = await request.formData()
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
      method: data.get('method'),
      animal,
      campaign: campaign?.id ?? null,
      campaignVersion: campaign ? data.get('revision') || null : null,
      rappen: animal ? Number(data.get('rappen')) : donationAmount(String(data.get('amount'))),
      consent: !animal || data.get('consent') === 'yes',
      locale: locals.locale,
    })
  } catch (e) {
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
  id: string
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
}
export async function account({ locals }: Pick<RequestEvent, 'locals'>) {
  const user = member(locals)
  const sql = locals.db.$client
  const plans = await sql<
    Plan[]
  >`select o.id,o.method,o.animal,a.name,l.name as location,m.state,m."stopKind",m.confirmed,m.due,m.failure+interval '168 hours' as grace,
 c.starts<=now() and now()<c.ends as active,c.ends "paidEnd",coalesce(m.failure+interval '168 hours'<=now(),false) as "graceEnded"
 from payment_orders o join mandates m on m.contract=o.id join coverage c on c.contract=m.contract and c.period=m.period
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
  return {
    cats: await accountAnimals(sql, user),
    plans: Array.from(plans),
    received: Array.from(received),
    ...(await contributions(sql, user)),
  }
}

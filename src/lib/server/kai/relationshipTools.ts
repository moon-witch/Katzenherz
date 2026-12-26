import { invitation } from '../../direct'
import { z } from 'zod'
import { readTool } from './tools'
import { audience } from '../supporters/audience'
import { farewellPlan } from '../animals/farewell'
import { locales } from '../../i18n'
const animal = z.strictObject({ animal: z.uuid() })
const count = z.int().nonnegative()
export const getCat = readTool(
  'get_cat',
  'Inspect an animal and its current profile and working revisions',
  animal,
  z.strictObject({
    id: z.uuid(),
    name: z.string().max(200),
    location: z.string().max(200),
    listed: z.boolean(),
    available: z.boolean(),
    base: z.uuid().nullable(),
    draft: z.uuid().nullable(),
  }),
  async (tx, { animal }, actor) => {
    const [cat] =
      await tx`select a.id,coalesce(a.name,'Mitfutter-Katze') name,l.name location,a.listed,a.available,p.id base,d.version draft from animals a join locations l on a."locationId"=l.id left join profiles p on p."animalId"=a.id and p.current left join profile_drafts d on d.animal=a.id and d.author=${actor} where a.id=${animal} and not a.memorial`
    return cat
  },
)
const relation = z.strictObject({
  relationship: z.uuid(),
  kind: z.enum(['gift', 'monthly', 'direct']),
  active: z.boolean(),
})
export const sponsors = readTool(
  'list_sponsors',
  'Count current and former supporters and list opaque sponsorship references',
  animal.extend({ offset: count.max(100000) }),
  z.strictObject({
    active: count,
    past: count,
    more: z.boolean(),
    items: z.array(relation).max(25),
  }),
  async (tx, { animal, offset }) => {
    const [row] = await tx`with people as (${audience(tx)}), recipients as
 (select person,bool_or(active) active from people where animal=${animal} group by person)
 select count(*) filter(where active)::int active,count(*) filter(where not active)::int past from recipients`
    const rows = await tx`with people as (${audience(tx)})
 select distinct r.relationship,r.kind,p.active from sponsorship_records r
 left join direct_sponsorships d on d.relationship=r.relationship
 join people p on p.animal=r.animal and p.person=coalesce(r.person,d.donor)
 where r.animal=${animal}
 union select t.relationship,'direct',p.active from direct_past_terms t join direct_donors d on d.id=t.donor
 join people p on p.person=d.member and p.animal=t.animal where t.animal=${animal}
 and not exists(select from sponsorship_records r where r.relationship=t.relationship)
 order by active desc,relationship limit 26 offset ${offset}`
    return { ...row, items: rows.slice(0, 25), more: rows.length > 25 }
  },
)
export const sponsorship = readTool(
  'get_sponsorship',
  'Read one agreement without identifying its donor',
  animal.extend({ relationship: z.uuid() }),
  z.strictObject({
    kind: relation.shape.kind,
    state: z.string().max(40),
    paidUntil: z.string().max(40).nullable(),
    order: z.uuid().nullable(),
    amount: count.nullable(),
  }),
  async (tx, { animal, relationship }) => {
    const [row] =
      await tx`select r.kind,r.state,r.paid_until::text as "paidUntil",r.contract as "order",
 case when r.kind='direct' then d.amount else coalesce(s.current_paid,s.original) end amount
 from sponsorship_records r left join direct_sponsorships d on d.relationship=r.relationship
 left join payment_summary s on s.id=r.contract where r.relationship=${relationship} and r.animal=${animal}
 union all select 'direct','ended',(p.ends+1)::text,null,p.amount from direct_past_terms p where p.relationship=${relationship} and p.animal=${animal}
 and not exists(select from sponsorship_records r where r.relationship=p.relationship) order by "paidUntil" desc nulls first limit 1`
    return row
  },
)
export const prepareInvite = readTool(
  'prepare_invitation',
  'Review one current invitation without issuing it',
  z.strictObject({ donor: z.uuid(), version: z.uuid() }),
  z.strictObject({
    language: z.enum(locales),
    eligible: z.boolean(),
    agreements: count,
    transfers: count,
    preview: z.strictObject({ subject: z.string().max(200), text: z.string().max(3000) }),
  }),
  async (tx, { donor, version }, _actor, origin) => {
    const [row] =
      await tx`select d.language,d.delivery in ('draft','failed','sent') and not exists(select from direct_sponsorships s join animals a on s.animal=a.id where s.donor=d.id and a.memorial) eligible,
 (select count(*)::int from direct_sponsorships s where s.donor=d.id) agreements,jsonb_array_length(d.history) transfers from direct_donors d where id=${donor} and version=${version}`
    if (!row) throw Error('Review expired')
    return { ...row, preview: invitation(row.language, origin) }
  },
)
export const farewell = readTool(
  'prepare_farewell',
  'Preview follow-up work for a prospective farewell date without changing status',
  animal.extend({ day: z.iso.date() }),
  z.strictObject({ direct: count, sponsor: count, gifts: count, pending: count, cases: count }),
  async (tx, { animal, day }) => {
    const [cat] =
      await tx`select from animals where id=${animal} and not memorial and (birth is null or birth<=${day}::date) and ${day}::date<=(now() at time zone 'Europe/Zurich')::date`
    if (!cat) throw Error()
    const [counts] =
      await tx`select count(*) filter(where kind='direct')::int direct,count(*) filter(where kind='sponsor')::int sponsor,count(*) filter(where kind='balance')::int gifts,count(*) filter(where kind='pending')::int pending,count(*) filter(where kind like 'case:%')::int cases from (${farewellPlan(tx, animal, day)}) plan`
    return counts
  },
)
export const relationshipTools = [getCat, sponsors, sponsorship, prepareInvite, farewell]

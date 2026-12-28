import type { Locale } from '../../i18n'
import type { Sql } from 'postgres'
export async function accountAnimals(sql: Sql, owner: string, locale: Locale = 'de') {
  const rows = await sql<
    {
      id: string
      name: string | null
      location: string
      startDay: string | null
      endDay: string | null
      months: number
      days: number
      active: boolean
      ask: boolean
      photo: string | null
      alt: string | null
      language: Locale
    }[]
  >`
 with periods as (
 select o.animal,(c.starts at time zone 'Europe/Zurich')::date first_day,(c.ends at time zone 'Europe/Zurich')::date last_day from coverage c join payment_orders o on o.id=c.contract where o.payer=${owner}
 union all select o.animal,g."startDay",g."endDay" from gifts g join payment_orders o on o.id=g.contract where g.beneficiary=${owner} and o.status='paid'
 union all select animal,starts,ends+1 from direct_terms where person=${owner}
 ), spans as (select animal,unnest(range_agg(daterange(first_day,last_day,'[)'))) span from periods where last_day is null or last_day>first_day group by animal)
 select "startDay","endDay",coalesce(extract(year from duration)*12+extract(month from duration),0)::int months,coalesce(extract(day from duration),0)::int days,a.id,a.name,l.name location,has_access(s.person,a.id,null,now()) active,not a.memorial and has_access(s.person,a.id,null,now()) ask,p.id photo,coalesce(copy.alt,p.alt) alt,case when copy.alt is null then 'de' else ${locale}::text end as language
 from account_animals s left join lateral(select to_char(lower(span),'DD.MM.YYYY') "startDay",to_char(upper(span)-1,'DD.MM.YYYY') "endDay",age((now() at time zone 'Europe/Zurich')::date,lower(span)) duration from spans where animal=s.animal and lower(span)<= (now() at time zone 'Europe/Zurich')::date order by lower(span) desc limit 1) elapsed on true join animals a on a.id=s.animal join locations l on l.id=a."locationId"
 left join profiles p on p."animalId"=a.id and p.current and p.rights and a.listed and not a.memorial and p."publishedAt" is not null
 and exists(select from profile_publications r where r.revision=p.id)
 left join lateral (
 select case when p.languages->>${locale}::text='approved' then r.content->'translations'->${locale}::text->>'alt'
 else t.translations->${locale}::text->>'alt' end alt
 from profile_publications r left join publication_translations t on t.kind='profile' and t.revision=r.revision where r.revision=p.id
 ) copy on true
 where s.person=${owner} order by active desc,a.name,l.name,a.id`
  return Array.from(rows)
}

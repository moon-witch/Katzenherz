import type { Sql } from 'postgres'
export async function receivedGifts(sql: Sql, person: string, instant?: string) {
  return sql<
    {
      animal: string
      name: string | null
      location: string
      start: string
      months: number
      expired: boolean
      started: boolean
      continuation: string | null
    }[]
  >`
 with clock as(select coalesce(${instant ?? null}::timestamptz,now()) at time zone 'Europe/Zurich' as zurich_time)
 select o.animal,a.name,l.name as location,g."startDay"::text as start,g.months,
 zurich_time::date>=g."endDay" as expired,zurich_time::date>=g."startDay" as started,
 case when zurich_time::date<g."endDay" or a.memorial or not a.listed or not a.available or
 not exists(select from profiles where "animalId"=a.id and current and "publishedAt" is not null) then null
 when ongoing.status in ('pending','review') then '/beitrag/'||ongoing.id
 when ongoing.id is not null then '/mein-bereich/patenschaften#plan-'||ongoing.id
 when direct_access(${person},a.id,null,coalesce(${instant ?? null}::timestamptz,now())) then '/mein-bereich/patenschaften#direct'
 else '/patenschaft/'||a.id end continuation
 from gifts g join payment_orders o on o.id=g.contract join animals a on o.animal=a.id join locations l on a."locationId"=l.id cross join clock
 left join lateral(select id,status from open_sponsorships where payer=${person} and animal=a.id order by id limit 1) ongoing on true
 where g.beneficiary=${person} and o.status='paid' order by g."startDay" desc`
}

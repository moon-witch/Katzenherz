import type { Sql } from 'postgres'

// Share the same ownership and correction checks between the list and the download.
// A matching guest email alone must never expose an unlinked donor's records.
export async function annualArchive(sql: Sql, owner: string, year?: number) {
  const rows = await sql<
    {
      upload: string | null
      year: number
      current: boolean
      id: string | null
      amount: string | null
      name: string | null
      corrected: boolean
      issued: string | null
    }[]
  >`
 with mine as (
  select id from users where id=${owner} and "emailVerified"
 ), years as (
  select distinct extract(year from paid)::int as year
  from annual_evidence where payer=${owner} and verified and amount>0
  union select year from certificate_uploads where member=${owner}
 )
 select u.id as upload,y.year, y.year=extract(year from now() at time zone 'Europe/Zurich') as current,
 s.id,s.amount::text,s.name,s.corrects is not null as corrected,
 to_char(s.created at time zone 'Europe/Zurich','DD.MM.YYYY') issued
 from years y cross join mine
 left join certificate_uploads u on u.member=mine.id and u.year=y.year
 left join lateral (
   select a.* from annual_statements a
   where a.year=y.year and a.state='accepted'
   and a.year<extract(year from now() at time zone 'Europe/Zurich')
   and not exists(select from annual_statements replacement where replacement.corrects=a.id)
   and (select count(*)=cardinality(a.items) and bool_or(e.payer=${owner})
       and bool_and(e.payer is null or e.payer=${owner})
       and sum(e.amount)=a.amount
       from annual_evidence e where e.id=any(a.items) and (e.payer=mine.id or (e.payer is null and e.email=a.recipient))
       and extract(year from e.paid)=a.year)
   order by a.created desc,a.id desc limit 1
 ) s on true
 ${year === undefined ? sql`` : sql`where y.year=${year}`}
 order by y.year desc`
  return Array.from(rows)
}

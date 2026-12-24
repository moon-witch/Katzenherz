import type { Sql } from 'postgres'
export async function accountAnimals(sql: Sql, owner: string) {
  const rows = await sql<
    {
      id: string
      name: string | null
      location: string
      active: boolean
      ask: boolean
      photo: string | null
      alt: string | null
    }[]
  >`
 select a.id,a.name,l.name location,has_access(s.person,a.id,null,now()) active,not a.memorial and has_access(s.person,a.id,null,now()) ask,p.id photo,p.alt
 from account_animals s join animals a on a.id=s.animal join locations l on l.id=a."locationId"
 left join profiles p on p."animalId"=a.id and p.current and p.rights and a.listed and not a.memorial and p."publishedAt" is not null
 and exists(select from profile_publications r where r.revision=p.id)
 where s.person=${owner} order by active desc,a.name,l.name,a.id`
  return Array.from(rows)
}

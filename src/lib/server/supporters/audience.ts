import type { TransactionSql } from 'postgres'
import { requireEditor } from '../auth/editor'
import { searchInput, searchResult } from '../../kai/operations'

// One row per member and animal, including claimed gifts and direct-to-online transitions.
// Unlinked invitations have a donor identity until acceptance links their account.
export function audience(tx: TransactionSql) {
  return tx`select animal,person,has_access(person,animal,null,now()) active from account_animals
 union all select s.animal,d.id,coalesce(s.ends>=(now() at time zone 'Europe/Zurich')::date,true)
 from direct_sponsorships s join direct_donors d on d.id=s.donor where d.member is null and d.delivery in ('sent','sending')
 and s.switched is null and s.starts<=(now() at time zone 'Europe/Zurich')::date`
}
export async function searchCats(locals: App.Locals, input: unknown) {
  const { region, below, offset } = searchInput.parse(input)
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    const rows = await tx`with people as (${audience(tx)})
 select a.id,coalesce(a.name,'Mitfutter-Katze') name,l.name location,count(distinct p.person)::int active
 from animals a join locations l on l.id=a."locationId"
 left join people p on p.animal=a.id and p.active
 where not a.memorial and a.listed and story_region(l.name)=${region}
 group by a.id,l.name having count(distinct p.person)<${below}
 order by active,name,l.name,a.id limit 26 offset ${offset}`
    await tx`insert into audit(actor,action,target,request)values(${actor},'search_cats',${region + ':' + below + ':' + offset},${locals.requestId})`
    return searchResult.parse({ cats: rows.slice(0, 25), more: rows.length > 25 })
  })
}

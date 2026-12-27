import type { TransactionSql } from 'postgres'

// A replacement editor may reuse reviewed photos in the current publication,
// never another editor's private uploads. Analysis and release use the same rule.
export function allowedPhotos(
  tx: TransactionSql,
  animal: string,
  base: string | null,
  actor: string,
  ids: string[],
) {
  return tx<{ id: string; checksum: string }[]>`select m.id,m.checksum from profile_assets m
 where m.id in ${tx(ids)} and m.animal=${animal}
 and (m.author=${actor} or exists(select from profiles p join profile_publications r on r.revision=p.id
 where p.id=${base} and p."animalId"=m.animal and p.current and p.rights and p."publishedAt" is not null
 and (r.asset=m.id or r.content->'gallery' @> jsonb_build_array(jsonb_build_object('asset',m.id)))))
 order by m.checksum,m.id`
}

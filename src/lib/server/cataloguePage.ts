import { browseIndex, catalogue } from '$lib/server/catalogue'
import { albumBatch, batchSize } from '$lib/server/album'
import { redirect, isRedirect } from '@sveltejs/kit'
import { searchSuffix, searchValues } from '$lib/navigation/browse'
import type { ServerLoadEvent } from '@sveltejs/kit'
export async function cataloguePage({
  locals,
  url,
  depends,
}: Pick<ServerLoadEvent, 'locals' | 'url' | 'depends'>) {
  depends('member:favourites')
  const filters = searchValues(url.searchParams)
  const size = batchSize
  const depth = Number(filters.page || 1)
  try {
    const [{ cats, total, continuation }, places, index, saved] = await Promise.all([
      albumBatch(locals, filters, 0, depth),
      locals.db.$client<
        { name: string }[]
      >`select distinct l.name from locations l join animals a on a."locationId"=l.id join profiles p on p."animalId"=a.id where a.listed and not a.memorial and p.current and p."publishedAt" is not null and public_animal('profile',a.id,p.id,${locals.fixtures}) order by l.name`,
      browseIndex(locals, filters),
      locals.member ? catalogue(locals, { savedOnly: true, limit: 1, filters: {} }) : [],
    ])
    if (filters.page && (depth - 1) * size >= total)
      redirect(307, url.pathname + searchSuffix({ ...filters, page: '' }))
    return {
      filters,
      cats,
      continuation,
      index,
      saved: saved[0]?.total ?? 0,
      total,
      size,
      locations: places.map((r) => r.name),
      failed: false,
    }
  } catch (e) {
    if (isRedirect(e)) throw e
    return {
      filters,
      cats: [],
      continuation: null,
      index: [],
      saved: 0,
      total: 0,
      size,
      locations: [],
      failed: true,
    }
  }
}

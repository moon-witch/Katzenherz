import { browseIndex, catalogue, toggle } from '$lib/server/catalogue'
import { introduction } from '$lib/server/introductions'
import { redirect, isRedirect } from '@sveltejs/kit'
import { searchSuffix, searchValues } from '$lib/navigation/browse'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const filters = searchValues(url.searchParams)
  const size = 24
  try {
    const [cats, places, index, saved] = await Promise.all([
      catalogue(locals, {
        filters,
        excerpts: true,
        limit: size,
        offset: (Number(filters.page || 1) - 1) * size,
      }),
      locals.db.$client<
        { name: string }[]
      >`select distinct l.name from locations l join animals a on a."locationId"=l.id join profiles p on p."animalId"=a.id where a.listed and not a.memorial and p.current and p."publishedAt" is not null and (${locals.fixtures} or p.id not between '00000000-0000-4000-8000-000000000020' and '00000000-0000-4000-8000-000000000025') order by l.name`,
      browseIndex(locals, filters),
      locals.member ? catalogue(locals, { savedOnly: true, limit: 1, filters: {} }) : [],
    ])
    if (filters.page && !cats.length)
      redirect(307, url.pathname + searchSuffix({ ...filters, page: '' }))
    const total = cats[0]?.total ?? 0
    return {
      filters,
      cats: cats.map((cat) => ({ ...cat, story: introduction(cat) })),
      index,
      saved: saved[0]?.total ?? 0,
      total,
      size,
      locations: places.map((r) => r.name),
      failed: false,
    }
  } catch (e) {
    if (isRedirect(e)) throw e
    return { filters, cats: [], index: [], saved: 0, total: 0, size, locations: [], failed: true }
  }
}
export const actions = { default: toggle }

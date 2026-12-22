import { catalogue, toggle } from '$lib/server/catalogue'
import { searchValues } from '$lib/browse'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const filters = searchValues(url.searchParams)
  const size = 24
  try {
    const [cats, places] = await Promise.all([
      catalogue(locals, { filters, limit: size, offset: (Number(filters.page || 1) - 1) * size }),
      locals.db.$client<
        { name: string }[]
      >`select distinct l.name from locations l join animals a on a."locationId"=l.id join profiles p on p."animalId"=a.id where a.listed and not a.memorial and p.current and p."publishedAt" is not null and (${locals.fixtures} or p.id not between '00000000-0000-4000-8000-000000000020' and '00000000-0000-4000-8000-000000000025') order by l.name`,
    ])
    const total =
      cats[0]?.total ??
      (filters.page ? (await catalogue(locals, { filters, limit: 1 }))[0]?.total : 0) ??
      0
    return { filters, cats, total, size, locations: places.map((r) => r.name), failed: false }
  } catch {
    return { filters, cats: [], total: 0, size, locations: [], failed: true }
  }
}
export const actions = { default: toggle }

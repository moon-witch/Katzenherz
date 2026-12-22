import { catalogue, toggle, featured } from '$lib/server/catalogue'
import { filterCats } from '$lib/server/filter'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const cats = await catalogue(locals)
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date())
  return {
    deck: featured(cats),
    cats: filterCats(cats, url.searchParams, locals.locale, today).map((cat) => ({
      ...cat,
      story: '',
      personality: null,
      caption: null,
    })),
    locations: [...new Set(cats.map((c) => c.location))],
    filters: Object.fromEntries(url.searchParams),
  }
}
export const actions = { default: toggle }

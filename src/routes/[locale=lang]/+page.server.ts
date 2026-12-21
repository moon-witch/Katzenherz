import { catalogue, featured } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  deck: featured(await catalogue(locals))
    .slice(0, 2)
    .map(({ id, name, photo, alt, language, location }) => ({
      id,
      name,
      photo,
      alt,
      language,
      location,
    })),
})

import { composition, preview } from '$lib/server/kai/routine'
import { catalogue, featured, toggle } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => ({
  home:
    locals.editor && /^[a-f0-9-]{36}$/.test(url.searchParams.get('homePreview') ?? '')
      ? await preview(locals.db.$client, locals.editor, url.searchParams.get('homePreview')!)
      : await composition(locals.db.$client).then(({ story, highlights, campaign }) => ({
          campaign,
          story,
          highlights,
        })),
  deck: featured(await catalogue(locals, { featured: true, limit: 3 })),
})
export const actions = { default: toggle }

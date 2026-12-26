import { composition, preview } from '$lib/server/kai/routine'
import { catalogue, featured, toggle } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const deck = featured(await catalogue(locals, { featured: true, limit: 3 }))
  for (const cat of deck)
    if (cat.lead)
      cat.personality = locals.locale === 'de' ? cat.lead.replace('hiess', 'hieß') : cat.lead
  return {
    canSponsor:
      deck.length > 0 || (await catalogue(locals, { availableOnly: true, limit: 1 })).length > 0,
    home:
      locals.editor && /^[a-f0-9-]{36}$/.test(url.searchParams.get('homePreview') ?? '')
        ? await preview(locals.db.$client, locals.editor, url.searchParams.get('homePreview')!)
        : await composition(locals.db.$client).then(({ story, highlights, campaign }) => ({
            campaign,
            story,
            highlights,
          })),
    deck,
  }
}
export const actions = { default: toggle }

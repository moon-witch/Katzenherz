import { selection } from '$lib/server/selection'
import { composition, preview } from '$lib/server/kai/routine'
import { catalogue, featured, toggle } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const deck = featured(await catalogue(locals, { featured: true, limit: 3 }))
  // The homepage can add context to the original archive text. Always prefer
  // a subsequently edited introduction or an approved translation.
  const leads: Record<string, string> = {
    Pirate:
      'Pirate schmiegt den Kopf in eine Hand und macht die Augen zu. Dora ist mit ihm von Klinik zu Klinik gefahren. Nach der zweiten Operation ging es ihm endlich besser.',
    Onkel:
      'Eigentlich hiess er Aljosha. Doch er kümmerte sich so liebevoll um die kleinen Katzen bei Piroska, dass aus Aljosha einfach Onkel wurde.',
    Azhar:
      'Als Azhar in der Kolonie auftauchte, war er noch sehr scheu. Mit jedem vollen Napf kam ein Stück Kraft zurück. Und mit der Zeit auch das Vertrauen zu Piroska.',
  }
  for (const cat of deck) {
    const original = selection.find((item) => item.id === cat.id)
    if (
      original &&
      cat.name === original.name &&
      cat.language === 'de' &&
      cat.personality === original.personality
    ) {
      const lead = leads[original.name]
      if (lead) cat.personality = locals.locale === 'de' ? lead.replace('hiess', 'hieß') : lead
    }
  }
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

import { composition, preview } from '$lib/server/kai/routine'
import { catalogue, toggle } from '$lib/server/catalogue'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ depends, locals, url }) => {
  depends('member:favourites')
  const id = url.searchParams.get('homePreview') ?? ''
  const { campaign, stories, highlights, gallery } =
    locals.editor && /^[a-f0-9-]{36}$/.test(id)
      ? await preview(locals.db.$client, locals.editor, id, locals.fixtures)
      : await composition(locals.db.$client, undefined, locals.fixtures)
  const cats = gallery.length
    ? await catalogue(locals, { ids: gallery.map((c) => c.id), availableOnly: true })
    : []
  const deck = gallery.flatMap((card) => cats.filter((cat) => cat.id === card.id && cat.photo))
  for (const cat of deck)
    if (cat.lead)
      cat.personality = locals.locale === 'de' ? cat.lead.replace('hiess', 'hieß') : cat.lead
  for (const key of ['chania', 'peristeri'] as const) {
    const pick = highlights[key]
    if (!pick) continue
    const [cat] = await catalogue(locals, { id: pick.id })
    if (cat?.photo === pick.version && cat.alt)
      highlights[key] = { ...pick, alt: cat.alt, language: cat.language }
  }
  return {
    showReview: Date.now() < Date.parse('2027-02-01T00:00:00+01:00'),
    canSponsor:
      deck.length > 0 || (await catalogue(locals, { availableOnly: true, limit: 1 })).length > 0,
    home: { campaign, stories, highlights },
    deck,
  }
}
export const actions = { default: toggle }

import { redirect } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
// Browsers retain an incoming fragment only when Location has no fragment.
// Let the destination map legacy archive anchors after hydration.
export const load: PageServerLoad = ({ locals, url }) => {
  const q = new URLSearchParams(url.search)
  if (q.has('archive') || q.has('archiv') || q.get('view') === 'results')
    redirect(307, '/' + locals.locale + '/helfen' + url.search + '#ergebnisse')
  q.set('legacyCampaigns', '1')
  redirect(307, '/' + locals.locale + '/helfen?' + q)
}

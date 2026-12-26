import { error } from '@sveltejs/kit'
import { animalId } from '$lib/server/animals/memorial'
import { copyFor, type Content } from '$lib/account/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const id = animalId(params.slug)
  const [row] = await locals.db.$client<
    { name: string | null; content: Content; image: boolean }[]
  >`select a.name,m.content,m.photo is not null as image from memorials m join animals a on a.id=m.animal where m.animal=${id} and m.published is not null and a.memorial and public_animal('memorial',a.id,m.version,${locals.fixtures})`
  if (!row) error(404)
  const { story, alt, language } = copyFor(row.content, locals.locale)
  return { id, name: row.name, image: row.image, copy: { story, alt, language } }
}

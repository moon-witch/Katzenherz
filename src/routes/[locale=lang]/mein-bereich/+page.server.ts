import { error } from '@sveltejs/kit'
import { account } from '$lib/server/giving'
import { visible } from '$lib/server/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const info = await account({ locals })
  const filters = url.searchParams.getAll('cat')
  if (filters.length > 1) error(400)
  const selected = filters.length
    ? (info.cats.find((c) => c.id === filters[0]) ?? error(404))
    : info.cats[0]
  return {
    ...info,
    displayName: (
      await locals.db.$client<{ name: string }[]>`select name from users where id=${locals.member}`
    )[0].name,
    selected,
    ...(await visible(locals, { animal: selected?.id, search: url.searchParams })),
  }
}

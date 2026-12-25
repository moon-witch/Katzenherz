import { redirect } from '@sveltejs/kit'
import { diary, query, size } from '$lib/server/diary'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  const params = query(url.searchParams)
  const result = await diary(locals, params)
  if (params.page > 1 && (params.page - 1) * size >= result.total) {
    const target = new URL(url)
    target.searchParams.delete('page')
    redirect(307, target.pathname + target.search)
  }
  return { ...result, ...params, size }
}

import { error } from '@sveltejs/kit'
import { uuid, visible } from '$lib/server/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const [post] = await visible(locals, null, uuid(params.attachmentId))
  if (!post.duration) error(404)
  return { post }
}

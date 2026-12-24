import { error } from '@sveltejs/kit'
import { uuid, visible } from '$lib/server/supporters/updates'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => {
  const {
    posts: [post],
  } = await visible(locals, { post: uuid(params.attachmentId) })
  if (!post.duration) error(404)
  return { post }
}

import { error } from '@sveltejs/kit'
import { published, storyId } from '$lib/server/content/stories'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, params }) => ({
  item: (await published(locals.db.$client, storyId(params.slug))) ?? error(404),
})

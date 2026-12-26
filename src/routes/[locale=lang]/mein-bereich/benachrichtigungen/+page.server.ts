import { member } from '$lib/server/auth/member'
import { preferences, readPreferences, savePreferences } from '$lib/server/supporters/preferences'
import { error, redirect, fail } from '@sveltejs/kit'
import type { PageServerLoad, Actions } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  preferences: await preferences(locals.db.$client, member(locals), locals.locale),
})
export const actions = {
  default: async ({ locals, request, url }) => {
    const owner = member(locals)
    const fields = await request.formData()
    const settings = readPreferences(fields, 'language')
    if (!settings) error(400)
    const saved = await locals.db.$client.begin((tx) =>
      savePreferences(tx, owner, settings, String(fields.get('version'))),
    )
    if (!saved) return fail(409, { conflict: true })
    redirect(303, url.pathname + '?saved=1')
  },
} satisfies Actions

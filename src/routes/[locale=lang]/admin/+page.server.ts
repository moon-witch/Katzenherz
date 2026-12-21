import { fail } from '@sveltejs/kit'
import { z } from 'zod'
import { permit, requireEditor, verified } from '$lib/server/editor'
import type { Actions } from './$types'
export const actions = {
  approve: async ({ locals, request }) => {
    const id = z.uuid().safeParse((await request.formData()).get('session'))
    if (!id.success) return fail(400, { approved: false })
    try {
      await locals.db.$client.begin(async (sql) => {
        const user = await requireEditor(sql, locals)
        const proof = await verified(sql, locals.sid, user)
        if (!proof?.fresh) throw Error()
        await permit(sql, id.data, user, proof.credential)
      })
      return { approved: true }
    } catch {
      return fail(403, { approved: false })
    }
  },
} satisfies Actions

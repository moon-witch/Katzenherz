import { onlineAgreements } from '$lib/server/supporters/direct'
import { error, json } from '@sveltejs/kit'
import { requireEditor } from '$lib/server/auth/editor'
import type { InvitationAccount } from '$lib/direct'
import type { RequestHandler } from './$types'

// Keep personal search terms out of URLs and the assistant transcript.
export const POST: RequestHandler = async ({ locals, request }) => {
  const fields = await request.formData()
  const query = fields.get('query')
  if (typeof query !== 'string' || query.trim().length < 2 || query.length > 254) error(400)
  const term = query.trim().toLowerCase()
  const accounts = await locals.db.$client.begin(async (tx) => {
    await requireEditor(tx, locals)
    return tx<InvitationAccount[]>`
      select u.id,u.name,lower(u.email) email,u."websiteLocale" language,
        (select d.id from direct_donors d where d.member=u.id or d.email=lower(u.email)
          order by (d.member=u.id) desc nulls last limit 1) donor, ${fields.get('assign') === 'yes' ? onlineAgreements(tx) : tx`'[]'::json`} as online
      from users u
      where u."emailVerified" and not exists(select from staff s where s."userId"=u.id)
        and (strpos(lower(u.email),${term})>0 or strpos(lower(u.name),${term})>0)
      order by lower(u.email)=${term} desc, lower(u.name)=${term} desc, u.email limit 10`
  })
  return json(accounts)
}

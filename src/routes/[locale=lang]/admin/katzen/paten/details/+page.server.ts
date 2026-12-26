import { error } from '@sveltejs/kit'
import { z } from 'zod'
import { withKai } from '$lib/server/kai/operations'
import { getCat, sponsors, sponsorship } from '$lib/server/kai/relationshipTools'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams
  const animal = z.uuid().safeParse(q.get('animal')).data ?? error(400)
  const offset =
    z
      .int()
      .min(0)
      .max(100000)
      .safeParse(Number(q.get('offset'))).data ?? error(400)
  const relationship = z.uuid().safeParse(q.get('relationship')).data
  return withKai(locals, async (client) => {
    const cat = await getCat.call(client, { animal })
    const list = await sponsors.call(client, { animal, offset })
    const detail =
      relationship && list.items.some((item) => item.relationship === relationship)
        ? await sponsorship.call(client, { animal, relationship })
        : null
    return { cat, list, offset, detail, relationship }
  })
}

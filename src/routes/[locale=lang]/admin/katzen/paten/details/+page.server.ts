import { error } from '@sveltejs/kit'
import { z } from 'zod'
import { withKai } from '$lib/server/kai/operations'
import { getCat, sponsors, sponsorship } from '$lib/server/kai/relationshipTools'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals, url, parent }) => {
  const q = url.searchParams
  if (q.has('name')) {
    const name = q.get('name')!.trim().toLowerCase()
    const choices = (await parent()).roster.filter((cat) => cat.name.toLowerCase() === name)
    return { choices, cat: null }
  }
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
    return { choices: [], cat, list, offset, detail, relationship }
  })
}

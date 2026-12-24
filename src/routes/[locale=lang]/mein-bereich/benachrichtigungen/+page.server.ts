import { member } from '$lib/server/payments/giving'
import { isLocale } from '$lib/i18n'
import { error, redirect } from '@sveltejs/kit'
import type { PageServerLoad, Actions } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const [preferences] = await locals.db.$client<
    { shared: boolean; personal: boolean; answers: boolean; locale: string }[]
  >`select shared,personal,answers,locale from preferences where member=${member(locals)}`
  return {
    preferences: preferences ?? {
      shared: true,
      personal: true,
      answers: true,
      locale: locals.locale,
    },
  }
}
export const actions = {
  default: async ({ locals, request, url }) => {
    const fields = await request.formData()
    const locale = String(fields.get('language'))
    if (!isLocale(locale)) error(400)
    const owner = member(locals)
    await locals.db.$client.begin(async (tx) => {
      await tx`insert into preferences(member,shared,personal,answers,locale) values(${owner},${fields.has('shared')},${fields.has('personal')},${fields.has('answers')},${locale})
 on conflict(member) do update set shared=excluded.shared,personal=excluded.personal,answers=excluded.answers,locale=excluded.locale,version=gen_random_uuid()`
      if (!fields.has('answers'))
        await tx`update notices set state='suppressed' where purpose='answer' and recipient=${owner} and state='queued'`
    })
    redirect(303, url.pathname + '?saved=1')
  },
} satisfies Actions

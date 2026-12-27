import { member } from '$lib/server/auth/member'
import { annualArchive } from '$lib/server/supporters/archive'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => ({
  years: (await annualArchive(locals.db.$client, member(locals))).map(
    ({ year, current, id, corrected, upload }) => ({
      year,
      current,
      upload,
      available: !!id,
      corrected,
    }),
  ),
})

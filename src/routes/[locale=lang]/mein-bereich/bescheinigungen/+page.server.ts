import { member } from '$lib/server/auth/member'
import { annualArchive } from '$lib/server/supporters/archive'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ locals }) => {
  const owner = member(locals),
    sql = locals.db.$client
  const years = await annualArchive(sql, owner)
  const open = await sql<
    { year: number; id: string }[]
  >`select distinct on ("certificateYear") "certificateYear" as year,id from questions where asker=${owner} and "certificateYear" is not null and closed is null order by "certificateYear" desc,updated desc`
  return {
    currentYear: Number(
      new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Europe/Zurich' }).format(
        new Date(),
      ),
    ),
    missing: open.filter((q) => !years.some((y) => y.year === q.year)),
    years: years.map(({ year, current, id, corrected, upload }) => ({
      year,
      current,
      available: !!id,
      corrected,
      upload,
      thread: open.find((q) => q.year === year)?.id,
    })),
  }
}

import { error, fail } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { z } from 'zod'
import { requireEditor } from '$lib/server/auth/editor'
import { certificatePdf } from '$lib/server/supporters/certificate'
import type { Actions, PageServerLoad, RequestEvent } from './$types'

const currentYear = () =>
  Number(
    new Intl.DateTimeFormat('de-CH', { year: 'numeric', timeZone: 'Europe/Zurich' }).format(
      new Date(),
    ),
  )
export const load: PageServerLoad = async ({ locals }) => ({
  current: currentYear(),
  allowed: await locals.db.$client.begin(
    async (tx) => (await requireEditor(tx, locals)) === env.KH_STATEMENT_APPROVER,
  ),
})

async function handle({ locals, request }: RequestEvent, mode: 'select' | 'upload' | 'remove') {
  if (!locals.editor || locals.editor !== env.KH_STATEMENT_APPROVER) error(403)
  const form = await request.formData()
  const member = form.get('member')
  if (typeof member !== 'string' || !z.uuid().safeParse(member).success) error(400)
  const year = Number(form.get('year'))
  if (
    mode !== 'select' &&
    (!Number.isInteger(year) ||
      year < 1900 ||
      year > currentYear() ||
      form.get('confirmed') !== 'yes')
  )
    return fail(400, { message: 'Bitte prüfe das Jahr und bestätige die Zuordnung.' })
  return locals.db.$client.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    const [account] = await tx<
      { id: string; email: string; name: string }[]
    >`select id,email,name from users where id=${member} and "emailVerified" and not exists(select from staff where "userId"=${member}) for share`
    if (!account || (mode !== 'select' && account.email !== form.get('email')))
      return fail(409, { message: 'Der Account hat sich geändert. Bitte suche ihn erneut.' })
    const list = async () =>
      Array.from(
        await tx<
          { id: string; year: number }[]
        >`select id,year from certificate_uploads where member=${member} order by year desc`,
      )
    let notice = ''
    if (mode !== 'select') {
      let saved
      if (mode === 'upload') {
        const pdf = await certificatePdf(form.get('pdf'))
        if (!pdf)
          return fail(400, {
            account,
            uploads: await list(),
            message:
              'Bitte wähle ein gültiges PDF ohne Passwort, Skripte oder Anhänge (max. 5 MB).',
          })
        ;[saved] =
          await tx`insert into certificate_uploads(member,year,pdf,actor) values(${member},${year},${pdf},${actor}) on conflict(member,year) do nothing returning id`
        notice = 'Die Bescheinigung für ' + year + ' ist im Mitgliederbereich verfügbar.'
      } else {
        const id = form.get('document')
        if (typeof id !== 'string' || !z.uuid().safeParse(id).success) error(400)
        ;[saved] =
          await tx`delete from certificate_uploads where id=${id} and member=${member} and year=${year} returning id`
        notice = 'Die hochgeladene Bescheinigung für ' + year + ' wurde entfernt.'
      }
      if (!saved)
        return fail(409, {
          message: 'Die Bescheinigungen haben sich geändert. Bitte wähle den Account erneut aus.',
        })
      await tx`insert into audit(actor,action,target,request)values(${actor},${'certificate-' + mode},${saved.id},${locals.requestId})`
    }
    return { account, uploads: await list(), notice }
  })
}
export const actions: Actions = {
  selectAccount: (e) => handle(e, 'select'),
  uploadCertificate: (e) => handle(e, 'upload'),
  removeCertificate: (e) => handle(e, 'remove'),
}

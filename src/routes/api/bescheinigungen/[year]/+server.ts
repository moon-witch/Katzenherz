import { error } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { annualArchive } from '$lib/server/supporters/archive'
import { statementPdf } from '$lib/server/supporters/statementPdf'

export const GET: RequestHandler = async ({ locals, params, url }) => {
  if (!locals.member || !/^\d{4}$/.test(params.year)) error(404)
  const upload = url.searchParams.get('upload')
  if (upload !== null) {
    if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(upload)) error(404)
    const [file] = await locals.db.$client<
      { pdf: Buffer }[]
    >`select c.pdf from certificate_uploads c join users u on u.id=c.member
      where c.id=${upload} and c.member=${locals.member} and c.year=${Number(params.year)} and u."emailVerified"`
    if (!file) error(404)
    return download(new Uint8Array(file.pdf), Number(params.year))
  }
  const [row] = await annualArchive(locals.db.$client, locals.member, Number(params.year))
  if (!row?.id || !row.name || !row.amount || !row.issued) error(404)
  const { id, name, amount, issued, year, corrected } = row
  return download(await statementPdf({ id, name, amount, issued, year, corrected }), year)
}
function download(pdf: BodyInit, year: number) {
  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition':
        'attachment; filename="KatzenHerz-Spendenbescheinigung-' + year + '.pdf"',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

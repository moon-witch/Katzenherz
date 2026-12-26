import { error } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { annualArchive } from '$lib/server/supporters/archive'
import { statementPdf } from '$lib/server/supporters/statementPdf'

export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.member || !/^\d{4}$/.test(params.year)) error(404)
  const [row] = await annualArchive(locals.db.$client, locals.member, Number(params.year))
  if (!row?.id || !row.name || !row.amount || !row.issued) error(404)
  const { id, name, amount, issued, year, corrected } = row
  return new Response(await statementPdf({ id, name, amount, issued, year, corrected }), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition':
        'attachment; filename="KatzenHerz-Spendenbescheinigung-' + year + '.pdf"',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

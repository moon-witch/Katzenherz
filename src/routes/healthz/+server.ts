import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals }) => {
  try {
    // Resolve dashboard columns with runtime permissions without reading any records.
    await locals.db.$client`select a.summary from audit a cross join editorial_suggestions limit 0`
    return new Response('ready')
  } catch {
    return new Response('unavailable', { status: 503 })
  }
}

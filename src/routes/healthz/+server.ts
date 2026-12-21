import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals }) => {
  try {
    await locals.db.$client`select 1 from editorial_suggestions limit 0`
    return new Response('ready')
  } catch {
    return new Response('unavailable', { status: 503 })
  }
}

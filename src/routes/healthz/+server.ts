import { assertRevision, assertSchema } from '$lib/server/release'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals }) => {
  try {
    // Resolve dashboard columns with runtime permissions without reading any records.
    assertRevision(process.env)
    await assertSchema(locals.db.$client)
    return new Response('ready')
  } catch {
    return new Response('unavailable', { status: 503 })
  }
}

import { chatTarget } from '$lib/server/launch'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = ({ locals, cookies }) => {
  return new Response(null, {
    status: 307,
    headers: { location: chatTarget(locals, cookies) ?? '/' + locals.locale },
  })
}

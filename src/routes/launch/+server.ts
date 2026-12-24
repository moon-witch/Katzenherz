import { chatTarget } from '$lib/server/auth/launch'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = ({ locals, cookies }) => {
  const target = chatTarget(locals, cookies)
  return new Response(null, {
    status: 307,
    headers: {
      location: target
        ? target + (target.includes('?') ? '&' : '?') + 'assistant=1'
        : locals.prefix || '/',
    },
  })
}

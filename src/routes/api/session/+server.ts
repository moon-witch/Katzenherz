import { json } from '@sveltejs/kit'
import { sessionStamp } from '$lib/server/auth/launch'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = ({ locals }) => json({ stamp: sessionStamp(locals) })

import { env } from '$env/dynamic/private'
import { text } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = ({ locals }) =>
  text(
    env.KH_STAGE === 'staging'
      ? 'User-agent: *\nDisallow: /\n'
      : 'User-agent: *\nAllow: /\nSitemap: ' + locals.origin + '/sitemap.xml\n',
  )

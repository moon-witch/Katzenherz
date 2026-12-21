import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = ({ locals, url }) => ({
  locale: locals.locale,
  path: url.pathname.slice(locals.locale.length + 1),
  origin: locals.origin,
  member: !!locals.member,
  pending: locals.editorPending,
})

import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = ({ locals, url }) => ({
  locale: locals.locale,
  path: url.pathname.slice(locals.locale.length + 1),
  search: url.search,
  origin: locals.origin,
  member: !!locals.member,
  editor: !!locals.editor,
  pending: locals.editorPending,
})

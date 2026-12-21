import { publishedPages } from '$lib/server/pages'
import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = async ({ locals, url }) => {
  const path = url.pathname.slice(locals.locale.length + 1)
  return {
    pages: await publishedPages(locals.db.$client, locals.locale, path),
    locale: locals.locale,
    path,
    search: url.search,
    origin: locals.origin,
    member: !!locals.member,
    editor: !!locals.editor,
    pending: locals.editorPending,
  }
}

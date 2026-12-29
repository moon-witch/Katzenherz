import { redirect } from '@sveltejs/kit'
import { z } from 'zod'
export function destination(value?: string | null) {
  if (!value) return ''
  if (
    ['konto', 'bescheinigungen', 'zahlungen', 'fragen', 'patenschaften', 'favoriten'].includes(
      value,
    )
  )
    return value
  const [section, id, extra] = value.split('/')
  return extra === undefined &&
    ['nachrichten', 'katzen'].includes(section) &&
    z.uuid().safeParse(id).success
    ? value
    : ''
}
export function member(locals: App.Locals) {
  if (!locals.member)
    redirect(
      303,
      locals.prefix +
        '/anmelden' +
        (destination(locals.destination)
          ? '?next=' + encodeURIComponent(destination(locals.destination))
          : ''),
    )
  return locals.member
}

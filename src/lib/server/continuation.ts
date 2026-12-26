import { error } from '@sveltejs/kit'
export function anchor(value: string | null) {
  const match =
    /^([a-f0-9]{32})\.([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})(?:\.(aktuelles|erinnerung))?$/.exec(
      value ?? '',
    )
  if (!match) error(400)
  return { revision: match[1], id: match[2], kind: match[3] }
}
export function checkRevision(previous: ReturnType<typeof anchor> | null, current?: string) {
  if (previous && previous.revision !== current) error(409, 'Results changed')
}

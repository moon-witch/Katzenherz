import { alternatives } from '../profile'

export const fields = {
  profile: [
    'headline',
    'description0',
    'description1',
    'description2',
    'description3',
    'story',
    'personality',
    'alt',
    'caption',
  ],
  story: ['title', 'story', 'alt', 'caption'],
  campaign: ['title', 'purpose', 'alt'],
  update: ['transcript', 'story', 'alt', 'caption', 'videoAlt'],
  memorial: ['story', 'alt'],
}
export type Scope = keyof typeof fields | 'page'
export type Texts = Record<string, string>
export type Copies = Record<(typeof alternatives)[number], Texts>
export function planTranslation(path: string, body: FormData, initial: FormData) {
  const area = path.split('/')[1]
  const scope: Scope | undefined = (
    {
      katzen: 'profile',
      inhalte: 'story',
      aktionen: 'campaign',
      entwuerfe: 'update',
      seiten: 'page',
      gedenken: 'memorial',
    } as Record<string, Scope>
  )[area]
  if (
    !scope ||
    (scope === 'page' && body.get('language') !== 'de') ||
    (scope === 'update' &&
      (body.get('recipient') !== 'shared' || initial.get('recipient') !== 'shared')) ||
    (scope === 'memorial' && !path.endsWith('/seite'))
  )
    return
  const page = scope === 'page'
  const names = page ? [...body.keys()].filter((k) => /^field\d+$/.test(k)) : fields[scope]
  const source: Texts = {}
  const changes = new Map<string, string[]>()
  for (const field of names) {
    const name = field === 'videoAlt' ? 'de-videoAlt' : field
    const value = String(body.get(name) ?? '').trim()
    const changed = value !== String(initial.get(name) ?? '').trim()
    const keys = alternatives
      .map((l) => l + '-' + field)
      .filter(
        (k) =>
          (page && !body.has(k)) ||
          (body.has(k) && body.get(k) === initial.get(k) && (changed || !body.get(k))),
      )
    if (!keys.length) continue
    if (value) {
      source[field] = value
      changes.set(field, keys)
    } else if (changed) for (const k of keys) body.set(k, '')
  }
  if (!changes.size) return
  return {
    input: {
      scope,
      source,
      version: body.get('version') || '',
      ...(scope === 'update' ? { task: body.get('id') } : {}),
    },
    apply(copies?: Copies) {
      for (const [field, keys] of changes)
        for (const l of alternatives) {
          const key = l + '-' + field
          if (!keys.includes(key)) continue
          if (copies) body.set(key, copies[l][field])
          else if (
            body.get(key) &&
            !names.some((name) => {
              const target = l + '-' + name
              return body.has(target) && body.get(target) !== initial.get(target)
            })
          ) {
            // A stale mandatory field would leave an invalid partial language.
            // Keep the original in the previous revision, pending fresh review.
            for (const name of names) body.set(l + '-' + name, '')
          }
        }
      if (page && copies) body.set('translated', 'yes')
    },
  }
}

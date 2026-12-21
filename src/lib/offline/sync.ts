import { checkpoint, type Scope, type LocalDraft } from './drafts'
import { partSize, type Reply, type Part } from './transfer'

export function progress(draft: LocalDraft, parts: Part[][]) {
  const bytes = draft.media.map((m) => m.file.size)
  const total = bytes.reduce((a, b) => a + b, 0)
  const done = parts.reduce(
    (sum, items, i) =>
      sum + items.reduce((n, p) => n + Math.min(partSize, bytes[i] - (p.number - 1) * partSize), 0),
    0,
  )
  return total ? Math.floor((100 * done) / total) : 0
}
export async function transfer(
  scope: Scope,
  draft: LocalDraft,
  animal: string,
  stamp: string,
  signal: AbortSignal,
  report: (parts: Part[][]) => void,
) {
  const files = await Promise.all(
    draft.media.map(async ({ file }) => {
      const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
      const checksum = Array.from(new Uint8Array(hash), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('')
      return { checksum, size: file.size, kind: file.type.startsWith('image/') ? 'photo' : 'video' }
    }),
  )
  async function request(step: 'resume' | 'finish'): Promise<Reply> {
    const res = await fetch('/api/admin/transfers', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal,
      body: JSON.stringify({
        step,
        animal,
        files,
        client: draft.id,
        device: scope.device,
        stamp,
        baseRevision: draft.baseRevision,
        story: draft.text,
      }),
    })
    if (!res.ok) {
      if (res.status === 403) throw Error('Zugang erneut prüfen.')
      if (res.status === 409) throw Error('Entwurf oder Ziel geändert. Bitte manuell prüfen.')
      if (res.status === 422) throw Error('Datei abgelehnt. Bitte ersetzen.')
      throw Error('Übertragung unterbrochen.')
    }
    return res.json()
  }
  async function save(parts: Part[][]) {
    await checkpoint(scope, draft.id, { animal, parts })
    report(parts.map((group) => [...group]))
  }
  await save(draft.transfer?.parts ?? files.map(() => []))
  const plan = await request('resume')
  if ('draft' in plan) return plan
  const parts = plan.tickets.map((t) => t.done)
  await save(parts)
  for (const [index, ticket] of plan.tickets.entries()) {
    const file = draft.media[index].file
    for (const { number, url } of ticket.urls) {
      signal.throwIfAborted()
      // Revalidate the session before each direct part, including after a long pause.
      const check = await fetch('/api/session', { signal, cache: 'no-store', redirect: 'error' })
      if (!check.ok || (await check.json()).stamp !== stamp) throw Error('Zugang erneut prüfen.')
      const start = (number - 1) * partSize
      const response = await fetch(url, {
        method: 'PUT',
        body: file.slice(start, start + partSize),
        redirect: 'error',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal,
      })
      const etag = response.headers.get('etag')
      if (!response.ok || !etag) throw Error('Übertragung unterbrochen.')
      parts[index].push({ number, etag })
      await save(parts)
    }
  }
  await save(parts)
  const result = await request('finish')
  if (!('draft' in result)) throw Error('Bestätigung fehlt.')
  return result
}

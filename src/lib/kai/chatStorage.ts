import type { ChatRecord, Saved, Summary } from './chatRecord'
export type Ticket = { id: string; revision: number }
export function ticket(): Ticket {
  return { id: crypto.randomUUID(), revision: 0 }
}
export class ChatStorage {
  constructor(private stamp: string) {}
  private async call(query: string, body?: string) {
    const res = await fetch('/api/admin/chats' + query, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-session': this.stamp, 'content-type': 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      keepalive: !!body && new Blob([body]).size < 58000,
      body,
    })
    if (!res.ok)
      throw Error(
        res.status === 409
          ? 'Dieses Gespräch wurde anderswo geändert. Öffne den aktuellen Stand im Verlauf.'
          : 'Chat konnte nicht synchronisiert werden. Bitte Verbindung und Anmeldung prüfen.',
      )
    return res.json()
  }
  list(): Promise<Summary[]> {
    return this.call('')
  }
  read(id: string): Promise<Saved> {
    return this.call('?id=' + encodeURIComponent(id))
  }
  async remove(t: Ticket) {
    await this.call('', JSON.stringify({ id: t.id, revision: t.revision }))
  }
  async save(t: Ticket, state: ChatRecord) {
    const result = await this.call('', JSON.stringify({ id: t.id, revision: t.revision, state }))
    t.revision = result.revision
  }
}

// Only ciphertext is stored on the device. The per-file key travels with
// the authenticated editor's record, never in the offline shell.
type Ref = ChatRecord['files'][string]
function blobStore(id: string, write?: ArrayBuffer | null): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const db = indexedDB.open('kh-editor-attachments', 1)
    db.onupgradeneeded = () => db.result.createObjectStore('files')
    db.onerror = () => reject(db.error)
    db.onsuccess = () => {
      const tx = db.result.transaction('files', write === undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore('files')
      const req =
        write === undefined
          ? store.get(id)
          : write === null
            ? store.delete(id)
            : store.put(write, id)
      tx.onabort = () => reject(tx.error)
      tx.oncomplete = () => resolve(req.result as ArrayBuffer)
      db.result.close()
    }
  })
}
const cached = new WeakMap<File, Promise<Ref>>()
export function keep(file: File) {
  const existing = cached.get(file)
  if (existing) return existing
  const work = (async () => {
    const raw = crypto.getRandomValues(new Uint8Array(32))
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const meta = JSON.stringify([file.name, file.type, file.lastModified])
    const data = await new Blob([meta, '\n', file]).arrayBuffer()
    const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
    const id = crypto.randomUUID()
    await blobStore(id, await new Blob([iv, bytes]).arrayBuffer())
    return { id, key: btoa(String.fromCharCode(...raw)) }
  })()
  cached.set(file, work)
  work.catch(() => cached.delete(file))
  return work
}
export async function recover(ref: Ref) {
  const bytes = await blobStore(ref.id)
  const key = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(atob(ref.key), (s) => s.charCodeAt(0)),
    'AES-GCM',
    false,
    ['decrypt'],
  )
  const data = new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12)),
  )
  const end = data.indexOf(10)
  const [name, type, lastModified] = JSON.parse(new TextDecoder().decode(data.subarray(0, end)))
  const file = new File([data.slice(end + 1)], name, { type, lastModified })
  cached.set(file, Promise.resolve(ref))
  return file
}
export async function forget(ref: Ref) {
  await blobStore(ref.id, null)
}

// Serialise writes for one conversation. Coalesce keystrokes while a save is in flight.
export class Recorder {
  latest?: ChatRecord
  private pending?: { state: ChatRecord; files: Record<string, File> }
  private active?: Promise<void>
  private stopped = false
  private abandoning = false
  private last = ''
  private timer?: ReturnType<typeof setTimeout>
  constructor(
    readonly storage: ChatStorage,
    readonly ref: Ticket,
    private notify: (status: string) => void,
  ) {}
  put(state: ChatRecord, files: Record<string, File> = {}) {
    if (this.stopped) return
    const key = JSON.stringify([
      state,
      Object.values(files).map((f) => [f.name, f.lastModified, f.size]),
    ])
    if (key === this.last) return
    this.last = key
    this.pending = { state, files }
    this.notify('Speichert …')
    clearTimeout(this.timer)
    this.timer = setTimeout(
      () => void this.flush(),
      state.guide?.answer || state.start?.text ? 260 : 0,
    )
  }
  async flush(): Promise<boolean> {
    clearTimeout(this.timer)
    if (this.active) await this.active
    if (this.abandoning) return false
    if (!this.pending) return !this.active
    const batch = this.pending
    this.pending = undefined
    const write = async () => {
      try {
        const { state, files } = batch
        for (const [name, file] of Object.entries(files)) state.files[name] = await keep(file)
        await this.storage.save(this.ref, state)
        const old = this.latest
        this.latest = state
        if (old)
          for (const [name, ref] of Object.entries(old.files)) {
            if (state.files[name]?.id !== ref.id) void forget(ref).catch(() => {})
          }
        if (!this.pending) this.notify('Gespeichert')
      } catch (e) {
        this.pending ??= batch
        this.notify(
          e instanceof Error && e.message.startsWith('Dieses Gespräch')
            ? e.message
            : 'Nicht gespeichert · erneut versuchen',
        )
      }
    }
    const task = (this.active = write())
    await task
    if (this.active === task) this.active = undefined
    return !this.pending
  }
  // Wait for any in-flight autosave so removal uses its new revision. Never
  // persist a pending edit just to cancel it, or remove another tab's changes.
  async abandon() {
    if (this.stopped) return
    this.abandoning = this.stopped = true
    clearTimeout(this.timer)
    await this.active
    try {
      if (this.ref.revision) await this.storage.remove(this.ref)
    } catch (error) {
      this.abandoning = this.stopped = false
      if (this.pending) this.notify('Nicht gespeichert · erneut versuchen')
      throw error
    }
    const files = [
      ...Object.values(this.latest?.files ?? {}),
      ...Object.values(this.pending?.state.files ?? {}),
    ]
    this.pending = undefined
    for (const file of new Map(files.map((file) => [file.id, file])).values())
      void forget(file).catch(() => {})
  }
  async finish(discard: boolean, lines?: ChatRecord['lines']) {
    this.stopped = true
    if (!(await this.flush()) || !this.latest) return
    try {
      if (discard) await this.storage.remove(this.ref)
      else
        await this.storage.save(this.ref, {
          ...this.latest,
          lines: lines ?? this.latest.lines,
          done: true,
          guide: undefined,
          files: {},
          values: {},
        })
      for (const file of Object.values(this.latest.files)) void forget(file).catch(() => {})
      this.notify('')
    } catch {
      this.notify('Verlauf nicht aktualisiert')
    }
  }
}

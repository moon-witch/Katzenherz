export interface LocalDraft {
  editor: string
  device: string
  id: string
  baseRevision: string | null
  text: string
  transfer?: { animal: string; parts: import('./transfer').Part[][] }
  media: { file: Blob; uploadedParts: number[] }[]
}
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('kh-drafts', 2)
    request.onupgradeneeded = (event) => {
      if (event.oldVersion < 1)
        request.result.createObjectStore('drafts', { keyPath: ['editor', 'device', 'id'] })
      request.result.createObjectStore('devices')
    }
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  })
}
async function transaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
  table = 'drafts',
): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(table, mode)
      tx.onabort = () => reject(tx.error ?? new Error('Draft transaction aborted'))
      const request = operation(tx.objectStore(table))
      tx.oncomplete = () => resolve(request.result)
    })
  } finally {
    db.close()
  }
}
export async function persist(draft: LocalDraft, scope?: Scope, previous?: string) {
  async function write(record: unknown) {
    if (!scope) return transaction('readwrite', (store) => store.add(record))
    // Check ownership and replace the old key atomically. A quota failure or
    // concurrent save keeps the winning copy and never revives a deleted note.
    const db = await open()
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(['devices', 'drafts'], 'readwrite')
        const store = tx.objectStore('drafts')
        const key = previous && [scope.editor, scope.device, previous]
        const existing = key ? store.getKey(key) : undefined
        const active = tx.objectStore('devices').get('active')
        tx.onabort = () => reject(tx.error ?? Error('Zugang oder Entwurf geändert.'))
        tx.oncomplete = () => resolve()
        active.onsuccess = () => {
          if (active.result?.token !== scope.token || (existing && !existing.result)) {
            tx.abort()
            return
          }
          try {
            store.add(record)
            if (key) store.delete(key)
          } catch (error) {
            reject(error)
            tx.abort()
          }
        }
      })
    } finally {
      db.close()
    }
  }
  try {
    await write(draft)
  } catch (error) {
    // Private WebKit contexts may reject IndexedDB Blobs. Bound the fallback copy.
    if (
      !(error instanceof DOMException) ||
      error.name !== 'UnknownError' ||
      draft.media.reduce((total, m) => total + m.file.size, 0) > 16 * 1024 * 1024
    )
      throw error
    const media = await Promise.all(
      draft.media.map(async ({ file, uploadedParts }) => ({
        bytes: await file.arrayBuffer(),
        type: file.type,
        uploadedParts,
      })),
    )
    await write({ ...draft, media })
  }
}
export async function recover(
  editor: string,
  device: string,
  id: string,
): Promise<LocalDraft | undefined> {
  type Stored = Omit<LocalDraft, 'media'> & {
    media: Array<
      LocalDraft['media'][number] | { bytes: ArrayBuffer; type: string; uploadedParts: number[] }
    >
  }
  const draft = await transaction<Stored | undefined>('readonly', (store) =>
    store.get([editor, device, id]),
  )
  if (!draft) return
  return {
    ...draft,
    media: draft.media.map((m) =>
      'file' in m
        ? m
        : { file: new Blob([m.bytes], { type: m.type }), uploadedParts: m.uploadedParts },
    ),
  }
}
export function discard(editor: string, device: string, id: string) {
  return transaction('readwrite', (store) => store.delete([editor, device, id]))
}

// The compound key starts with editor, then device and draft IDs (both strings).
function owned(editor: string) {
  return IDBKeyRange.bound([editor], [editor, []], false, true)
}
export function pendingDrafts(editor: string) {
  return transaction('readonly', (store) => store.count(owned(editor)))
}
export function discardDrafts(editor: string) {
  return transaction('readwrite', (store) => store.delete(owned(editor)))
}

export type Scope = { editor: string; device: string; token: string }
export async function enrol(editor: string) {
  const key = 'device:' + editor
  const db = await open()
  try {
    return await new Promise<Scope>((resolve, reject) => {
      const tx = db.transaction('devices', 'readwrite')
      const store = tx.objectStore('devices')
      const device = store.get(key)
      const active = store.get('active')
      let scope: Scope
      active.onsuccess = () => {
        scope =
          active.result?.editor === editor
            ? active.result
            : { editor, device: device.result ?? crypto.randomUUID(), token: crypto.randomUUID() }
        store.put(scope.device, key)
        store.put(scope, 'active')
      }
      tx.oncomplete = () => resolve(scope)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
export function activeScope() {
  return transaction<Scope | undefined>('readonly', (s) => s.get('active'), 'devices')
}
export async function lockCapture() {
  await transaction('readwrite', (s) => s.delete('active'), 'devices')
}
export function localIds({ editor, device }: Scope) {
  return transaction('readonly', (s) =>
    s.getAllKeys(IDBKeyRange.bound([editor, device], [editor, device, []], false, true)),
  ).then((keys) => keys.map((key) => String((key as string[])[2])))
}
export async function capture(
  scope: Scope,
  text: string,
  files: File[],
  id = crypto.randomUUID(),
  previous?: string,
) {
  const kinds = files.map((f) => f.type.split('/')[0])
  if (
    !text.trim() ||
    text.length > 8000 ||
    files.length > 2 ||
    new Set(kinds).size !== files.length ||
    files.some(
      (f) =>
        !f.size ||
        f.size > 8 * 1024 * 1024 ||
        ![
          'image/jpeg',
          'image/webp',
          'image/png',
          'video/mp4',
          'video/quicktime',
          'video/webm',
        ].includes(f.type),
    )
  )
    throw Error('Eingaben prüfen. Je ein Foto und Video bis 8 MiB.')
  try {
    const space = await navigator.storage?.estimate?.()
    if (
      space?.quota &&
      space.quota - (space.usage ?? 0) < files.reduce((sum, f) => sum + f.size, 65536)
    )
      throw Error('Zu wenig Speicher. Originale behalten.')
    const draft: LocalDraft = {
      editor: scope.editor,
      device: scope.device,
      id,
      text: text.trim(),
      baseRevision: null,
      media: files.map((file) => ({ file, uploadedParts: [] })),
    }
    await persist(draft, scope, previous)
  } catch (error) {
    // A reply may be lost after IndexedDB commits. Only acknowledge the exact scoped payload.
    if (previous) throw error
    const saved = await recover(scope.editor, scope.device, id)
    if (!saved || saved.text !== text.trim() || saved.media.length !== files.length) throw error
    for (const [index, file] of files.entries()) {
      const old = saved.media[index].file
      if (file.type !== old.type || file.size !== old.size) throw error
      const bytes = new Uint8Array(await file.arrayBuffer())
      const prior = new Uint8Array(await old.arrayBuffer())
      if (!bytes.every((value, i) => value === prior[i])) throw error
    }
    const active = await activeScope()
    if (
      active?.token !== scope.token ||
      active.editor !== scope.editor ||
      active.device !== scope.device ||
      !(await transaction('readonly', (store) => store.getKey([scope.editor, scope.device, id])))
    )
      throw error
  }
}

// Never recreate a discarded record when an in-flight part finishes.
export async function checkpoint(
  scope: Scope,
  id: string,
  transfer: NonNullable<LocalDraft['transfer']>,
) {
  const db = await open()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['devices', 'drafts'], 'readwrite')
      tx.onabort = () => reject(new Error('Zugang oder Entwurf geändert.'))
      tx.oncomplete = () => resolve()
      const active = tx.objectStore('devices').get('active')
      const store = tx.objectStore('drafts')
      const get = store.get([scope.editor, scope.device, id])
      get.onsuccess = () => {
        const entry = get.result
        if (
          !entry ||
          active.result?.token !== scope.token ||
          (entry.transfer && entry.transfer.animal !== transfer.animal)
        ) {
          tx.abort()
          return
        }
        store.put({ ...entry, transfer })
      }
    })
  } finally {
    db.close()
  }
}

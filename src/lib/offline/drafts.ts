export interface LocalDraft {
  editor: string
  device: string
  id: string
  baseRevision: string | null
  text: string
  media: { file: Blob; uploadedParts: number[] }[]
}
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('kh-drafts', 1)
    request.onupgradeneeded = () =>
      request.result.createObjectStore('drafts', { keyPath: ['editor', 'device', 'id'] })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function transaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('drafts', mode)
      tx.onabort = () => reject(tx.error ?? new Error('Draft transaction aborted'))
      const request = operation(tx.objectStore('drafts'))
      tx.oncomplete = () => resolve(request.result)
    })
  } finally {
    db.close()
  }
}
export async function persist(draft: LocalDraft) {
  try {
    await transaction('readwrite', (store) => store.put(draft))
  } catch (error) {
    // Private WebKit contexts may reject IndexedDB Blobs. Bound the fallback copy.
    if (
      !(error instanceof DOMException) ||
      error.name !== 'UnknownError' ||
      draft.media.reduce((total, m) => total + m.file.size, 0) > 8 * 1024 * 1024
    )
      throw error
    const media = await Promise.all(
      draft.media.map(async ({ file, uploadedParts }) => ({
        bytes: await file.arrayBuffer(),
        type: file.type,
        uploadedParts,
      })),
    )
    await transaction('readwrite', (store) => store.put({ ...draft, media }))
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

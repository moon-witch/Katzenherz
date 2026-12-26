import { ConversationJournal, ConversationJobs } from '../../src/lib/kai/lifecycle'
import { expect, test, vi } from 'vitest'
import { ChatStorage, Recorder, ticket } from '../../src/lib/kai/chatStorage'

const state = {
  path: '/katzen/neu',
  title: 'Test',
  version: '',
  values: {},
  files: {},
  lines: [],
  detail: false,
  done: false,
}

test('cancellation waits for the current write and drops the queued edit', async () => {
  const storage = new ChatStorage('fixture')
  const ref = ticket()
  const chat = new Recorder(storage, ref, vi.fn())
  let release!: () => void
  const save = vi.spyOn(storage, 'save').mockImplementation(async () => {
    await new Promise<void>((resolve) => {
      release = resolve
    })
    ref.revision = 1
  })
  const remove = vi.spyOn(storage, 'remove').mockResolvedValue()
  chat.put(state)
  const write = chat.flush()
  chat.put({ ...state, title: 'Pending' })
  const stop = chat.abandon()
  expect(remove).not.toHaveBeenCalled()
  release()
  await Promise.all([stop, write])
  chat.put(state)
  await chat.flush()
  expect(save).toHaveBeenCalledTimes(1)
  expect(remove).toHaveBeenCalledWith({ id: ref.id, revision: 1 })
})

test('failed cancellation leaves the editor able to retry', async () => {
  const storage = new ChatStorage('fixture')
  const chat = new Recorder(storage, { ...ticket(), revision: 2 }, vi.fn())
  const remove = vi
    .spyOn(storage, 'remove')
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValue()
  const save = vi.spyOn(storage, 'save').mockResolvedValue()
  chat.put(state)
  await expect(chat.abandon()).rejects.toThrow('offline')
  expect(await chat.flush()).toBe(true)
  expect(save).toHaveBeenCalledOnce()
  await chat.abandon()
  expect(remove).toHaveBeenCalledTimes(2)
})

test('switching, browser back and restoration invalidate delayed results even without transport cancellation', async () => {
  const jobs = new ConversationJobs()
  const original = jobs.begin()
  let draft = 'original'
  const delayed = Promise.resolve().then(() => {
    if (jobs.current(original)) draft = 'stale'
  })
  const newer = jobs.begin()
  expect(original.aborted).toBe(true)
  jobs.cancel()
  draft = 'restored'
  await delayed
  expect(draft).toBe('restored')
  expect(jobs.current(newer)).toBe(false)
})
test('restoration requires successful writes and deletion checks the reviewed revision', async () => {
  const storage = new ChatStorage('fixture')
  const ref = { ...ticket(), revision: 2 }
  const read = vi.spyOn(storage, 'read').mockResolvedValue({ ...ref, state })
  const remove = vi.spyOn(storage, 'remove').mockResolvedValue()
  const journal = new ConversationJournal(storage, vi.fn())
  const chat = journal.begin(ref)
  vi.spyOn(chat, 'flush').mockResolvedValueOnce(false)
  journal.writer = chat
  await expect(journal.restore(ref.id)).resolves.toBeUndefined()
  expect(read).not.toHaveBeenCalled()
  expect((await journal.restore(ref.id))?.revision).toBe(2)
  await expect(journal.remove({ ...ref, revision: 1 })).rejects.toThrow()
  expect(remove).not.toHaveBeenCalled()
  await journal.remove(ref)
  expect(remove).toHaveBeenCalledWith(ref)
})

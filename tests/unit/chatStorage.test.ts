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

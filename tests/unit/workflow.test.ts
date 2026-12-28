import { expect, test } from 'vitest'
import { contextOf } from '../../src/lib/kai/chat'
import { confirmed, selection } from '../../src/lib/kai/workflow'
import { tasks } from '../../src/lib/kai/workspace'

test('each registered server action has a receipt or a dedicated widget', () => {
  const body = new FormData()
  body.set('session', 'private value')
  body.set('message', 'private value')
  for (const task of Object.values(tasks)) {
    for (const command of task.commands) {
      // These callbacks build their own receipts with changed fields or on-device status.
      if (['note', 'revise', 'save', 'propose', 'transfer'].includes(command)) continue
      const area = task === tasks.memorial ? 'gedenken' : task.path.split('?')[0].split('/')[1]
      const message = confirmed(area, command, body)
      expect(message, task.label + ' ' + command).toMatchObject({
        role: 'assistant',
        local: true,
        step: expect.any(String),
      })
      expect(JSON.stringify(message)).not.toContain('private value')
      expect(contextOf([message!])).toEqual([])
    }
  }
})
test('completed steps distinguish protected actions, review and publication', () => {
  const body = new FormData()
  expect(confirmed('posteingang', 'review', body)?.step).toBe('Antwort entworfen')
  expect(confirmed('posteingang', 'send', body)?.step).toBe('Antwort gesendet')
  expect(confirmed('gedenken', 'record', body)?.text).toContain('privat')
  expect(confirmed('gedenken', 'publish', body)?.step).toBe('Gedenkseite veröffentlicht')
  expect(confirmed('instagram', 'review', body)?.step).toBe('Zuordnung bestätigt')
  body.set('ignore', '')
  expect(confirmed('instagram', 'review', body)?.step).toBe('Beitrag übersprungen')
  body.set('retry', 'stop')
  expect(confirmed('beitraege', 'default', body)?.step).toContain('angefordert')
  expect(confirmed('katzen', 'unknown', body)).toBeUndefined()
})
test('selection confirmations omit identifiers and query values', () => {
  for (const path of [
    '/verlauf?revision=secret',
    '/posteingang/secret',
    '/beitraege/secret',
    '?task=secret',
    '/instagram?post=secret',
  ]) {
    const line = selection(path)
    expect(line?.step).toBeTruthy()
    expect(JSON.stringify(line)).not.toContain('secret')
  }
  expect(selection('/katzen/paten?region=crete&below=1')).toBeUndefined()
  expect(selection('/katzen/paten/details?name=Luna')).toBeUndefined()
  expect(selection('/inhalte/neu')).toBeUndefined()
})

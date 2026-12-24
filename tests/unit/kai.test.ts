import { test, expect } from 'vitest'
import { pending } from '../../src/lib/kai/kaiWork'
import {
  profileRemoval,
  unsupportedRequest,
  removalTarget,
  lookupTitle,
  classify,
  taskTopics,
  intents,
} from '../../src/lib/kai/workspace'
test('unsupported requests and hiding profiles stay distinct from field edits', () => {
  expect(unsupportedRequest('Versende einen Newsletter zur Startseite')).toBe(true)
  expect(unsupportedRequest('Aktion auf der Startseite ändern')).toBe(false)
  const request = 'ich möchte das profil von miau löschen'
  expect(profileRemoval(request)).toBe('delete')
  expect(profileRemoval('komplett löschen', request)).toBe('delete')
  expect(profileRemoval('das gesamte profil löschen')).toBe('delete')
  expect(profileRemoval('Profil von Miau ausblenden')).toBe('hide')
  expect(profileRemoval('Foto aus dem Profil entfernen')).toBeUndefined()
  expect(profileRemoval('Profil nicht löschen')).toBeUndefined()
})
test('campaign follow-ups never default to donations', () => {
  expect(classify('Spendenaktion auf der Startseite ändern')).toBe('homepage')
  expect(classify('Hauptaktion wechseln')).toBe('homepage')
  expect(classify('Bitte lösche die Aktion Winter')).toBe('campaigns')
  expect(classify('Kampagne abschliessen')).toBe('campaigns')
  expect(removalTarget('den ganzen beitrag', 'Kannst du die Aktion Winter löschen?')).toBe(
    'campaigns',
  )
  expect(removalTarget('den ganzen Beitrag', 'Bitte lösche den Artikel')).toBe('withdrawal')
  expect(removalTarget('den ganzen Beitrag')).toBe('clarify')
  expect(classify('den ganzen Beitrag')).toBeNull()
  expect(classify('Beiträge')).toBe('payment')
  expect(classify('Bitte prüfe die TWINT-Zahlung')).toBe('payment')
})
test('Kai groups every registered task exactly once', () => {
  expect(taskTopics.flatMap((topic) => [...topic.items]).sort()).toEqual([...intents].sort())
})
test('route editorial commands locally and disambiguate by human choice', () => {
  for (const [request, id] of [
    ['Bitte bearbeite den Artikel „Zwei Katzen“', 'lookup'],
    ['Ändere die Spendenaktion Sommer', 'lookup'],
    ['Geschichte schreiben', 'story'],
    ['Update zurückziehen', 'withdrawal'],
    ['Übersetzungen prüfen', 'translationQueue'],
    ['Wochenplan für Paten', 'planner'],
    ['Seitenversion wiederherstellen', 'recover'],
    ['Alle Entwürfe', 'backlog'],
    ['Zahlungsfälle klären', 'exceptions'],
  ])
    expect(classify(request)).toBe(id)
  expect(lookupTitle('Ändere die Spendenaktion Sommer')).toBe('Sommer')
  expect(lookupTitle('Bitte bearbeite den Artikel „Zwei Katzen“')).toBe('Zwei Katzen')
  expect(lookupTitle('Artikel test@example.test')).toBe('')
})
test('flag only missing and unchanged translations affected by German edits', () => {
  expect(
    pending(
      'page',
      {
        de: ['Titel', 'Neu'],
        pending: { en: { original: ['Titel', 'Alt'], values: ['Title', 'Old'] } },
      },
      null,
      'en',
    ),
  ).toEqual([{ name: 'field1', reason: 'Original geändert' }])
  const old = {
    story: 'Alt',
    title: 'Titel',
    translations: { en: { story: 'Old', title: 'Title' } },
  }
  expect(pending('story', { ...old, story: 'Neu', caption: 'Bild' }, old, 'en')).toEqual([
    { name: 'story', reason: 'Original geändert' },
    { name: 'caption', reason: 'Fehlt' },
  ])
  expect(
    pending(
      'story',
      { ...old, story: 'Neu', translations: { en: { story: 'New', title: 'Title' } } },
      old,
      'en',
    ),
  ).toEqual([])
  expect(pending('page', { de: ['Neu'], en: ['Old'] }, { de: ['Alt'], en: ['Old'] }, 'en')).toEqual(
    [{ name: 'field0', reason: 'Original geändert' }],
  )
})

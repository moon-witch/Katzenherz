import { test, expect } from 'vitest'
import { taskCount } from '../../src/lib/kai/chat'
import {
  asksForHelp,
  examples,
  findCapabilities,
  matchesWords,
} from '../../src/lib/kai/capabilities'
import { operationPath } from '../../src/lib/kai/operations'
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
test('Kai describes the open task count in one sentence', () => {
  expect(taskCount(0)).toBe('Aktuell sind keine Aufgaben offen.')
  expect(taskCount(1)).toBe('Aktuell ist eine Aufgabe offen.')
  expect(taskCount(5)).toBe('Aktuell sind 5 Aufgaben offen.')
})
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
  expect(classify('Galerie der Startseite bearbeiten')).toBe('homepage')
  expect(classify('Geschichte von der Startseite entfernen')).toBe('homepage')
  expect(removalTarget('Beitrag von der Startseite entfernen')).toBeUndefined()
  expect(classify('Neue Fotos für die Homepage Galerie')).toBe('homepage')
  expect(classify('Neue Spendenaktion mit Geschichte anlegen')).toBe('campaign')
  expect(classify('Geschichte der Spendenaktion bearbeiten')).toBe('lookup')
  expect(classify('Entferne die Geschichte der Aktion Winter')).toBe('lookup')
  expect(removalTarget('Entferne die Geschichte der Aktion Winter')).toBeUndefined()
  expect(lookupTitle('Langtext der Aktion Winter bearbeiten')).toBe('Winter')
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

test('Kai recognises capability questions without capturing operational requests', () => {
  for (const prompt of [
    'welche funktionen sind verfügbar?',
    'Kai, was kannst du alles?',
    'Was kann ich dich fragen?',
    'Welche Fragen kann ich dir stellen?',
    'Zeig mir alle Funktionen',
    'Hilfe!',
  ])
    expect(asksForHelp(prompt), prompt).toBe(true)
  for (const prompt of [
    'Welche Aufgaben sind offen?',
    'Welche Katzen sind ausgeblendet?',
    'Schreibe eine Geschichte über Hilfe',
    'Wo braucht Luna Hilfe?',
    'Welche Funktionen hat die Startseite?',
  ])
    expect(asksForHelp(prompt), prompt).toBe(false)
  expect(
    findCapabilities('')
      .flatMap((group) => group.items)
      .sort(),
  ).toEqual([...intents].sort())
  expect(findCapabilities('Galerie').flatMap((group) => group.items)).toEqual(
    expect.arrayContaining(['profile', 'homepage']),
  )
  expect(findCapabilities('frühere Spenden').flatMap((group) => group.items)).toContain('migration')
  expect(matchesWords('  ZURICH  luna ', 'Lúna', 'Zürich')).toBe(true)
  expect(matchesWords('Luna Chania', 'Luna', 'Peristeri')).toBe(false)
  expect(findCapabilities('unbekanntesstichwort')).toEqual([])
})
test('Kai examples have working routes and regional searches for cats without sponsors use a threshold of one', () => {
  for (const question of Object.values(examples).flat())
    expect(operationPath(question) ?? classify(question), question).toBeTruthy()
  expect(operationPath('Welche Katzen auf Kreta haben keine Paten?')).toBe(
    '/katzen/paten?kai=1&region=crete&below=1',
  )
  expect(operationPath('Zeige mir Katzen in Athen ohne aktive Patenschaften')).toBe(
    '/katzen/paten?kai=1&region=athens&below=1',
  )
  expect(operationPath('Zeige mir die ersten drei Katzen ohne Paten')).toBeUndefined()
})

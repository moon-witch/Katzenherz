import { test, expect } from 'vitest'
import { classify, identify, tasks, intents } from '../../src/lib/kai/workspace'
import { selection, suggest } from '../../src/lib/server/kai/assistant'
test('commands select tasks without guessing an animal or authorising a change', () => {
  const cats = [
    { name: 'Luna', location: 'Athen' },
    { name: 'Luna', location: 'Patras' },
  ]
  expect(identify(cats, 'Update für Luna')).toEqual(cats)
  expect(identify(cats, 'Ändere Lunas Profil in Patras')).toEqual([cats[1]])
  expect(classify('Zeig mir neue Instagram-Beiträge')).toBe('instagram')
  expect(classify('Auf diesem Gerät offline erfassen')).toBe('capture')
  expect(classify('Lege eine neue Katze in Chania an')).toBe('newCat')
  expect(classify('Stelle eine ältere Version wieder her')).toBe('restore')
  expect(classify('Update für Paten')).toBe('update')
  expect(classify('Beitrag aus der Timeline löschen')).toBe('timeline')
  expect(classify('Lösche das Update von Miau')).toBe('timeline')
  expect(classify('Update für Miau aus der Timeline entfernen')).toBe('timeline')
  expect(classify('Paten-Entwürfe fortsetzen')).toBe('drafts')
  expect(classify('Wer wartet auf ein Paten-Update?')).toBe('planner')
  expect(classify('welche katzen sind ausgeblendet')).toBe('hiddenCats')
  expect(classify('Blogeintrag schreiben')).toBe('story')
  expect(classify('Fotos wiederverwenden')).toBe('media')
  expect(classify('Update für Luna')).toBe('update')
  expect(classify('ich möchte die katze miau updaten')).toBe('profile')
  expect(classify('ich möchte ein weiteres foto für miau hinzufügen')).toBe('profile')
  expect(classify('Titelbild für Eros ändern')).toBe('profile')
  expect(classify('Galerie von Eros sortieren')).toBe('profile')
  expect(classify('ich möchte eins hochladen und es soll in seiner galerie sein')).toBe('profile')
  expect(classify('Foto für ein Update an die Paten hinzufügen')).toBe('update')
  expect(classify('Foto zur Geschichte hinzufügen')).toBe('story')
  expect(classify('Katze Miau aktualisieren')).toBe('profile')
  expect(classify('Kater Nino bearbeiten')).toBe('profile')
  expect(classify('Ich möchte die Paten von Luna updaten')).toBe('update')
  expect(classify('Beantworte die nächste Frage')).toBe('reply')
  expect(classify('Zahlung prüfen, dann Profil ändern')).toBe('payment')
  expect(classify('Eine Katze ist verstorben')).toBe('memorial')
  expect(classify('Veröffentliche alles')).toBeNull()
})
test('protected tasks have no model and every task has a recovery point', () => {
  for (const key of intents) {
    const task = tasks[key]
    if (task.gate === 'protected') expect(task.model).toBe('none')
    expect(task.commands.length).toBeGreaterThan(0)
    expect(task.resume).toBeTruthy()
  }
})
test('public copy has an isolated proposal tool and no commit or recipient fields', async () => {
  const input = {
    language: 'de',
    version: crypto.randomUUID(),
    notes: 'Testtext',
    consent: true,
    task: crypto.randomUUID(),
  }
  const draft = { title: 'Unser Projekt', text: 'Ein Text zur Prüfung.' }
  for (const section of ['profile', 'campaign', 'story']) {
    const payload = selection.parse({ ...input, section })
    const run = (args: unknown) =>
      suggest(payload, 'synthetic', 'test', { input: null, output: null }, async (_, init) => {
        const body = JSON.parse(String(init?.body))
        expect(JSON.parse(body.input)).toEqual({ section, language: 'de', notes: input.notes })
        expect(body.tools.map((t: { name: string }) => t.name)).toEqual(['prepare_public_copy'])
        return Response.json({
          status: 'completed',
          output: [
            { name: 'prepare_public_copy', type: 'function_call', arguments: JSON.stringify(args) },
          ],
        })
      })
    await expect(run(draft)).resolves.toEqual(draft)
    await expect(run({ ...draft, publish: true })).rejects.toThrow()
  }
  for (const section of ['reply', 'payment', 'memorial', 'device'])
    expect(selection.safeParse({ ...input, section }).success).toBe(false)
})

test('existing donor invitations stay inside the protected editor workflow', () => {
  for (const phrase of [
    'Spender einladen',
    'Bestehende Patenschaften übernehmen',
    'Paten migrieren',
    'Spenderin erfassen',
  ]) {
    expect(classify(phrase)).toBe('migration')
  }
  for (const phrase of [
    'Einladungen verwalten',
    'Einladung zurückziehen',
    'Spender erneut einladen',
    'Status der Einladung',
  ]) {
    expect(classify(phrase)).toBe('invitations')
  }
  expect(tasks.invitations.model).toBe('none')
  expect(tasks.invitations.path).not.toBe(tasks.migration.path)
  expect(tasks.migration.model).toBe('none')
})

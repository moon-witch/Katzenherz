import { test, expect } from '@playwright/test'
import { buildSync } from 'esbuild'
import type * as drafts from '../../src/lib/offline/drafts'
declare global {
  interface Window {
    drafts: typeof drafts
  }
}
test('W5 offline Blob survives tab closure and stale saves cannot replace scoped work', async ({
  page,
  context,
}) => {
  const content = buildSync({
    entryPoints: ['src/lib/offline/drafts.ts'],
    bundle: true,
    format: 'iife',
    globalName: 'drafts',
    write: false,
  }).outputFiles[0].text
  const reopened = await context.newPage()
  for (const tab of [page, reopened]) {
    await tab.goto('/de')
    await tab.addScriptTag({ content })
  }
  await context.setOffline(true)
  await page.evaluate(() =>
    window.drafts.persist({
      editor: 'editor',
      device: 'device',
      id: '1',
      baseRevision: null,
      text: 'Draft',
      media: [{ file: new Blob(['fixture']), uploadedParts: [1] }],
    }),
  )
  await page.close()
  expect(
    await reopened.evaluate(async () => {
      const { recover, discard } = window.drafts
      const draft = await recover('editor', 'device', '1')
      if ((await recover('other', 'device', '1')) || (await recover('editor', 'other', '1')))
        throw Error('wrong owner')
      await discard('editor', 'device', '1')
      return [
        await draft?.media[0].file.text(),
        draft?.media[0].uploadedParts,
        !!(await recover('editor', 'device', '1')),
      ]
    }),
  ).toEqual(['fixture', [1], false])
  await reopened.evaluate(async () => {
    const { enrol, capture, checkpoint, localIds, recover, discard } = window.drafts
    const scope = await enrol('editor')
    const first = crypto.randomUUID(),
      next = crypto.randomUUID()
    await capture(scope, 'first', [], first)
    await capture(scope, 'replacement', [], next, first)
    async function blocked(action: Promise<void>) {
      if (
        await action.then(
          () => true,
          () => false,
        )
      )
        throw Error('stale operation accepted')
    }
    const retry = crypto.randomUUID()
    const file = (bytes: string) => new File([bytes], 'a.png', { type: 'image/png' })
    await capture(scope, 'saved', [file('abc')], retry)
    await capture(scope, 'saved', [file('abc')], retry)
    await blocked(capture(scope, 'saved', [file('xyz')], retry))
    if ((await localIds(scope)).length !== 2) throw Error('duplicate receipt')
    await discard(scope.editor, scope.device, retry)
    await blocked(capture(scope, 'overwrite', [], next))
    await blocked(capture(scope, 'stale', [], crypto.randomUUID(), first))
    const other = await enrol('other')
    if ((await localIds(other)).length) throw Error('cross-account read')
    await blocked(capture(scope, 'wrong account', []))
    const resumed = await enrol('editor')
    const transfer = { animal: 'cat', parts: [] }
    await blocked(checkpoint(scope, next, transfer))
    if ((await recover(resumed.editor, resumed.device, next))?.text !== 'replacement')
      throw Error('lost replacement')
    await discard(resumed.editor, resumed.device, next)
    await blocked(checkpoint(resumed, next, transfer))
    if ((await localIds(resumed)).length) throw Error('resurrected work')
  })
})
test('a late offline acknowledgement preserves subsequent text and files', async ({ page }) => {
  await page.goto('/de')
  await page.setContent(
    '<form data-token="test"><textarea name="note"></textarea><input type="file" name="media"><button>Save</button></form><p role="status"></p>',
  )
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        controller: {
          postMessage(data: { text: string; files: File[] }, ports: MessagePort[]) {
            document.body.dataset.saved = data.text + ':' + data.files[0].name
            document.addEventListener('ack', () => ports[0].postMessage({ count: null }), {
              once: true,
            })
          },
        },
      },
    })
  })
  await page.addScriptTag({ path: 'src/lib/offline/shell.js' })
  const text = page.locator('textarea'),
    file = page.locator('input')
  const write = async (name: string) => {
    await text.fill(name)
    await file.setInputFiles({
      name: name + '.png',
      mimeType: 'image/png',
      buffer: Buffer.from(name),
    })
  }
  const save = async (name: string) => {
    await page.getByText('Save', { exact: true }).click()
    await expect(page.locator('body')).toHaveAttribute('data-saved', name + ':' + name + '.png')
  }
  await write('First')
  await save('First')
  await write('Second')
  await page.evaluate(() => document.dispatchEvent(new Event('ack')))
  await expect(page.getByRole('status')).toContainText('noch nicht gespeichert')
  await expect(text).toHaveValue('Second')
  await save('Second')
  await page.evaluate(() => document.dispatchEvent(new Event('ack')))
  await expect(text).toHaveValue('')
  await expect(page.getByRole('status')).toContainText('Anzahl unbekannt')
})

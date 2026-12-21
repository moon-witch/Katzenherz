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

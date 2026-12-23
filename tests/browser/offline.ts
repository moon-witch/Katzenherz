import { expect, type Page, type TestInfo } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import postgres from 'postgres'
export async function offlineJourney(
  editor: Page,
  visitor: Page,
  animal: string,
  photo: Buffer,
  info: TestInfo,
) {
  const context = editor.context()
  const path = '/de/admin/offline?assistant=1'
  const note = 'Heute an der Futterstelle in Chania.'
  const tab = await context.newPage()
  await tab.goto('/de/admin/offline')
  await expect(tab.locator('.guide li')).toHaveCount(3)
  await expect(tab.locator('.guide a')).toHaveAttribute('href', '/de/admin/entwuerfe')
  for (const width of [1440, 390, 320]) {
    await tab.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await tab.evaluate(() => document.fonts.ready)
    expect(await tab.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.KH_UPLOAD_CAPTURE)
      await tab.screenshot({
        path: '.local/upload' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
  }
  await tab.getByRole('button', { name: 'Offline-Uploads öffnen' }).click()
  await expect(tab.getByRole('status')).toContainText('Bereit')
  const clip = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'testsrc2=s=320x180:d=2',
    '-c:v',
    'libx264',
    '-movflags',
    'frag_keyframe+empty_moov',
    '-f',
    'mp4',
    'pipe:1',
  ])
  // A valid free-space box makes the clip span two real S3 parts.
  const pad = Buffer.alloc(6 * 1024 * 1024)
  pad.writeUInt32BE(pad.length)
  pad.write('free', 4)
  await context.setOffline(true)
  try {
    await tab.goto('/launch')
    await tab.locator('[name=note]').fill(note)
    await tab.locator('[name=media]').setInputFiles([
      { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: photo },
      { name: 'clip.mp4', mimeType: 'video/mp4', buffer: Buffer.concat([clip, pad]) },
    ])
    await tab.getByRole('button', { name: 'Auf diesem Gerät speichern' }).click()
    await expect(tab.getByRole('status')).toContainText('Auf diesem Gerät gespeichert')
    await tab.close()
    const reopen = await context.newPage()
    await reopen.goto('/launch')
    await expect(reopen.getByRole('status')).toContainText('1 ausstehend')
    expect(await reopen.content()).not.toContain(note)
    await reopen.close()
  } finally {
    await context.setOffline(false)
  }
  await editor.bringToFront()
  await editor.goto(path)
  await expect(editor.locator('[name=note]')).toHaveValue(note)
  await editor.getByLabel('Ziel für den privaten Entwurf').selectOption(animal)
  const calls: number[] = []
  let interrupt = true
  await editor.route('**/kh-staged/incoming/**', (route) => {
    if (route.request().method() !== 'PUT') return route.continue()
    const part = Number(new URL(route.request().url()).searchParams.get('partNumber'))
    calls.push(part)
    if (interrupt && part === 2) return route.abort()
    return route.continue()
  })
  const api = '/api/admin/transfers'
  const first = editor.waitForRequest((req) => req.url().endsWith(api))
  await editor.getByText('Als Entwurf übertragen', { exact: true }).click()
  const payload = (await first).postDataJSON()
  const headers = { Origin: new URL(editor.url()).origin }
  await expect(editor.getByRole('status')).toContainText('Unterbrochen', { timeout: 15000 })
  expect(calls).toEqual([1, 1, 2])
  expect((await visitor.request.post(api, { headers, data: payload })).status()).toBe(403)
  for (const [changes, status] of [
    [{ device: crypto.randomUUID() }, 409],
    [{ stamp: 'expired' }, 403],
    [{ story: 'Geändert' }, 409],
  ] as const)
    expect(
      (await editor.request.post(api, { headers, data: { ...payload, ...changes } })).status(),
    ).toBe(status)
  await editor.reload()
  await expect(editor.getByRole('status')).toContainText('Unterbrochen')
  expect(Number(await editor.locator('progress').getAttribute('value'))).toBeGreaterThan(70)
  for (const width of [1440, 320, 768, 1024, 390]) {
    await editor.setViewportSize({ width, height: width === 1440 ? 960 : 844 })
    await editor.evaluate(() => document.fonts.ready)
    expect(await editor.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if ([1440, 390].includes(width))
      await editor.screenshot({ path: info.outputPath('paused' + width + '.png') })
  }
  await expect(editor.getByText('Fortsetzen', { exact: true })).toBeInViewport()
  interrupt = false
  await editor.getByText('Fortsetzen', { exact: true }).click()
  await expect(editor.getByRole('status')).toContainText('Video wird geprüft', { timeout: 15000 })
  expect(calls).toEqual([1, 1, 2, 2])
  execFileSync('pnpm', ['worker', '--drain'])
  await editor.getByText('Status prüfen', { exact: true }).click()
  await expect(editor.getByRole('status')).toContainText('Nicht veröffentlicht')
  await expect(editor.locator('.queue')).toHaveCount(0)
  const replay = await editor.request.post(api, { headers, data: { ...payload, step: 'finish' } })
  expect(replay.status()).toBe(200)
  const db = postgres(process.env.DATABASE_URL!)
  try {
    const rows =
      await db`select id,approval,published,photo,video,playback from supporter_updates where content->>'story'=${note}`
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      approval: null,
      published: null,
      photo: expect.any(String),
      video: expect.any(String),
      playback: expect.any(String),
    })
    expect((await replay.json()).draft).toBe(rows[0].id)
    expect((await visitor.request.get('/api/updates/' + rows[0].id)).status()).toBe(404)
  } finally {
    await db.end()
  }
  await editor.getByRole('link', { name: 'Entwurf öffnen →' }).click()
  await expect(editor.locator('[name=story]')).toHaveValue(note)
  await editor.unroute('**/kh-staged/incoming/**')
}

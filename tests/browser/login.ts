import { expect, type Page } from '@playwright/test'
export async function login(page: Page, email: string, greeting?: string) {
  const api = 'http://127.0.0.1:58025/api/v1/'
  const find = async () => {
    const response = await fetch(api + 'search?query=' + encodeURIComponent('to:' + email))
    const result = await response.json()
    return result.messages[0]?.ID
  }
  const previous = await find()
  await page.locator('html[data-hydrated=true]').waitFor()
  await expect(page.locator('dialog.sponsor-flight')).toHaveCount(0)
  const address = page.locator('[name=email]')
  await address.fill(email)
  await expect(address).toHaveValue(email)
  const sent = page.waitForResponse(
    (r) => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/anmelden'),
    { timeout: 10000 },
  )
  await page.locator('form .continue').click()
  expect((await sent).status()).toBe(200)
  await expect(page.locator('[name=otp]')).toBeVisible()
  await expect.poll(find).not.toBe(previous)
  const mail = await (await fetch(api + 'message/' + (await find()))).json()
  if (greeting) expect(mail.Text).toContain(greeting)
  const verified = page.waitForResponse(
    (r) => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/anmelden'),
  )
  await page.locator('[name=otp]').fill(mail.Text.match(/\d{6}/)[0])
  await verified
}

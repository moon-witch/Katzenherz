import { createHash } from 'node:crypto'
import postgres from 'postgres'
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

// Multi-device journeys simulate the second sign-in one minute later.
export async function advanceLoginWindow(email: string, remainingSeconds = 0) {
  const url = process.env.DATABASE_URL
  if (!url?.match(/\/kh_test_[a-f0-9]{32}$/)) throw Error('Use pnpm e2e')
  const sql = postgres(url)
  try {
    const key = 'send:' + createHash('sha256').update(email.toLowerCase()).digest('hex')
    await sql`update throttle set expires=now()+${remainingSeconds}*interval '1 second' where key=${key}`
  } finally {
    await sql.end()
  }
}

import { expect, type Page } from '@playwright/test'
export async function login(page: Page, email: string) {
  await page.locator('[name=email]').fill(email)
  await page.locator('form button').click()
  await expect(page.locator('[name=otp]')).toBeVisible()
  const api = 'http://127.0.0.1:58025/api/v1/'
  const find = async () => {
    const response = await fetch(api + 'search?query=' + encodeURIComponent('to:' + email))
    const result = await response.json()
    return result.messages[0]?.ID
  }
  await expect.poll(find).toBeTruthy()
  const mail = await (await fetch(api + 'message/' + (await find()))).json()
  await page.locator('[name=otp]').fill(mail.Text.match(/\d{6}/)[0])
  await page.locator('form button').click()
}

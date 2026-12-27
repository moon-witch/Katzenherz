import type { Page } from '@playwright/test'

// Bulk fixture entry for journeys that fill the entire form.
export async function expandSections(page: Page) {
  const groups = page.locator('form .form-section:visible')
  await groups.first().waitFor()
  await groups.evaluateAll((items) => {
    for (const item of items) if (item instanceof HTMLDetailsElement) item.open = true
  })
}

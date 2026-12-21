import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 45000,
  workers: 1,
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', testIgnore: /editor.spec.ts/, use: { browserName: 'webkit' } },
  ],
  use: { baseURL: 'http://localhost:54173' },
  webServer: {
    command:
      'HOST=127.0.0.1 PORT=54173 ORIGIN=http://localhost:54173 BODY_SIZE_LIMIT=17M node --env-file-if-exists=.env --import ./tests/browser/synthetic-openai.mjs build/index.js',
    url: 'http://localhost:54173/de',
    timeout: 25000,
  },
})

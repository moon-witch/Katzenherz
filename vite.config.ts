import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vitest/config'
export default defineConfig({
  plugins: [sveltekit()],
  server: {
    fs: {
      deny: [
        '**/.env*',
        '**/.git/**',
        '**/docs/**/internal/**',
        '**/docs/design/assets/website/**',
        '**/.local/**',
      ],
    },
  },
  test: { include: ['tests/**/*.test.ts'] },
})

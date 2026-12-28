import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/live',
  use: { baseURL: 'https://button.endfield.link' },
})

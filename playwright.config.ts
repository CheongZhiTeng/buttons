import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
const full = process.env.CI || process.env.ALL_BROWSERS
const fallback = !full && !existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')

export default defineConfig({
  testDir: 'tests',
  testIgnore: ['**/unit/**', '**/live/**'],
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: fallback ? { executablePath: '/usr/bin/chromium' } : {},
      },
    },
    ...(full
      ? [
          { name: 'firefox', use: { browserName: 'firefox' as const } },
          { name: 'webkit', use: { browserName: 'webkit' as const } },
        ]
      : []),
  ],
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:4173',
    },
    {
      command: 'npm run preview -- --host 127.0.0.1 --port 4174 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:4174',
    },
  ],
})

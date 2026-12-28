import { test, expect } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const key = 'endfield.buttons.test.favourites.v1'

test('favourites stay silent, sync across tabs and survive reload', async ({ page, context }) => {
  await page.goto('/')
  const second = await context.newPage()
  await second.goto('/#/favourites')
  await expect(second.getByText(/No favourites yet/)).toBeVisible()
  await page.locator('.star').first().click()
  await expect(page.locator('#status')).toHaveText('Nothing playing')
  await expect(second.locator('article strong')).toHaveText('Pulse Drive')
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)).toEqual({
    version: 1,
    items: [{ provider: 'fixture', id: '0' }],
  })
  await second.reload()
  await expect(second.locator('article strong')).toHaveText('Pulse Drive')
  await second.getByRole('searchbox').fill('missing')
  await expect(second.getByText(/No sounds found/)).toBeVisible()
  await second.getByRole('searchbox').clear()
  await second.locator('.star').click()
  await expect(page.locator('#count')).toHaveText('0')
})

test('persistent profile survives browser restart', async ({ browser, baseURL }, info) => {
  const dir = await mkdtemp(join(tmpdir(), 'buttons-profile-'))
  const open = () =>
    browser.browserType().launchPersistentContext(dir, {
      ...info.project.use.launchOptions,
      baseURL,
      headless: true,
    })
  try {
    const a = await open()
    try {
      const page = await a.newPage()
      await page.goto('/')
      await page.locator('.star').first().click()
      await expect(page.locator('#count')).toHaveText('1')
    } finally {
      await a.close()
    }
    const b = await open()
    try {
      const page = await b.newPage()
      await page.goto('/#/favourites')
      await expect(page.locator('article strong')).toHaveText('Pulse Drive')
    } finally {
      await b.close()
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

for (const raw of ['{', '{"version":2,"items":[]}', 'disabled']) {
  test('storage fallback ' + raw, async ({ page }) => {
    await page.addInitScript(
      ({ key, raw }) => {
        if (raw === 'disabled')
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw new DOMException('disabled', 'SecurityError')
            },
          })
        else localStorage.setItem(key, raw)
      },
      { key, raw },
    )
    await page.goto('/')
    await expect(page.locator('#notice')).toContainText('session')
    await page.locator('.star').first().click()
    await expect(page.locator('#count')).toHaveText('1')
    if (raw !== 'disabled') expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(raw)
  })
}

test('search, paging, list view and most recent query', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Load more').click()
  await expect(page.locator('article')).toHaveCount(26)
  await page.keyboard.press('/')
  const input = page.getByRole('searchbox')
  await expect(input).toBeFocused()
  await input.fill('pulse')
  await input.fill('echo')
  await expect(page.locator('article strong')).toHaveText(['Echo Scan'])
  await page.getByRole('button', { name: 'List view' }).click()
  await expect(page.locator('#grid')).toHaveClass('list')
  await input.fill('zzz')
  await expect(page.getByText(/No sounds found/)).toBeVisible()
})

test('production build excludes test data and blocks playback', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/#/favourites')
  await expect(page.locator('#message')).toContainText('authorisation')
  await expect(page.locator('article')).toHaveCount(0)
  await expect(page.getByRole('searchbox')).toBeDisabled()
})

test('responsive grid and control widths', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('article')).toHaveCount(24)
  for (const [width, height, cols] of [
    [320, 568, 1],
    [360, 800, 2],
    [390, 844, 2],
    [430, 932, 2],
    [768, 1024, 3],
    [1024, 768, 4],
    [1440, 900, 5],
    [1920, 1080, 7],
  ]) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toEqual(width)
    expect(
      await page
        .locator('#grid')
        .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
    ).toBe(cols)
    expect(
      await page
        .locator('button:visible')
        .evaluateAll((buttons) =>
          buttons.every(
            (el) => el.getBoundingClientRect().width >= 44 && el.getBoundingClientRect().height >= 44,
          ),
        ),
    ).toBe(true)
  }
})

test('touch targets keep starring independent of playback', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 }, baseURL })
  await page.goto('/')
  await page.locator('.star').first().tap()
  await expect(page.locator('#count')).toHaveText('1')
  await expect(page.locator('#status')).toHaveText('Nothing playing')
  await page.locator('.switch').first().tap()
  await expect(page.locator('#status')).toHaveText('Pulse Drive')
  await page.locator('#stop').tap()
  await expect(page.locator('#status')).toHaveText('Nothing playing')
  await page.close()
})

test('failed discovery retries and a late response cannot overwrite results', async ({ page }) => {
  await page.route('**/tests/fixtures/signals.ts*', async (route) => {
    const response = await route.fetch()
    const body = await response.text()
    await route.fulfill({
      response,
      body:
        body +
        `
      const search = fixture.search
      let first = true
      fixture.search = async (query, cursor, signal) => {
        if (first) {
          first = false
          throw new Error('Unavailable')
        }
        if (query === 'slow') {
          await new Promise(resolve => setTimeout(resolve,1100))
          window.slowDone = true
          return {items:[]}
        }
        return search(query, cursor, signal)
      }
    `,
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('article')).toHaveCount(24)
  const search = page.getByRole('searchbox')
  await search.fill('slow')
  await expect(page.locator('#message')).toHaveText('Loading sounds…')
  await search.fill('echo')
  await expect(page.locator('article strong')).toHaveText(['Echo Scan'])
  await page.waitForFunction(() => Reflect.get(window, 'slowDone'))
  await expect(page.locator('article strong')).toHaveText(['Echo Scan'])
})

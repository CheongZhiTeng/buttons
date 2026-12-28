import { test, expect } from '@playwright/test'
test('authorised production playback and local persistence', async ({ page }) => {
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(response.url())
  })
  const response = await page.goto('http://button.endfield.link/')
  expect(response?.ok()).toBe(true)
  await expect(page).toHaveURL('https://button.endfield.link/')
  await expect(page.getByText('Powered by Myinstants')).toBeVisible()
  const first = page.locator('article').first()
  const name = await first.locator('strong').innerText()
  await first.locator('.switch').click()
  await expect(first.locator('.switch')).toHaveAttribute('data-state', 'playing')
  await first.locator('.star').click()
  await expect(first.locator('.star')).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/#/favourites')
  await page.reload()
  await expect(page.locator('article strong').first()).toHaveText(name)
  expect(failures).toEqual([])
})

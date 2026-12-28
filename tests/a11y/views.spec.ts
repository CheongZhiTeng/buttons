import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('WCAG automated checks with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('.star').first().click()
  await expect(page.locator('#count')).toHaveText('1')
  for (const route of ['discover', 'favourites']) {
    await page.goto('/#/' + route)
    await expect(page.locator('h1')).toHaveText(new RegExp(route, 'i'))
    await expect(page.locator('.switch').first()).toBeVisible()
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(violations.map((v) => [v.id, v.nodes[0].failureSummary])).toEqual([])
    expect(
      await page
        .locator('.cap')
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration),
    ).toBe('0s')
  }
})

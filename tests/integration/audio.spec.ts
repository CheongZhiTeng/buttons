import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('article')).toHaveCount(24)
})

test('real media plays on demand, restarts and stops at the concurrency limit', async ({ page }) => {
  const switches = page.locator('.switch')
  const playing = page.locator('[data-state=playing]')
  await expect(playing).toHaveCount(0)
  await switches.first().click()
  await expect(playing).toHaveCount(1)
  await expect
    .poll(() =>
      switches
        .first()
        .locator('.progress')
        .evaluate((el) => el.getAttribute('style')),
    )
    .not.toBe('transform: scaleX(0);')
  await page.evaluate(() => {
    const keys = document.querySelectorAll<HTMLButtonElement>('.switch')
    for (const i of [0, 0, 1, 2, 3]) keys[i].click()
  })
  await expect(playing).toHaveCount(3)
  await expect(switches.first()).toHaveAttribute('data-state', 'idle')
  await page.getByRole('button', { name: 'Stop all' }).click()
  await expect(playing).toHaveCount(0)
  await expect(page.locator('#status')).toHaveText('Nothing playing')
})

test('completion and keyboard stop return to idle', async ({ page }) => {
  const key = page.locator('.switch').nth(4)
  await key.focus()
  await page.keyboard.press('Space')
  await expect(key).toHaveAttribute('data-state', 'playing')
  await expect(key).toHaveAttribute('data-state', 'idle')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(key).toHaveAttribute('data-state', 'idle')
})

test('failed play can be retried, cancelled starts never revive', async ({ page }) => {
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      HTMLMediaElement.prototype.play = play
      return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
    }
  })
  const key = page.locator('.switch').first()
  await key.click()
  await expect(key).toHaveAttribute('data-state', 'error')
  await key.click()
  await expect(key).toHaveAttribute('data-state', 'playing')
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>('.switch')!.click()
    document.querySelector<HTMLButtonElement>('#stop')!.click()
  })
  await expect(key).toHaveAttribute('data-state', 'idle')
})

test('active playback follows volume, mute and navigation', async ({ page }) => {
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      Object.assign(window, { playing: this })
      return play.call(this)
    }
  })
  await page.getByRole('button', { name: 'Play Echo Scan' }).click()
  const levels = () =>
    page.evaluate(() => {
      const media = Reflect.get(window, 'playing') as HTMLAudioElement
      return [media.volume, media.muted]
    })
  await expect.poll(levels).toEqual([0.3, false])
  await page.getByRole('slider').press('ArrowRight')
  await page.locator('#mute').click()
  await expect.poll(levels).toEqual([0.31, true])
  await page.locator('nav a').last().click()
  await expect(page.locator('#status')).toContainText('Echo Scan')
  await page.reload()
  await expect(page.locator('#mute')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('slider')).toHaveValue('31')
})

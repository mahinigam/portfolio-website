import { expect, test } from '@playwright/test'

test.describe('SnapTransition', () => {
  test('triggers disintegration canvas on Open plate and unmounts after animation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?skipIntro=true')

    const canvas = page.getByTestId('snap-transition-canvas')
    await expect(canvas).toHaveCount(0)

    await page.getByRole('button', { name: /Open plate/i }).first().click()

    await expect(canvas).toBeVisible({ timeout: 500 })
    await expect(page).toHaveURL(/#\/work\//)
    await expect(page.getByRole('button', { name: /Back to the index/i }).first()).toBeVisible()
    await expect(canvas).toHaveCount(0, { timeout: 6000 })
  })

  test('opens project plate instantaneously with zero canvas when prefers-reduced-motion is reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?skipIntro=true')

    await page.getByRole('button', { name: /Open plate/i }).first().click()

    await expect(page).toHaveURL(/#\/work\//)
    await expect(page.getByRole('button', { name: /Back to the index/i }).first()).toBeVisible()
    await expect(page.getByTestId('snap-transition-canvas')).toHaveCount(0)
  })
})

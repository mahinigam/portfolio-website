import { expect, test } from '@playwright/test'

test.describe('SnapTransition', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('portfolio_bond_intro_seen_v1', '1')
    })
  })

  test('triggers disintegration canvas on mode switch and unmounts after animation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?mode=atlas')

    const canvas = page.getByTestId('snap-transition-canvas')
    await expect(canvas).toHaveCount(0)

    await page
      .getByRole('group', { name: 'View mode' })
      .getByRole('button', { name: 'Instrument' })
      .click()

    await expect(canvas).toBeVisible({ timeout: 500 })
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'instrument')
    await expect(canvas).toHaveCount(0, { timeout: 6000 })
  })

  test('switches instantaneously with zero canvas when prefers-reduced-motion is reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?mode=atlas')

    await page
      .getByRole('group', { name: 'View mode' })
      .getByRole('button', { name: 'Instrument' })
      .click()

    await expect(page.locator('html')).toHaveAttribute('data-mode', 'instrument')
    await expect(page.getByTestId('snap-transition-canvas')).toHaveCount(0)
  })
})

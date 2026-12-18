import { expect, test } from '@playwright/test'

test.describe('BondIntro', () => {
  test('renders on first visit, skips via ESC, and does not replay on reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

    const overlay = page.getByTestId('bond-intro-overlay')
    await expect(overlay).toBeVisible({ timeout: 10_000 })
    // Let the dialog's Escape listener mount before sending the key.
    await page.waitForTimeout(200)

    await page.keyboard.press('Escape')
    await expect(overlay).toHaveCount(0)

    const seenFlag = await page.evaluate(() =>
      window.sessionStorage.getItem('portfolio_bond_intro_seen_v1'),
    )
    expect(seenFlag).toBe('1')

    await page.reload()
    await expect(overlay).toHaveCount(0)
  })

  test('bypasses immediately when ?skipIntro=true is passed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/?skipIntro=true')

    await expect(page.getByTestId('bond-intro-overlay')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('respects prefers-reduced-motion accessibility preference', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    await expect(page.getByTestId('bond-intro-overlay')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('bypasses intro and hides replay button on mobile viewports', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    await expect(page.getByTestId('bond-intro-overlay')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByTestId('bond-intro-replay')).toBeHidden()
  })

  test('replay button replays the intro from the footer', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(() => {
      window.sessionStorage.setItem('portfolio_bond_intro_seen_v1', '1')
    })
    await page.goto('/?skipIntro=true')

    await page.getByTestId('bond-intro-replay').click()
    await expect(page.getByTestId('bond-intro-overlay')).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(250)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('bond-intro-overlay')).toHaveCount(0)
  })
})

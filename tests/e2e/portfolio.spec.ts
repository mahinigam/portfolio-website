import { expect, test } from '@playwright/test'

function collectErrors(page: import('@playwright/test').Page) {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
  })
  return errors
}

test.describe('Portfolio', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('portfolio_bond_intro_seen_v1', '1')
    })
  })

  test('defaults to atlas mode even under dark color scheme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')

    await expect(page.locator('html')).toHaveAttribute('data-mode', 'atlas')
  })

  test('atlas renders, filters the index, and opens a project plate with snap transition', async ({
    page,
  }) => {
    const errors = collectErrors(page)

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?perf=1')
    await expect(page).toHaveTitle(/Mahi Nigam/)
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'atlas')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('legible')

    // The chart is a real, labelled drawing of all twelve systems.
    await expect(
      page.getByRole('img', { name: /chart of twelve systems/i }),
    ).toBeVisible()

    // Filtering the index narrows the rows without touching the rest of the page.
    const index = page.locator('#index')
    const filters = index.getByRole('group', { name: 'Filter the index by domain' })
    await filters.getByRole('button', { name: /Intelligence/ }).click()
    await expect(index.getByText('GitPolis', { exact: true })).toHaveCount(0)
    await expect(index.getByText('Breakpoint', { exact: true })).toBeVisible()
    await filters.getByRole('button', { name: 'All' }).click()
    await expect(index.getByText('GitPolis', { exact: true })).toBeVisible()

    // Opening a plate triggers the snap transition and routes to the case study.
    // Filtering above invalidated the pre-captured snapshot, so let the pointer
    // dwell on the plate and warm it — otherwise a cold click is allowed to
    // degrade to an instant navigation.
    const canvas = page.getByTestId('snap-transition-canvas')
    const plate = page.getByRole('button', { name: /Open plate/i }).first()
    await plate.hover()
    await page.waitForFunction(
      () =>
        (window as unknown as { __snapSnapshotReady?: boolean })
          .__snapSnapshotReady === true,
      null,
      { timeout: 20_000 }
    )
    await plate.click()
    await expect(canvas).toBeVisible({ timeout: 1000 })
    await expect(page).toHaveURL(/#\/work\//)
    await expect(canvas).toBeHidden({ timeout: 6000 })

    // Back returns immediately to the Atlas index.
    await page.getByRole('button', { name: /Back to the index/i }).first().click()
    await expect(page.getByRole('img', { name: /chart of twelve systems/i })).toBeVisible()

    expect(errors).toEqual([])
  })

  test('mobile: navigation and atlas chips open a project plate', async ({ page }) => {
    const errors = collectErrors(page)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const navToggle = page.getByRole('button', { name: 'Toggle navigation' })
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false')
    await navToggle.click()
    await expect(navToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#mobile-nav')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#mobile-nav')).toHaveCount(0)

    // The chart becomes a selectable strip; the readout follows the selection.
    const chip = page.locator('#top').getByRole('button', { name: /GitPolis/ })
    await chip.click()
    await expect(page.locator('#top').getByRole('heading', { name: 'GitPolis' })).toBeVisible()

    // Opening the active plate routes to its case study.
    await page.locator('#top').getByRole('button', { name: /Open plate/i }).click()
    await expect(page).toHaveURL(/#\/work\//)
    await expect(page.getByRole('button', { name: /Back to the index/i }).first()).toBeVisible()
    await expect(page.getByTestId('snap-transition-canvas')).toBeHidden({ timeout: 6000 })

    expect(errors).toEqual([])
  })
})

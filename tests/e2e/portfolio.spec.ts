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
  test('atlas renders, filters the index, switches to instrument, and opens a case study', async ({
    page,
  }) => {
    const errors = collectErrors(page)

    await page.goto('/?mode=atlas')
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

    // The mode switch changes the lens, keeps the claim, and persists.
    await page.getByRole('group', { name: 'View mode' }).getByRole('button', { name: 'Instrument' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'instrument')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('legible')
    await expect(page.getByRole('table')).toBeVisible()
    expect(await page.evaluate(() => window.localStorage.getItem('mn.mode'))).toBe('instrument')

    // Selecting a register row updates the detail panel.
    await page.getByRole('table').getByText('Breakpoint').click()
    const detail = page.locator('aside')
    await expect(detail).toContainText('Breakpoint')
    await expect(detail).toContainText('0.9584')

    // Opening the report routes to the shared case study.
    await detail.getByRole('button', { name: 'Open report' }).click()
    await expect(page).toHaveURL(/#\/work\/breakpoint/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Breakpoint')

    // And back again.
    await page.getByRole('button', { name: /Back to register/ }).click()
    await expect(page).toHaveURL(/mode=instrument/)
    await expect(page.getByRole('table')).toBeVisible()

    expect(errors).toEqual([])
  })

  test('mobile: navigation, atlas chips, and the instrument system list', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/?mode=atlas')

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

    // Instrument lists all twelve systems and opens one directly.
    await navToggle.click()
    await page.locator('#mobile-nav').getByRole('group', { name: 'View mode' }).getByRole('button', { name: 'Instrument' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'instrument')
    await page.keyboard.press('Escape')

    const consoleList = page.locator('#top')
    await expect(consoleList.getByRole('button', { name: /Chemiverse/ })).toBeVisible()
    await consoleList.getByRole('button', { name: /GitPolis/ }).click()
    await expect(page).toHaveURL(/#\/work\/gitpolis/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('GitPolis')
  })
})

import { expect, test } from '@playwright/test'

test.describe('Portfolio smoke tests', () => {
  test('renders cleanly with zero console/page errors and working desktop interactions', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`)
      }
    })

    await page.goto('/')
    await expect(page).toHaveTitle(/Mahi Nigam/)

    const telemetry = page.getByLabel('System telemetry summary')
    await expect(telemetry).toContainText('12')
    await expect(telemetry).toContainText('04')

    const domainFilter = page.getByRole('group', { name: 'Filter skill domains' })
    await domainFilter.getByRole('button', { name: '01' }).click()
    await expect(page.getByText('/ INTELLIGENCE & ML')).toBeVisible()
    await expect(page.getByText('/ SYSTEMS & RUNTIME')).toHaveCount(0)
    await domainFilter.getByRole('button', { name: 'ALL' }).click()

    const breakpointTab = page.getByRole('tab', { name: /05\s+Breakpoint/ })
    await breakpointTab.click()
    await expect(breakpointTab).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tabpanel')).toContainText('0.9584')

    await breakpointTab.press('ArrowDown')
    const disventTab = page.getByRole('tab', { name: /06\s+Disvent/ })
    await expect(disventTab).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tabpanel')).toContainText('2,500+ tx/sec')

    expect(errors).toEqual([])
  })

  test('supports mobile navigation toggle and project accordion', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const navToggle = page.getByRole('button', { name: 'Toggle navigation' })
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false')
    await navToggle.click()
    await expect(navToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#mobile-nav')).toBeVisible()
    await navToggle.click()

    const chemiverseBtn = page.getByRole('button', { name: /02\s+Chemiverse/ })
    await chemiverseBtn.click()
    await expect(chemiverseBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('118 live states')).toBeVisible()
  })
})

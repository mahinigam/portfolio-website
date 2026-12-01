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

  test('mode switching disintegrates the full viewport within the rapid transition budget', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?mode=atlas')

    const root = page.locator('html')
    const modeButton = page
      .getByRole('group', { name: 'View mode' })
      .getByRole('button', { name: 'Instrument' })
    await modeButton.evaluate((button) => {
      button.addEventListener(
        'click',
        () => {
          const rootEl = document.documentElement
          rootEl.dataset.testModeClickAt = String(performance.now())
          let sawTransition = rootEl.hasAttribute('data-mode-transition')
          const observer = new MutationObserver(() => {
            if (rootEl.hasAttribute('data-mode-transition')) {
              sawTransition = true
            } else if (sawTransition) {
              rootEl.dataset.testModeSettledAt = String(performance.now())
              observer.disconnect()
            }
          })
          observer.observe(rootEl, { attributes: true, attributeFilter: ['data-mode-transition'] })
        },
        { once: true },
      )
    })
    await modeButton.click()
    const startedAt = Number(await root.getAttribute('data-test-mode-click-at'))

    await expect(root).toHaveAttribute('data-mode-transition', /\d+/)
    await expect(root).toHaveAttribute('data-mode', 'instrument')
    await page.waitForFunction(
      () =>
        getComputedStyle(document.documentElement, '::view-transition-old(root)')
          .animationName === 'mode-disintegrate',
      undefined,
      { timeout: 150 },
    )
    const transitionStyle = await page.evaluate(() => {
      const oldMode = getComputedStyle(document.documentElement, '::view-transition-old(root)')
      return { maskImage: oldMode.maskImage, animationDuration: oldMode.animationDuration }
    })
    expect(transitionStyle.maskImage).toContain('data:image/svg+xml')
    expect(transitionStyle.animationDuration).toBe('0.42s')

    await page.waitForFunction(
      () => !document.documentElement.hasAttribute('data-mode-transition'),
      undefined,
      { timeout: 850 },
    )
    const settledAt = Number(await root.getAttribute('data-test-mode-settled-at'))

    expect(settledAt - startedAt).toBeLessThan(850)
  })

  test('Shift+M still switches modes immediately for reduced-motion users', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?mode=atlas')

    await page.locator('body').press('Shift+M')

    await expect(page.locator('html')).toHaveAttribute('data-mode', 'instrument')
    await expect(page.locator('html')).not.toHaveAttribute('data-mode-transition')
  })

  test('mode switching falls back when native view transitions are unavailable', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Document.prototype, 'startViewTransition', {
        configurable: true,
        value: undefined,
      })
    })
    await page.goto('/?mode=atlas')

    await page
      .getByRole('group', { name: 'View mode' })
      .getByRole('button', { name: 'Instrument' })
      .click()

    await expect(page.locator('html')).toHaveAttribute('data-mode', 'instrument')
    await expect(page.locator('html')).not.toHaveAttribute('data-mode-transition')
  })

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

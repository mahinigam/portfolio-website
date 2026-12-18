import { expect, test, type Page } from '@playwright/test'

function collectErrors(page: Page) {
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

  test('home is static-first, filters the index, and morphs a plate to a real URL', async ({
    page,
  }) => {
    const errors = collectErrors(page)

    // Record the shared-element names the click handler stamps on the source
    // plate right before the browser takes its outgoing snapshot.
    await page.addInitScript(() => {
      window.addEventListener('click', () => {
        const named = Array.from(document.querySelectorAll<HTMLElement>('[style*="view-transition-name"]'))
          .map((el) => el.style.viewTransitionName)
        try {
          window.sessionStorage.setItem('__vtProbe', JSON.stringify(named))
        } catch {
          // Storage can be unavailable in private contexts.
        }
      })
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?skipIntro=true')
    await expect(page).toHaveTitle(/Mahi Nigam/)
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'atlas')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('legible')
    await expect(page.locator('.hero')).toBeVisible()

    // Native cross-document View Transitions are declared and the legacy snap
    // canvas is gone for good.
    const css = await page.evaluate(async () => {
      const inline = document.querySelector('head style')?.textContent ?? ''
      const href = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')?.href
      return inline + (href ? await (await fetch(href)).text() : '')
    })
    expect(css.replace(/\s+/g, '')).toMatch(/@view-transition\{navigation:auto;?\}/)
    await expect(page.getByTestId('snap-transition-canvas')).toHaveCount(0)

    // The chart is a real, labelled drawing of all twelve systems.
    await expect(
      page.getByRole('img', { name: /chart of twelve systems/i }),
    ).toBeVisible()

    // Filtering the index narrows the rows without touching the rest of the page.
    const index = page.locator('#index')
    const filters = index.getByRole('group', { name: 'Filter the index by domain' })
    await filters.getByRole('button', { name: /Intelligence/ }).click()
    await expect(index.locator('[data-index-rows]').getByText('GitPolis', { exact: true })).toBeHidden()
    await expect(index.locator('[data-index-rows]').getByText('Breakpoint', { exact: true })).toBeVisible()
    await filters.getByRole('button', { name: 'All' }).click()
    await expect(index.locator('[data-index-rows]').getByText('GitPolis', { exact: true })).toBeVisible()

    // Opening a plate follows a real URL and shares the plate + title names.
    const plate = page.locator('a[href="/work/codebase-cartographer"]').first()
    await plate.scrollIntoViewIfNeeded()
    await plate.click()
    await expect(page).toHaveURL(/\/work\/codebase-cartographer$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Codebase Cartographer')
    await expect(page.locator('.case-plate')).toHaveCSS('view-transition-name', 'plate-codebase-cartographer')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCSS(
      'view-transition-name',
      'title-codebase-cartographer',
    )

    const probe = await page.evaluate(() => window.sessionStorage.getItem('__vtProbe'))
    expect(probe).toContain('plate-codebase-cartographer')
    expect(probe).toContain('title-codebase-cartographer')

    // Back returns to the Atlas index.
    await page.getByRole('link', { name: /Back to the index/i }).click()
    await expect(page).toHaveURL(/\/#index$/)
    await expect(page.getByRole('img', { name: /chart of twelve systems/i })).toBeVisible()

    expect(errors).toEqual([])
  })

  test('legacy hash URLs redirect to real static paths', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/#/work/gitpolis')
    await expect(page).toHaveURL(/\/work\/gitpolis$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('GitPolis')
    await expect(page.getByRole('heading', { name: 'What I built' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('case studies and home render their full content without JavaScript', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()

    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('legible')
    await expect(page.getByRole('heading', { name: 'Selected work' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'The index' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'How I work' })).toBeVisible()
    await expect(page.locator('.reveal').first()).toHaveCSS('opacity', '1')

    await page.goto('/work/gitpolis')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('GitPolis')
    await expect(page.getByRole('heading', { name: 'The problem' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What I built' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Evidence' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Next/ })).toBeVisible()

    await context.close()
  })

  test('mobile: navigation, chart chips, and plate links work without WebGL', async ({ page }) => {
    const errors = collectErrors(page)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    // The desktop intro must not mount on a phone.
    await expect(page.getByTestId('bond-intro-overlay')).toHaveCount(0)

    const navToggle = page.getByRole('button', { name: 'Toggle navigation' })
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false')
    await navToggle.click()
    await expect(navToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#mobile-nav')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#mobile-nav')).toBeHidden()

    // The chart becomes a selectable strip; the readout follows the selection.
    const index = page.locator('#index')
    const strip = index.locator('[data-chip="gitpolis"]')
    await strip.scrollIntoViewIfNeeded()
    await strip.click()
    await expect(index.locator('[data-readout-name]')).toHaveText('GitPolis')

    // Opening the active plate routes to its case study.
    await index.locator('[data-readout-link]').click()
    await expect(page).toHaveURL(/\/work\/gitpolis$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('GitPolis')
    await expect(page.getByRole('link', { name: /Back to the index/i })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.getByTestId('snap-transition-canvas')).toHaveCount(0)

    expect(errors).toEqual([])
  })
})

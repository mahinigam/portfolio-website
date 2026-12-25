import { expect, test, type Page } from '@playwright/test'

function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
  })
  return errors
}

test.describe('Ink-drop and stipple system', () => {
  test('renders living physics stipple canvas that animates dots over time and on pointer move', async ({
    page,
  }) => {
    const errors = collectErrors(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/', { waitUntil: 'networkidle' })

    const canvas = page.locator('[data-stipple-field]')
    await expect(canvas).toBeVisible()
    await expect(canvas).toHaveAttribute('aria-hidden', 'true')
    const pointerEvents = await canvas.evaluate((el) => getComputedStyle(el).pointerEvents)
    expect(pointerEvents).toBe('none')

    // Capture an initial canvas frame, sweep the pointer, wait, and confirm pixels changed.
    const before = await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
    await page.mouse.move(720, 450)
    await page.waitForTimeout(250)
    await page.mouse.move(860, 380, { steps: 8 })
    await page.waitForTimeout(250)
    const after = await canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
    expect(after).not.toBe(before)

    // Ensure no frozen static stipple PNG overlays remain on the page.
    const staticCount = await page.locator('img[src*="/stipple/"], image[href*="/stipple/"]').count()
    expect(staticCount).toBe(0)

    expect(errors).toEqual([])
  })

  test('marks all .stipple-layer elements aria-hidden with pointer-events: none', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/', { waitUntil: 'networkidle' })

    const layerAudit = await page.evaluate(() => {
      return Array.from(
        document.querySelectorAll<Element>('.stipple-layer, .stipple-physics-canvas'),
      ).map((el) => ({
        tag: el.tagName.toLowerCase(),
        className: el.getAttribute('class') ?? '',
        ariaHidden:
          el.getAttribute('aria-hidden') === 'true' ||
          el.closest('[aria-hidden="true"]') !== null,
        pointerEvents: getComputedStyle(el).pointerEvents,
      }))
    })

    expect(layerAudit.length).toBeGreaterThanOrEqual(2)
    for (const layer of layerAudit) {
      expect(layer.ariaHidden, `${layer.tag}.${layer.className} should be aria-hidden`).toBe(true)
      expect(
        layer.pointerEvents,
        `${layer.tag}.${layer.className} should have pointer-events: none`,
      ).toBe('none')
    }
  })

  test('triggers ink soak on filter chips and copy button without blocking interactions', async ({
    page,
  }) => {
    const errors = collectErrors(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/', { waitUntil: 'networkidle' })

    await page.evaluate(() => {
      const seen = new Set<string>()
      ;(window as unknown as { __inkSoakSeen: string[] }).__inkSoakSeen = []
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type !== 'attributes' || !(mutation.target instanceof HTMLElement)) continue
          const el = mutation.target
          if (!el.classList.contains('is-soaking')) continue
          const key = el.hasAttribute('data-copy-button')
            ? 'copy'
            : el.getAttribute('data-filter') ?? 'unknown'
          if (!seen.has(key)) {
            seen.add(key)
            ;(window as unknown as { __inkSoakSeen: string[] }).__inkSoakSeen.push(key)
          }
        }
      })
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['class'],
        subtree: true,
      })
    })

    const index = page.locator('#index')
    const filterGroup = index.locator('[data-filter-group]')
    await filterGroup.scrollIntoViewIfNeeded()

    const intelligenceChip = filterGroup.getByRole('button', { name: /Intelligence/ })
    await intelligenceChip.click()

    await expect(intelligenceChip).toHaveAttribute('aria-pressed', 'true')
    await expect(
      index.locator('[data-index-rows]').getByText('GitPolis', { exact: true }),
    ).toBeHidden()
    await expect(
      index.locator('[data-index-rows]').getByText('Breakpoint', { exact: true }),
    ).toBeVisible()

    const chipSoakVars = await intelligenceChip.evaluate((el) => ({
      x: el.style.getPropertyValue('--soak-x'),
      y: el.style.getPropertyValue('--soak-y'),
    }))
    expect(chipSoakVars.x).toMatch(/^\d+(\.\d+)?px$/)
    expect(chipSoakVars.y).toMatch(/^\d+(\.\d+)?px$/)

    const copyButton = page.locator('[data-copy-button]')
    await copyButton.scrollIntoViewIfNeeded()
    await copyButton.click()

    const copySoakVars = await copyButton.evaluate((el) => ({
      x: el.style.getPropertyValue('--soak-x'),
      y: el.style.getPropertyValue('--soak-y'),
    }))
    expect(copySoakVars.x).toMatch(/^\d+(\.\d+)?px$/)
    expect(copySoakVars.y).toMatch(/^\d+(\.\d+)?px$/)

    const soakSeen = await page.evaluate(
      () => (window as unknown as { __inkSoakSeen: string[] }).__inkSoakSeen,
    )
    expect(soakSeen).toContain('ml')
    expect(soakSeen).toContain('copy')

    expect(errors).toEqual([])
  })

  test('stamps [data-ink-stamp] sections as they scroll into view', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/', { waitUntil: 'networkidle' })

    const stamps = page.locator('[data-ink-stamp]')
    const count = await stamps.count()
    expect(count).toBeGreaterThanOrEqual(4)

    for (let i = 0; i < count; i += 1) {
      const stamp = stamps.nth(i)
      await stamp.scrollIntoViewIfNeeded()
      await expect(stamp).toHaveClass(/\bis-stamped\b/)
    }
  })

  test('respects prefers-reduced-motion: reduce', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()

    try {
      await page.goto('/', { waitUntil: 'networkidle' })

      const nibDropAnimation = await page
        .locator('.hero-nib-drop')
        .evaluate((el) => getComputedStyle(el).animationName)
      expect(nibDropAnimation).toBe('none')

      // Living stipple canvas stays mounted and visible under reduced motion.
      const canvasVisible = await page.locator('[data-stipple-field]').isVisible()
      expect(canvasVisible).toBe(true)

      // All [data-ink-stamp] sections start already stamped without scrolling.
      const stampStates = await page
        .locator('[data-ink-stamp]')
        .evaluateAll((els) => els.map((el) => el.classList.contains('is-stamped')))
      expect(stampStates.length).toBeGreaterThanOrEqual(4)
      expect(stampStates.every(Boolean)).toBe(true)
    } finally {
      await context.close()
    }
  })

  test('has no horizontal overflow at desktop (1440x900) and mobile (390x844)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/', { waitUntil: 'networkidle' })
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(desktopOverflow).toBeLessThanOrEqual(0)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/', { waitUntil: 'networkidle' })
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(mobileOverflow).toBeLessThanOrEqual(0)
  })

  test('allows clicking Atlas chart nodes on desktop to pin connections and trigger ink wash', async ({
    page,
  }) => {
    const errors = collectErrors(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/', { waitUntil: 'networkidle' })

    const chart = page.locator('[data-chart]')
    await chart.scrollIntoViewIfNeeded()

    const gitpolisHotspot = chart.locator('[data-hotspot="gitpolis"]')
    await gitpolisHotspot.click()

    // First click pins GitPolis on `/` instead of navigating away.
    await expect(page).toHaveURL(/\/$/)
    await expect(chart.locator('[data-readout-name]')).toHaveText('GitPolis')
    await expect(gitpolisHotspot).toHaveAttribute('aria-pressed', 'true')
    await expect(chart.locator('[data-node="gitpolis"]')).toHaveClass(/\bis-active\b/)
    await expect(chart.locator('[data-node="gitpolis"]')).toHaveClass(/\bis-washing\b/)

    // Connected edges to GitPolis highlight in active vermilion.
    const activeEdges = await chart.locator('.chart-edge.is-active').count()
    expect(activeEdges).toBeGreaterThan(0)

    // Bridge pills show shared-tool links for GitPolis.
    await expect(chart.locator('[data-readout-bridges] [data-bridge-target]').first()).toBeVisible()

    // Switching layout lens updates aria-pressed and data-lens.
    const stackBtn = chart.locator('[data-lens-button="stack"]')
    const domainBtn = chart.locator('[data-lens-button="domain"]')
    await stackBtn.click()
    await expect(chart).toHaveAttribute('data-lens', 'stack')
    await expect(stackBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(domainBtn).toHaveAttribute('aria-pressed', 'false')
    await domainBtn.click()
    await expect(chart).toHaveAttribute('data-lens', 'domain')

    // Moving the pointer off keeps GitPolis pinned.
    await page.mouse.move(10, 10)
    await expect(chart.locator('[data-readout-name]')).toHaveText('GitPolis')

    // Second click on the already-pinned node opens its case study.
    await gitpolisHotspot.click()
    await expect(page).toHaveURL(/\/work\/gitpolis\/?$/)

    expect(errors).toEqual([])
  })

  test('renders data-ink-stamp and .ink-word back link on case study route', async ({ page }) => {
    const errors = collectErrors(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/work/codebase-cartographer', { waitUntil: 'networkidle' })

    const backLinkInkWord = page.locator('a[href="/#index"] .ink-word')
    await expect(backLinkInkWord).toBeVisible()
    await expect(backLinkInkWord).toContainText('Back to the index')

    const stamps = page.locator('[data-ink-stamp]')
    const count = await stamps.count()
    expect(count).toBeGreaterThanOrEqual(1)

    for (let i = 0; i < count; i += 1) {
      await stamps.nth(i).scrollIntoViewIfNeeded()
      await expect(stamps.nth(i)).toHaveClass(/\bis-stamped\b/)
    }

    expect(errors).toEqual([])
  })
})

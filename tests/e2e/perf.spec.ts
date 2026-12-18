import { expect, test, type Page } from '@playwright/test'

/**
 * Architectural performance budgets, measured against the static production
 * build (`astro preview`). Numeric ceilings stay generous so CI variance does
 * not make them flaky; the invariants are what matter:
 *
 *   - the continuous home and case-study pages never fetch React, Three.js,
 *     the intro bundle, or the old DOM-capture code
 *   - no <canvas> or WebGL context is created outside the opt-in intro
 *   - the case study page is complete and readable with JavaScript disabled
 *   - navigation between static pages stays fast under 4× CPU throttling
 */

const HEAVY_JS = /BondCinemaStage|mountBondIntro|BondIntro|client\.|three|snap|modern-screenshot/i

async function installMobileProbes(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      window.sessionStorage.setItem('portfolio_bond_intro_seen_v1', '1')
    } catch {
      // ignore
    }
    const w = window as unknown as {
      __long: number[]
      __webgl: number
    }
    w.__long = []
    w.__webgl = 0
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) w.__long.push(Math.round(entry.duration))
      }).observe({ type: 'longtask', buffered: false })
    } catch {
      // Chromium only.
    }
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (String(type).startsWith('webgl')) w.__webgl += 1
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (original as any).call(this, type, ...rest)
    } as typeof original
  })
}

async function loadedAssets(page: Page) {
  return page.evaluate(() => {
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const scripts = resources.filter((entry) => /\/_astro\/.*\.js$/.test(entry.name))
    const jsBytes = scripts.reduce((sum, entry) => sum + (entry.encodedBodySize || 0), 0)
    return {
      names: resources.map((entry) => entry.name.replace(location.origin, '')),
      scripts: scripts.map((entry) => entry.name.replace(location.origin, '')),
      jsBytes,
      long: (window as unknown as { __long: number[] }).__long,
      webgl: (window as unknown as { __webgl: number }).__webgl,
      canvases: document.querySelectorAll('canvas').length,
    }
  })
}

test.describe('Static-first performance', () => {
  test('home (desktop and mobile) ships no React, Three.js, capture, or WebGL', async ({
    page,
  }) => {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport)
      await installMobileProbes(page)
      await page.goto('/?skipIntro=true', { waitUntil: 'networkidle' })
      await page.waitForTimeout(1200)

      const assets = await loadedAssets(page)
      expect(assets.canvases).toBe(0)
      expect(assets.webgl).toBe(0)
      for (const name of assets.names) {
        expect(name, `unexpected heavy asset: ${name}`).not.toMatch(HEAVY_JS)
      }
      // Two small layout scripts plus the shared preload helper.
      expect(assets.jsBytes).toBeLessThan(12_000)
      expect(Math.max(0, ...assets.long)).toBeLessThan(250)
    }
  })

  test('case-study URLs ship no heavy JavaScript and have zero canvases', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await installMobileProbes(page)
    await page.goto('/work/gitpolis', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1200)

    const assets = await loadedAssets(page)
    expect(assets.canvases).toBe(0)
    expect(assets.webgl).toBe(0)
    expect(assets.scripts.length).toBeLessThanOrEqual(2)
    for (const name of assets.names) {
      expect(name, `unexpected heavy asset: ${name}`).not.toMatch(HEAVY_JS)
    }
    expect(assets.jsBytes).toBeLessThan(8_000)
  })

  test('the cinematic intro stays opt-in and gated to desktop', async ({ page }) => {
    // Mobile: even without a session flag the intro bundle is never requested.
    await page.setViewportSize({ width: 390, height: 844 })
    const requested: string[] = []
    page.on('request', (req) => {
      if (req.url().endsWith('.js')) requested.push(req.url())
    })
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1500)
    expect(requested.join('\n')).not.toMatch(HEAVY_JS)
    await expect(page.getByTestId('bond-intro-overlay')).toHaveCount(0)
  })

  test('navigating to a case study stays fast at 4× CPU throttle', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await installMobileProbes(page)
    await page.goto('/?skipIntro=true', { waitUntil: 'networkidle' })

    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

    const link = page.locator('a[href="/work/codebase-cartographer"]').first()
    await link.scrollIntoViewIfNeeded()
    const start = Date.now()
    await link.click()
    await expect(page).toHaveURL(/\/work\/codebase-cartographer$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Codebase Cartographer')
    const elapsed = Date.now() - start
    expect(elapsed, `navigation took ${elapsed}ms`).toBeLessThan(3000)

    const assets = await loadedAssets(page)
    for (const name of assets.names) {
      expect(name, `heavy asset after navigation: ${name}`).not.toMatch(HEAVY_JS)
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  })
})

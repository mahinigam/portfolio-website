import { expect, test, type Page } from '@playwright/test'

/**
 * Performance budgets for the snap transition, measured against the production
 * build (the Playwright web server runs `vite preview`).
 *
 * The product budgets in the plan target an Apple M-class laptop. CI runs
 * headless Chromium with SwiftShader (software rasterisation), where the
 * full-viewport seam shader is 5–10× slower, so the numeric ceilings are
 * picked per device class. The assertions this file exists for are
 * architectural and hold on every machine:
 *
 *   - the first frame is submitted synchronously on pointerdown (no React gate)
 *   - navigation never waits for the DOM capture on a warm cache
 *   - nothing rasterises the page after the transition settles
 *   - shader programs are compiled once, not per transition
 *
 * Tighten `software` only with measurements from the CI runner, not a laptop.
 */

interface Budget {
  firstFrame: number
  commit: number
  complete: number
  longBefore: number
  longAfter: number
  throttledCommit: number
  throttledComplete: number
  coldCommit: number
}

const GPU_BUDGET: Budget = {
  firstFrame: 16,
  commit: 120,
  complete: 500,
  longBefore: 50,
  longAfter: 20,
  throttledCommit: 200,
  throttledComplete: 700,
  coldCommit: 150,
}

const SOFTWARE_BUDGET: Budget = {
  firstFrame: 16,
  // `complete` is measured from `snap:press` and includes pre-sweep work
  // (commit + 2 rAFs), the 2.5x (1000 ms) sweep wall-clock cap, and up to one
  // slow SwiftShader frame overshoot before `tick` observes `outOfTime`.
  // Calibrated from CI SwiftShader measurements (1896–1938 ms unthrottled,
  // 2167–2197 ms at 4x CPU throttle) with CI variance headroom.
  commit: 400,
  complete: 2200,
  longBefore: 900,
  longAfter: 300,
  throttledCommit: 800,
  throttledComplete: 2500,
  coldCommit: 400,
}

interface SnapRun {
  firstFrame: number | null
  commit: number | null
  sweepStart: number | null
  complete: number | null
  instant: boolean
  compiles: number
  longBefore: number[]
  longAfter: number[]
}

/** Count shader compiles and record long tasks. Must run before `goto`. */
async function installProbes(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as {
      __snapLongTasks: Array<{ d: number; at: number }>
      __snapCompiles: number
    }
    w.__snapLongTasks = []
    w.__snapCompiles = 0

    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          w.__snapLongTasks.push({ d: entry.duration, at: entry.startTime })
        }
      }).observe({ type: 'longtask', buffered: false })
    } catch {
      // Not supported outside Chromium; this spec only runs there.
    }

    const proto = window.WebGL2RenderingContext?.prototype
    if (!proto) return
    const compile = proto.compileShader
    proto.compileShader = function (
      this: WebGL2RenderingContext,
      ...args: Parameters<typeof compile>
    ) {
      w.__snapCompiles += 1
      return compile.apply(this, args)
    }
  })
}

async function detectHardwareGpu(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    if (!gl) return false
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = info
      ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
      : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !/swiftshader|software|llvmpipe|mesa offscreen/i.test(renderer)
  })
}

async function budgetFor(page: Page): Promise<Budget> {
  return (await detectHardwareGpu(page)) ? GPU_BUDGET : SOFTWARE_BUDGET
}

async function getCompileCount(page: Page): Promise<number> {
  return page.evaluate(
    () => (window as unknown as { __snapCompiles?: number }).__snapCompiles ?? 0
  )
}

async function readRun(page: Page): Promise<SnapRun> {
  return page.evaluate(() => {
    const at = (name: string) =>
      performance.getEntriesByName(name, 'mark')[0]?.startTime ?? null
    const press = at('snap:press')
    const rel = (name: string) => {
      const mark = at(name)
      return mark == null || press == null ? null : Math.round(mark - press)
    }
    const settle = at('snap:sweep-end') ?? at('snap:instant')
    const longTasks =
      (window as unknown as { __snapLongTasks?: Array<{ d: number; at: number }> })
        .__snapLongTasks ?? []

    return {
      firstFrame: rel('snap:visible'),
      commit: rel('snap:committed'),
      sweepStart: rel('snap:sweep-start'),
      complete: rel('snap:sweep-end'),
      instant: at('snap:instant') != null,
      compiles:
        (window as unknown as { __snapCompiles?: number }).__snapCompiles ?? 0,
      longBefore:
        press == null || settle == null
          ? []
          : longTasks
              .filter((e) => e.at >= press && e.at <= settle + 60)
              .map((e) => Math.round(e.d)),
      longAfter:
        settle == null
          ? []
          : longTasks
              .filter((e) => e.at > settle + 60)
              .map((e) => Math.round(e.d)),
    }
  })
}

async function waitForWarmCache(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      (window as unknown as { __snapSnapshotReady?: boolean })
        .__snapSnapshotReady === true,
    null,
    { timeout: 20_000 }
  )
}

/**
 * Wait for the run to settle instead of sleeping a guessed duration. Marks are
 * cleared on every press, so this observes the current run only. A machine too
 * slow to finish at all reports a real timeout here rather than a null that
 * looks like a logic bug.
 */
async function waitForSettle(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      performance.getEntriesByName('snap:sweep-end', 'mark').length > 0 ||
      performance.getEntriesByName('snap:instant', 'mark').length > 0,
    null,
    { timeout: 20_000 }
  )
}

/** Observe for two seconds past the settle, where a late re-capture would run. */
async function watchForLateWork(page: Page): Promise<void> {
  await page.waitForTimeout(2000)
}

async function openPortfolio(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 })
  await installProbes(page)
  await page.goto('/?skipIntro=true&perf=1')
  await page.waitForFunction(() => document.body.scrollHeight > 3000)
}

test.describe('SnapTransition performance', () => {
  test('warm cache: paints on pointerdown and navigates without a capture', async ({
    page,
  }) => {
    await openPortfolio(page)
    const budget = await budgetFor(page)

    // Deterministic "warm": the idle capture has landed, so the click path is
    // the fast path rather than a guess about machine speed.
    await waitForWarmCache(page)
    const compilesBefore = await getCompileCount(page)

    await page.getByRole('button', { name: /Open plate/i }).first().click()
    await expect(page).toHaveURL(/#\/work\//)
    await expect(
      page.getByRole('button', { name: /Back to the index/i }).first()
    ).toBeVisible()

    // Settle, then observe for two more seconds: the old implementation fired
    // a full-page re-capture ~600 ms after this point.
    await waitForSettle(page)
    await watchForLateWork(page)
    const run = await readRun(page)

    expect(run.instant, 'warm cache should run the effect').toBe(false)
    expect(run.firstFrame, 'first frame was never submitted').not.toBeNull()
    expect(run.firstFrame!).toBeLessThanOrEqual(budget.firstFrame)
    expect(run.commit, 'navigation waited on work').not.toBeNull()
    expect(run.commit!).toBeLessThanOrEqual(budget.commit)
    expect(run.sweepStart).not.toBeNull()
    expect(run.complete, 'sweep did not finish').not.toBeNull()
    expect(run.complete!).toBeLessThanOrEqual(budget.complete)
    expect(run.compiles, 'programs recompiled for a transition').toBe(
      compilesBefore
    )
    const worstBefore = Math.max(0, ...run.longBefore)
    const worstAfter = Math.max(0, ...run.longAfter)
    expect(
      worstBefore,
      `long task inside the animation window: [${run.longBefore.join(', ')}]`
    ).toBeLessThanOrEqual(budget.longBefore)
    expect(
      worstAfter,
      `work ran after the transition settled: [${run.longAfter.join(', ')}]`
    ).toBeLessThanOrEqual(budget.longAfter)
  })

  test('a second transition reuses the compiled programs', async ({ page }) => {
    await openPortfolio(page)
    await waitForWarmCache(page)

    const plate = page.getByRole('button', { name: /Open plate/i }).first()
    await plate.click()
    await expect(page).toHaveURL(/#\/work\//)
    await expect(
      page.getByRole('button', { name: /Back to the index/i }).first()
    ).toBeVisible()
    await waitForSettle(page)

    const compilesAfterFirst = await getCompileCount(page)
    expect(compilesAfterFirst).toBeGreaterThan(0)

    await page.getByRole('button', { name: /Back to the index/i }).first().click()
    await expect(
      page.getByRole('button', { name: /Open plate/i }).first()
    ).toBeVisible()

    // Dwell on the plate so its pointer-intent capture lands, giving the second
    // open the same warm path as the first.
    await plate.hover()
    await waitForWarmCache(page)

    await plate.click()
    await expect(page).toHaveURL(/#\/work\//)
    await waitForSettle(page)

    const run = await readRun(page)
    expect(run.compiles, 'second transition recompiled shaders').toBe(
      compilesAfterFirst
    )
    expect(run.complete, 'second sweep did not finish').not.toBeNull()
  })

  test('holds the budget at 4x CPU throttle', async ({ page }) => {
    await openPortfolio(page)
    const budget = await budgetFor(page)

    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

    await waitForWarmCache(page)
    await page.getByRole('button', { name: /Open plate/i }).first().click()
    await expect(page).toHaveURL(/#\/work\//, { timeout: 5000 })

    await waitForSettle(page)
    const run = await readRun(page)

    expect(run.firstFrame).not.toBeNull()
    expect(run.firstFrame!).toBeLessThanOrEqual(budget.firstFrame)
    expect(run.commit).not.toBeNull()
    expect(run.commit!).toBeLessThanOrEqual(budget.throttledCommit)
    expect(run.complete).not.toBeNull()
    expect(run.complete!).toBeLessThanOrEqual(budget.throttledComplete)

    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  })

  test('cold click degrades instead of stalling', async ({ page }) => {
    await openPortfolio(page)
    const budget = await budgetFor(page)

    const warm = await page.evaluate(
      () =>
        (window as unknown as { __snapSnapshotReady?: boolean })
          .__snapSnapshotReady === true
    )
    expect(warm, 'precondition: cache should be cold this early').toBe(false)

    await page.getByRole('button', { name: /Open plate/i }).first().click()
    await expect(page).toHaveURL(/#\/work\//, { timeout: 5000 })
    await waitForSettle(page)

    const run = await readRun(page)
    // Either the capture beat the deadline, or we navigated instantly. Both are
    // acceptable; blocking past the budget is not.
    expect(run.instant, 'a cold click should navigate instantly').toBe(true)
    expect(run.commit).not.toBeNull()
    expect(run.commit!).toBeLessThanOrEqual(budget.coldCommit)
    await expect(page.getByTestId('snap-transition-canvas')).toBeHidden()
  })
})

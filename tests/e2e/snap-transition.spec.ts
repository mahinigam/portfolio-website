import { expect, test } from '@playwright/test'

test.describe('SnapTransition', () => {
  test('disintegrates the captured page and unmounts after the full sweep', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?skipIntro=true&perf=1')

    const canvas = page.getByTestId('snap-transition-canvas')
    await expect(canvas).toBeHidden()

    // Let the idle pre-capture land so the click takes the fast path. Without
    // it a cold click is allowed to degrade to an instant navigation.
    await page.waitForFunction(
      () =>
        (window as unknown as { __snapSnapshotReady?: boolean })
          .__snapSnapshotReady === true,
      null,
      { timeout: 20_000 }
    )

    await page.getByRole('button', { name: /Open plate/i }).first().click()

    await expect(canvas).toBeVisible({ timeout: 1000 })
    await expect(canvas).toHaveAttribute('data-snap-snapshot', '1', {
      timeout: 5000,
    })
    await expect(page).toHaveURL(/#\/work\//)
    await expect(page.getByRole('button', { name: /Back to the index/i }).first()).toBeVisible()

    // The sweep must actually run instead of being skipped by a slow frame.
    await page.waitForTimeout(250)
    await expect(canvas).toBeVisible()
    await expect(canvas).toBeHidden({ timeout: 6000 })
  })

  test('opens a project from the scrolled index after the idle pre-capture', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?skipIntro=true&perf=1')

    // Wait for the page to be tall enough before scrolling, otherwise the
    // browser clamps the scroll position and the test measures the hero.
    await page.waitForFunction(() => document.body.scrollHeight > 3000)
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = 'auto'
      document.getElementById('index')?.scrollIntoView({ block: 'start' })
    })
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500)

    // Give the idle pre-capture time to cache the scrolled viewport. Wait for
    // the captured scroll offset itself, so this does not depend on timing.
    await page.waitForFunction(
      () => {
        const w = window as unknown as {
          __snapSnapshotReady?: boolean;
          __snapSnapshotScrollY?: number;
        };
        return w.__snapSnapshotReady === true && (w.__snapSnapshotScrollY ?? 0) > 500;
      },
      null,
      { timeout: 20_000 }
    )

    const canvas = page.getByTestId('snap-transition-canvas')
    await page.locator('#index button[data-snap-chunk]').first().click()

    await expect(canvas).toBeVisible({ timeout: 1000 })
    await expect(canvas).toHaveAttribute('data-snap-snapshot', '1', {
      timeout: 5000,
    })
    await expect(page).toHaveURL(/#\/work\//)
    await expect(
      page.getByRole('button', { name: /Back to the index/i }).first()
    ).toBeVisible()
    await expect(canvas).toBeHidden({ timeout: 6000 })
  })

  test('opens project plate instantaneously with zero canvas when prefers-reduced-motion is reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?skipIntro=true')

    await page.getByRole('button', { name: /Open plate/i }).first().click()

    await expect(page).toHaveURL(/#\/work\//)
    await expect(page.getByRole('button', { name: /Back to the index/i }).first()).toBeVisible()
    await expect(page.getByTestId('snap-transition-canvas')).toBeHidden()
  })
})

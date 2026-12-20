import { expect, test } from '@playwright/test'

function parsePx(value: string): number {
  const trimmed = value.trim()
  if (!trimmed) return 0
  const parsed = Number.parseFloat(trimmed)
  return Number.isFinite(parsed) ? parsed : 0
}

test.describe('Magnetic buttons', () => {
  test('pulls hero CTA toward a fine pointer and settles back to 0px on leave', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/?skipIntro=true', { waitUntil: 'networkidle' })

    const cta = page.locator('[data-magnetic].btn-primary', { hasText: 'Open the index' })
    await expect(cta).toBeVisible()

    const box = await cta.boundingBox()
    expect(box).not.toBeNull()
    if (!box) return

    // Enter near the top-right edge so both X and Y offsets are non-zero.
    const hoverX = box.x + box.width * 0.9
    const hoverY = box.y + box.height * 0.15
    await page.mouse.move(hoverX, hoverY)
    await page.mouse.move(hoverX + 1, hoverY - 1, { steps: 3 })

    await expect
      .poll(async () => {
        const vals = await cta.evaluate((el) => {
          const s = getComputedStyle(el)
          return {
            mx: s.getPropertyValue('--mx'),
            my: s.getPropertyValue('--my'),
            mix: s.getPropertyValue('--mix'),
            miy: s.getPropertyValue('--miy'),
          }
        })
        return Math.abs(parsePx(vals.mx)) > 0.1 && Math.abs(parsePx(vals.my)) > 0.1
      })
      .toBe(true)

    const active = await cta.evaluate((el) => {
      const s = getComputedStyle(el)
      return {
        mx: s.getPropertyValue('--mx'),
        my: s.getPropertyValue('--my'),
        mix: s.getPropertyValue('--mix'),
        miy: s.getPropertyValue('--miy'),
      }
    })

    const mx = parsePx(active.mx)
    const my = parsePx(active.my)
    const mix = parsePx(active.mix)
    const miy = parsePx(active.miy)

    expect(Math.abs(mx)).toBeLessThanOrEqual(7.1)
    expect(Math.abs(my)).toBeLessThanOrEqual(7.1)
    expect(Math.abs(mix)).toBeLessThanOrEqual(2.6)
    expect(Math.abs(miy)).toBeLessThanOrEqual(2.6)
    expect(Math.abs(mix)).toBeGreaterThan(0)
    expect(Math.abs(miy)).toBeGreaterThan(0)

    // Move well away from the button and wait for spring-lerp to settle back to 0px.
    await page.mouse.move(10, 10)
    await expect
      .poll(async () => {
        const vals = await cta.evaluate((el) => {
          const s = getComputedStyle(el)
          return {
            mx: s.getPropertyValue('--mx'),
            my: s.getPropertyValue('--my'),
          }
        })
        return parsePx(vals.mx) === 0 && parsePx(vals.my) === 0
      }, { timeout: 3000 })
      .toBe(true)
  })

  test('stays at 0px when prefers-reduced-motion is reduce', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()

    try {
      await page.goto('/?skipIntro=true', { waitUntil: 'networkidle' })
      const cta = page.locator('[data-magnetic].btn-primary', { hasText: 'Open the index' })
      await expect(cta).toBeVisible()

      const box = await cta.boundingBox()
      expect(box).not.toBeNull()
      if (!box) return

      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.15)
      await page.waitForTimeout(300)

      const vals = await cta.evaluate((el) => {
        const s = getComputedStyle(el)
        return {
          mx: s.getPropertyValue('--mx'),
          my: s.getPropertyValue('--my'),
        }
      })

      expect(parsePx(vals.mx)).toBe(0)
      expect(parsePx(vals.my)).toBe(0)
    } finally {
      await context.close()
    }
  })
})

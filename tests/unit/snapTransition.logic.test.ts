import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_INK_DENSITY,
  MIN_INK_DENSITY,
  computeParticleGrid,
  computeWindVector,
  easeSnapProgress,
  mergeSnapConfig,
  parseHexColor01,
  readSnapUrlOverrides,
  shouldRunSnapAnimation,
} from '../../src/components/snap-transition/snapTransition.logic.ts'
import { DEFAULT_SNAP_TRANSITION_CONFIG } from '../../src/components/snap-transition/snapTransition.config.ts'

test('parseHexColor01 parses 3-digit and 6-digit hex and falls back on invalid input', () => {
  assert.deepEqual(parseHexColor01('#000000'), [0, 0, 0])
  assert.deepEqual(parseHexColor01('#ffffff'), [1, 1, 1])

  const teal = parseHexColor01(' #073736 ')
  assert.ok(Math.abs(teal[0] - 0x07 / 255) < 1e-6)
  assert.ok(Math.abs(teal[1] - 0x37 / 255) < 1e-6)
  assert.ok(Math.abs(teal[2] - 0x36 / 255) < 1e-6)

  const shortHex = parseHexColor01('#0f8')
  assert.equal(shortHex[0], 0)
  assert.equal(shortHex[1], 1)
  assert.ok(Math.abs(shortHex[2] - 0x88 / 255) < 1e-6)

  assert.deepEqual(parseHexColor01('not-a-hex', [0.1, 0.2, 0.3]), [0.1, 0.2, 0.3])
})

test('computeWindVector returns normalized unit vectors for both directions', () => {
  const ltr = computeWindVector('left-to-right', 16)
  assert.ok(ltr.x > 0)
  assert.ok(ltr.y > 0)
  assert.ok(Math.abs(Math.hypot(ltr.x, ltr.y) - 1) < 1e-6)

  const rtl = computeWindVector('right-to-left', 16)
  assert.ok(rtl.x < 0)
  assert.ok(Math.abs(rtl.x + ltr.x) < 1e-6)
  assert.ok(Math.abs(rtl.y - ltr.y) < 1e-6)
  assert.ok(Math.abs(Math.hypot(rtl.x, rtl.y) - 1) < 1e-6)
})

test('computeParticleGrid scales grid density across mobile, tablet, and desktop viewports', () => {
  const base = { desktopParticleCols: 120, desktopParticleRows: 72 }

  const mobile = computeParticleGrid(390, base)
  assert.equal(mobile.cols, 70)
  assert.equal(mobile.rows, 42)
  assert.equal(mobile.total, 70 * 42)

  const tablet = computeParticleGrid(768, base)
  assert.equal(tablet.cols, 94)
  assert.equal(tablet.rows, 56)
  assert.equal(tablet.total, 94 * 56)

  const desktop = computeParticleGrid(1440, base)
  assert.equal(desktop.cols, 120)
  assert.equal(desktop.rows, 72)
  assert.equal(desktop.total, 120 * 72)

  const tiny = computeParticleGrid(100, { desktopParticleCols: 10, desktopParticleRows: 10 })
  assert.equal(tiny.cols, 36)
  assert.equal(tiny.rows, 24)
})

test('shouldRunSnapAnimation respects prefers-reduced-motion', () => {
  assert.equal(shouldRunSnapAnimation(false), true)
  assert.equal(shouldRunSnapAnimation(true), false)
})

test('easeSnapProgress clamps to [0, 1] and eases out monotonically', () => {
  assert.equal(easeSnapProgress(-0.5), 0)
  assert.equal(easeSnapProgress(0), 0)
  assert.equal(easeSnapProgress(1), 1)
  assert.equal(easeSnapProgress(1.5), 1)

  const quarter = easeSnapProgress(0.25)
  const half = easeSnapProgress(0.5)
  const threeQuarters = easeSnapProgress(0.75)
  assert.ok(quarter > 0.25 && quarter < half)
  assert.ok(half > 0.5 && half < threeQuarters)
  assert.ok(threeQuarters < 1)
})

test('mergeSnapConfig keeps the authored ink density by default', () => {
  assert.equal(mergeSnapConfig().inkDensity, DEFAULT_SNAP_TRANSITION_CONFIG.inkDensity)
})

test('mergeSnapConfig clamps ink density into a usable range', () => {
  assert.equal(mergeSnapConfig({ inkDensity: 12 }).inkDensity, MAX_INK_DENSITY)
  assert.equal(mergeSnapConfig({ inkDensity: 0.01 }).inkDensity, MIN_INK_DENSITY)
  assert.equal(mergeSnapConfig({ inkDensity: Number.NaN }).inkDensity, DEFAULT_SNAP_TRANSITION_CONFIG.inkDensity)
  assert.equal(mergeSnapConfig({ inkDensity: 1.4 }).inkDensity, 1.4)
})

test('readSnapUrlOverrides accepts only a positive finite ink value', () => {
  assert.deepEqual(readSnapUrlOverrides(''), {})
  assert.deepEqual(readSnapUrlOverrides('?skipIntro=true'), {})
  assert.deepEqual(readSnapUrlOverrides('?ink=1.5'), { inkDensity: 1.5 })
  assert.deepEqual(readSnapUrlOverrides('?ink=0'), {})
  assert.deepEqual(readSnapUrlOverrides('?ink=nope'), {})
  assert.deepEqual(readSnapUrlOverrides('?ink=99'), { inkDensity: MAX_INK_DENSITY })
})

test('default transition timing stays inside the interaction budget', () => {
  const config = mergeSnapConfig()
  assert.ok(config.minIgnitionMs <= 90)
  assert.ok(config.durationMs <= 460)
  assert.ok(config.minIgnitionMs + config.durationMs <= 540)
})

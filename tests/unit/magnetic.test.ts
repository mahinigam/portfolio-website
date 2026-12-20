import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAGNETIC_DEFAULTS,
  clamp,
  computeMagneticTarget,
  stepMagneticValue,
} from '../../src/scripts/magnetic.ts'

test('MAGNETIC_DEFAULTS matches the approved spec', () => {
  assert.deepEqual(MAGNETIC_DEFAULTS, {
    maxOuterPx: 7,
    maxInnerPx: 2.5,
    enterLerp: 0.16,
    leaveLerp: 0.12,
    settleEpsilon: 0.05,
  })
})

test('clamp constrains values to [min, max]', () => {
  assert.equal(clamp(0.5, -1, 1), 0.5)
  assert.equal(clamp(-2, -1, 1), -1)
  assert.equal(clamp(3.5, -1, 1), 1)
  assert.equal(clamp(-1, -1, 1), -1)
  assert.equal(clamp(1, -1, 1), 1)
})

test('computeMagneticTarget returns zero at element center', () => {
  const rect = { left: 100, top: 200, width: 120, height: 40 }
  assert.deepEqual(computeMagneticTarget(160, 220, rect, MAGNETIC_DEFAULTS.maxOuterPx), { x: 0, y: 0 })
})

test('computeMagneticTarget maps corners to +/- maxOffset', () => {
  const rect = { left: 100, top: 200, width: 120, height: 40 }
  assert.deepEqual(computeMagneticTarget(100, 200, rect, MAGNETIC_DEFAULTS.maxOuterPx), { x: -7, y: -7 })
  assert.deepEqual(computeMagneticTarget(220, 240, rect, MAGNETIC_DEFAULTS.maxOuterPx), { x: 7, y: 7 })
  assert.deepEqual(computeMagneticTarget(220, 200, rect, MAGNETIC_DEFAULTS.maxInnerPx), { x: 2.5, y: -2.5 })
  assert.deepEqual(computeMagneticTarget(100, 240, rect, MAGNETIC_DEFAULTS.maxInnerPx), { x: -2.5, y: 2.5 })
})

test('computeMagneticTarget clamps pointers outside rect bounds', () => {
  const rect = { left: 100, top: 200, width: 120, height: 40 }
  assert.deepEqual(computeMagneticTarget(500, -50, rect, MAGNETIC_DEFAULTS.maxOuterPx), { x: 7, y: -7 })
  assert.deepEqual(computeMagneticTarget(-100, 900, rect, MAGNETIC_DEFAULTS.maxInnerPx), { x: -2.5, y: 2.5 })
})

test('computeMagneticTarget returns zero for zero-dimension rects', () => {
  assert.deepEqual(computeMagneticTarget(50, 50, { left: 10, top: 20, width: 0, height: 40 }, 7), { x: 0, y: 0 })
  assert.deepEqual(computeMagneticTarget(50, 50, { left: 10, top: 20, width: 100, height: 0 }, 7), { x: 0, y: 0 })
  assert.deepEqual(computeMagneticTarget(50, 50, { left: 10, top: 20, width: 0, height: 0 }, 7), { x: 0, y: 0 })
})

test('stepMagneticValue lerps toward positive and negative targets', () => {
  const pos = stepMagneticValue(0, 7, MAGNETIC_DEFAULTS.enterLerp)
  assert.ok(pos > 0 && pos < 7)
  assert.ok(Math.abs(pos - 1.12) < 1e-9)

  const neg = stepMagneticValue(0, -7, MAGNETIC_DEFAULTS.enterLerp)
  assert.ok(neg < 0 && neg > -7)
  assert.ok(Math.abs(neg + 1.12) < 1e-9)

  const returning = stepMagneticValue(4, 0, MAGNETIC_DEFAULTS.leaveLerp)
  assert.ok(returning > 0 && returning < 4)
  assert.ok(Math.abs(returning - 3.52) < 1e-9)
})

test('stepMagneticValue snaps to target within epsilon', () => {
  assert.equal(stepMagneticValue(0.04, 0, MAGNETIC_DEFAULTS.leaveLerp, 0.05), 0)
  assert.equal(stepMagneticValue(-0.04, 0, MAGNETIC_DEFAULTS.leaveLerp, 0.05), 0)
  assert.equal(stepMagneticValue(6.96, 7, MAGNETIC_DEFAULTS.enterLerp, 0.05), 7)
  assert.equal(stepMagneticValue(-6.96, -7, MAGNETIC_DEFAULTS.enterLerp, 0.05), -7)
})

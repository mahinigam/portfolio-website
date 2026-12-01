import test from 'node:test'
import assert from 'node:assert/strict'
import { createParticleMask } from '../../src/components/particleMask.ts'

test('creates a deterministic mask with the requested viewport and particle count', () => {
  const first = createParticleMask(320, 640, 12, 42)
  const second = createParticleMask(320, 640, 12, 42)

  assert.equal(first, second)
  assert.match(first, /^url\("data:image\/svg\+xml,/)

  const svg = decodeURIComponent(first.slice('url("data:image/svg+xml,'.length, -2))
  assert.match(svg, /width="320" height="640" viewBox="0 0 320 640"/)
  assert.equal((svg.match(/<circle /g) ?? []).length, 12)
})

test('rejects invalid mask dimensions and particle counts', () => {
  assert.throws(() => createParticleMask(0, 100), RangeError)
  assert.throws(() => createParticleMask(100, Number.NaN), RangeError)
  assert.throws(() => createParticleMask(100, 100, -1), RangeError)
  assert.throws(() => createParticleMask(100, 100, 10, Number.NaN), RangeError)
  assert.throws(() => createParticleMask(100, 100, 1_001), RangeError)
})

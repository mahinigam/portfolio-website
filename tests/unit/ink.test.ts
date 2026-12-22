import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { computeSoakOrigin } from '../../src/scripts/ink.ts'

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const STIPPLE_FILES = [
  'celestial-sphere.png',
  'hero-engraving.png',
  'work-vignette.png',
  'atlas-halos.png',
  'footer-horizon.png',
  'paper-stipple.png',
  'section-wash.png',
] as const
const MAX_COMBINED_BYTES = 360 * 1024

test('computeSoakOrigin returns exact coordinates inside rect', () => {
  const rect = { left: 100, top: 200, width: 160, height: 48 }
  assert.deepEqual(computeSoakOrigin(142, 215, rect), { x: 42, y: 15 })
  assert.deepEqual(computeSoakOrigin(260, 248, rect), { x: 160, y: 48 })
})

test('computeSoakOrigin clamps coordinates outside rect', () => {
  const rect = { left: 100, top: 200, width: 160, height: 48 }
  assert.deepEqual(computeSoakOrigin(50, 120, rect), { x: 0, y: 0 })
  assert.deepEqual(computeSoakOrigin(400, 350, rect), { x: 160, y: 48 })
  assert.deepEqual(computeSoakOrigin(125, -10, rect), { x: 25, y: 0 })
  assert.deepEqual(computeSoakOrigin(500, 210, rect), { x: 160, y: 10 })
})

test('computeSoakOrigin falls back to center for zero/absent coordinates', () => {
  const rect = { left: 100, top: 200, width: 160, height: 48 }
  assert.deepEqual(computeSoakOrigin(0, 0, rect), { x: 80, y: 24 })
})

test('public/stipple contains all 7 valid PNGs within 360 KiB combined', () => {
  const stippleDir = resolve(process.cwd(), 'public/stipple')
  let totalBytes = 0

  for (const filename of STIPPLE_FILES) {
    const filePath = resolve(stippleDir, filename)
    assert.ok(existsSync(filePath), `missing stipple asset: ${filename}`)

    const stat = statSync(filePath)
    totalBytes += stat.size

    const header = readFileSync(filePath).subarray(0, 8)
    assert.ok(header.equals(PNG_MAGIC), `invalid PNG magic bytes for ${filename}`)
  }

  assert.ok(
    totalBytes <= MAX_COMBINED_BYTES,
    `expected combined stipple size <= ${MAX_COMBINED_BYTES} bytes, got ${totalBytes}`,
  )
})

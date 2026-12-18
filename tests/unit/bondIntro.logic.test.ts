import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeExitZoomRadius,
  computeMusicFade,
  evaluateIntroGate,
  mergeBondConfig,
  parseHexToRgb01,
  shouldSkipFromQuery,
} from '../../src/components/bond-intro/bondIntro.logic.ts'

test('mergeBondConfig returns cloned defaults and deep-merges partial overrides', () => {
  const defaults = mergeBondConfig()
  defaults.theme.centerBg = '#000000'
  const freshDefaults = mergeBondConfig()
  assert.notEqual(freshDefaults.theme.centerBg, '#000000')

  const merged = mergeBondConfig({
    theme: { centerAccent: '#ff5500' },
    branding: { designation: '' },
    timing: { speedMultiplier: 1.25 },
    enableAudio: false,
  })

  assert.equal(merged.theme.centerAccent, '#ff5500')
  assert.equal(merged.theme.centerBg, freshDefaults.theme.centerBg)
  assert.equal(merged.theme.centerText, freshDefaults.theme.centerText)
  assert.equal(merged.branding.monogram, freshDefaults.branding.monogram)
  assert.equal(merged.branding.title, freshDefaults.branding.title)
  assert.equal(merged.branding.designation, '')
  assert.equal(merged.timing.speedMultiplier, 1.25)
  assert.equal(merged.timing.zoomDurationSec, freshDefaults.timing.zoomDurationSec)
  assert.equal(merged.enableAudio, false)
  assert.equal(merged.playOncePerSession, freshDefaults.playOncePerSession)
})

test('evaluateIntroGate enforces replay, reduced motion, query bypass, and session gate', () => {
  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: false,
        searchQuery: '',
        hasSeenInSession: false,
      },
      { playOncePerSession: true },
    ),
    { shouldPlay: true, reason: 'play' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: true,
        searchQuery: '?skipIntro=true',
        hasSeenInSession: true,
        forceReplay: true,
      },
      { playOncePerSession: true },
    ),
    { shouldPlay: true, reason: 'forced_replay' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: true,
        searchQuery: '',
        hasSeenInSession: false,
      },
      { playOncePerSession: true },
    ),
    { shouldPlay: false, reason: 'reduced_motion' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: false,
        searchQuery: '?skipIntro=true',
        hasSeenInSession: false,
      },
      { playOncePerSession: true },
    ),
    { shouldPlay: false, reason: 'query_bypass' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: false,
        searchQuery: '',
        hasSeenInSession: true,
      },
      { playOncePerSession: true },
    ),
    { shouldPlay: false, reason: 'already_seen_in_session' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: false,
        searchQuery: '',
        hasSeenInSession: true,
      },
      { playOncePerSession: false },
    ),
    { shouldPlay: true, reason: 'play' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: false,
        searchQuery: '',
        hasSeenInSession: false,
        isMobile: true,
      },
      { playOncePerSession: true, disableOnMobile: true },
    ),
    { shouldPlay: false, reason: 'mobile_device' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: false,
        searchQuery: '',
        hasSeenInSession: false,
        isMobile: true,
      },
      { playOncePerSession: true, disableOnMobile: false },
    ),
    { shouldPlay: true, reason: 'play' },
  )

  assert.deepEqual(
    evaluateIntroGate(
      {
        prefersReducedMotion: false,
        searchQuery: '',
        hasSeenInSession: false,
        isMobile: true,
        forceReplay: true,
      },
      { playOncePerSession: true, disableOnMobile: true },
    ),
    { shouldPlay: true, reason: 'forced_replay' },
  )
})

test('shouldSkipFromQuery detects skipIntro and noIntro flags', () => {
  assert.equal(shouldSkipFromQuery(''), false)
  assert.equal(shouldSkipFromQuery('?mode=atlas'), false)
  assert.equal(shouldSkipFromQuery('?skipIntro=0'), false)
  assert.equal(shouldSkipFromQuery('?skipIntro=false'), false)

  assert.equal(shouldSkipFromQuery('?skipIntro=true'), true)
  assert.equal(shouldSkipFromQuery('?skipIntro=1'), true)
  assert.equal(shouldSkipFromQuery('?skipIntro'), true)
  assert.equal(shouldSkipFromQuery('?noIntro=true'), true)
  assert.equal(shouldSkipFromQuery('?noIntro=1'), true)
  assert.equal(shouldSkipFromQuery('?mode=atlas&skipIntro=true'), true)
})

test('parseHexToRgb01 parses 3-digit and 6-digit hex colors and rejects invalid values', () => {
  assert.deepEqual(parseHexToRgb01('#000000'), [0, 0, 0])
  assert.deepEqual(parseHexToRgb01('#ffffff'), [1, 1, 1])

  const crimson = parseHexToRgb01(' #ff0080 ')
  assert.ok(crimson !== null)
  assert.equal(crimson[0], 1)
  assert.equal(crimson[1], 0)
  assert.ok(Math.abs(crimson[2] - 128 / 255) < 1e-6)

  const shortHex = parseHexToRgb01('#0f8')
  assert.ok(shortHex !== null)
  assert.equal(shortHex[0], 0)
  assert.equal(shortHex[1], 1)
  assert.ok(Math.abs(shortHex[2] - 0x88 / 255) < 1e-6)

  assert.equal(parseHexToRgb01('var(--color-accent)'), null)
  assert.equal(parseHexToRgb01('#12345'), null)
  assert.equal(parseHexToRgb01('#gggggg'), null)
  assert.equal(parseHexToRgb01(''), null)
})

test('computeMusicFade stays full before the window and dives quadratically inside it', () => {
  // Full volume everywhere before the fade window starts.
  assert.equal(computeMusicFade(0, 13.0, 2.7), 1)
  assert.equal(computeMusicFade(10.3, 13.0, 2.7), 1)

  // Start of window is seamless, midpoint is already well below half.
  assert.equal(computeMusicFade(10.3, 13.0, 2.7), 1)
  const mid = computeMusicFade(10.3 + 1.35, 13.0, 2.7)
  assert.ok(Math.abs(mid - 0.25) < 1e-6)

  // Silent at (and past) the end of the track.
  assert.ok(computeMusicFade(13.0, 13.0, 2.7) < 1e-9)
  assert.equal(computeMusicFade(20, 13.0, 2.7), 0)

  // Invalid fade window falls back to the default 2.7s window.
  assert.equal(computeMusicFade(5, 13.0, Number.NaN), 1)
  assert.ok(computeMusicFade(13.0, 13.0, Number.NaN) < 1e-9)

  // fadeOutSec = 0 disables the fade entirely.
  assert.equal(computeMusicFade(13.0, 13.0, 0), 1)

  // Missing/unknown duration uses the fallback track length.
  assert.equal(computeMusicFade(0, Number.NaN, 2.7), 1)
  assert.equal(computeMusicFade(12.6, Number.NaN, 2.7) < 0.1, true)
})

test('computeMusicFade crushes the final half-second to near-silence', () => {
  const end = 13.0
  const at = (secLeft: number) => computeMusicFade(end - secLeft, end, 2.7)

  // Normal fade until the 0.5s tail, then a fast dive toward silence.
  assert.ok(at(0.7) < 0.07)
  assert.ok(at(0.6) < 0.05)
  assert.ok(at(0.5) < 0.04)
  assert.ok(at(0.3) < 0.004)
  assert.ok(at(0.1) < 1e-4)
  assert.ok(at(0.01) < 1e-6)

  // Monotonic: every later sample is quieter than the one before it.
  for (let left = 0.7; left > 0.02; left -= 0.05) {
    assert.ok(at(left - 0.05) <= at(left))
  }

  // A zero silent tail disables only the extra crush, keeping the base curve.
  const noTail = computeMusicFade(end - 0.3, end, 2.7, 0)
  assert.ok(Math.abs(noTail - (0.3 / 2.7) ** 2) < 1e-6)

  // A tail longer than the whole window is clamped to the fade window.
  assert.ok(computeMusicFade(end - 0.4, end, 0.8, 5) <= 1)
})

test('computeExitZoomRadius clears all viewport corners across aspect ratios', () => {
  const squareRadius = computeExitZoomRadius(1000, 1000)
  assert.ok(Math.abs(squareRadius - Math.SQRT1_2 * 1.18) < 1e-6)

  const wideRadius = computeExitZoomRadius(1920, 1080)
  const wideCorner = Math.hypot(960, 540) / 1080
  assert.ok(wideRadius > wideCorner)

  const tallRadius = computeExitZoomRadius(390, 844)
  const tallCorner = Math.hypot(195, 422) / 390
  assert.ok(tallRadius > tallCorner)

  const clamped = computeExitZoomRadius(0, -100)
  assert.ok(Number.isFinite(clamped) && clamped > 0)
})

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMaxCornerDistance,
  evaluateRevealHandoff,
  REVEAL_HANDOFF_BEATS,
} from '../../src/components/bond-intro/cinema/revealHandoff.ts';
import { SEQUENCE_BEATS, TOTAL_DURATION } from '../../src/components/bond-intro/cinema/timeline.ts';

test('reveal handoff stays dormant before DISSOLVE_START and keeps code flowing continuously', () => {
  const before = evaluateRevealHandoff(10.0);
  const atFreeze = evaluateRevealHandoff(SEQUENCE_BEATS.IRIS_DROP_START);
  const justBeforeReveal = evaluateRevealHandoff(REVEAL_HANDOFF_BEATS.START - 0.01);

  assert.equal(before.active, false);
  assert.equal(before.progress, 0);
  assert.equal(before.underlayOpacity, 1);
  assert.equal(before.irisClearFraction, 0);
  assert.equal(before.letterboxRetract, 0);
  assert.equal(before.curtainAlpha, 1);
  assert.equal(before.releasePointerEvents, false);

  // Geometry stays clamped at IRIS_DROP_START while codeFlowTime keeps advancing smoothly!
  assert.equal(atFreeze.geometryTime, SEQUENCE_BEATS.IRIS_DROP_START);
  assert.equal(justBeforeReveal.geometryTime, SEQUENCE_BEATS.IRIS_DROP_START);
  assert.ok(
    justBeforeReveal.codeFlowTime > atFreeze.codeFlowTime,
    'Code columns must keep drifting instead of freezing before the handoff'
  );
});

test('reveal handoff expands iris, retracts letterbox bars, warms crimson, and clears cleanly before TOTAL_DURATION', () => {
  const start = evaluateRevealHandoff(REVEAL_HANDOFF_BEATS.START);
  const early = evaluateRevealHandoff(REVEAL_HANDOFF_BEATS.START + 0.35);
  const mid = evaluateRevealHandoff(
    (REVEAL_HANDOFF_BEATS.START + REVEAL_HANDOFF_BEATS.END) * 0.5
  );
  const late = evaluateRevealHandoff(REVEAL_HANDOFF_BEATS.END - 0.15);
  const done = evaluateRevealHandoff(REVEAL_HANDOFF_BEATS.END);
  const atTrackEnd = evaluateRevealHandoff(TOTAL_DURATION);

  // C1 smooth start at handoff onset (no harsh visual snap at t = 10.5s)
  assert.equal(start.active, true);
  assert.equal(start.progress, 0);
  assert.equal(start.underlayOpacity, 1);
  assert.equal(start.irisClearFraction, 0);
  assert.equal(start.letterboxRetract, 0);
  assert.equal(start.curtainAlpha, 1);

  // Code keeps drifting forward monotonically throughout the dissolve
  assert.ok(early.codeFlowTime > start.codeFlowTime);
  assert.ok(mid.codeFlowTime > early.codeFlowTime);
  assert.ok(late.codeFlowTime > mid.codeFlowTime);

  // Underlay fades out while dollying gently forward
  assert.ok(early.underlayOpacity < 1 && early.underlayOpacity > 0);
  assert.ok(early.barrelDollyScale > 1 && early.barrelDollyScale <= 1.18);
  assert.equal(mid.underlayOpacity, 0);

  // Optical iris expands monotonically and peaks warm rim halo mid-transition
  assert.ok(mid.irisClearFraction > 0.45 && mid.irisClearFraction < 1.25);
  assert.ok(mid.rimHaloIntensity > 0.5, 'Warm rim halo should illuminate the expanding iris edge');
  assert.ok(mid.chromaticWarmth > 0.6, 'Crimson curtain warms toward portfolio vermilion');
  assert.ok(mid.letterboxRetract > 0.8, 'Letterbox bars retract smoothly off-screen');
  assert.equal(mid.releasePointerEvents, true, 'Pointer events release mid-handoff for responsiveness');

  // Complete clearance before audio track ends
  assert.ok(REVEAL_HANDOFF_BEATS.END < TOTAL_DURATION);
  assert.equal(done.complete, true);
  assert.equal(done.curtainAlpha, 0);
  assert.equal(done.rimHaloIntensity, 0);
  assert.equal(done.letterboxRetract, 1);
  assert.ok(done.irisClearFraction > 1.3, 'Iris clears well beyond all 4 viewport corners');
  assert.equal(atTrackEnd.complete, true);
  assert.equal(atTrackEnd.curtainAlpha, 0);
});

test('computeMaxCornerDistance covers farthest corner for desktop and mobile aspect ratios', () => {
  const desktopDist = computeMaxCornerDistance(1440, 900, 720, 900 * 0.465);
  const expectedDesktop = Math.hypot(720, 900 * 0.535);
  assert.ok(Math.abs(desktopDist - expectedDesktop) < 1e-6);

  const mobileDist = computeMaxCornerDistance(390, 844, 195, 844 * 0.465);
  const expectedMobile = Math.hypot(195, 844 * 0.535);
  assert.ok(Math.abs(mobileDist - expectedMobile) < 1e-6);
});

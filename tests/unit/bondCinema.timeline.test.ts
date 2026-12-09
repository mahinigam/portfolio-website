import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateTimeline,
  getPhaseAtTime,
  SEQUENCE_BEATS,
  TOTAL_DURATION,
} from '../../src/components/bond-intro/cinema/timeline.ts';

test('timeline transitions through all Daniel Craig sequence phases within exact 13s total duration', () => {
  assert.equal(TOTAL_DURATION, 13.0, 'Total sequence duration must be exactly 13.0 seconds');
  assert.equal(getPhaseAtTime(0.8), 'dots');
  assert.equal(getPhaseAtTime(SEQUENCE_BEATS.TRACK_START + 1.2), 'barrel_track');
  assert.equal(getPhaseAtTime(SEQUENCE_BEATS.TURN_START + 0.35), 'turn_aim');
  assert.equal(getPhaseAtTime(SEQUENCE_BEATS.GUNSHOT_TIME + 0.05), 'gunshot');
  assert.equal(getPhaseAtTime(SEQUENCE_BEATS.CODE_FLOW_START + 0.85), 'code_flow');
  assert.equal(getPhaseAtTime(SEQUENCE_BEATS.IRIS_DROP_START + 0.8), 'iris_drop');
  assert.equal(getPhaseAtTime(SEQUENCE_BEATS.FINALE_START + 0.3), 'finale');
});

test('opening dots march progressively left-to-right like the Bond movies until reaching the right edge where the walk begins', () => {
  const earlyDots = evaluateTimeline(0.65);
  const midDots = evaluateTimeline(1.96);
  const rightEdgeDots = evaluateTimeline(2.9);

  assert.equal(earlyDots.dots.length, 2, 'Only first 2 dots should have appeared early (right side stays black)');
  assert.ok(midDots.dots.length >= 4 && midDots.dots.length <= 5, 'Dots march progressively from left without pre-populating right edge');
  assert.ok(
    midDots.dots.every((d) => d.xNorm < 0.72),
    'Far right stays pure black until the marching bright dot arrives'
  );
  assert.equal(midDots.barrelOpacity, 0, 'Barrel stays hidden until focus reaches the right edge');

  const sharpEarly = earlyDots.dots.find((d) => d.focusAmount > 0.72);
  const sharpMid = midDots.dots.filter((d) => d.focusAmount > 0.72);
  const blurryMid = midDots.dots.filter((d) => d.focusAmount < 0.35);
  const sharpRight = rightEdgeDots.dots.find((d) => d.focusAmount > 0.8);

  assert.ok(sharpEarly, 'Early leading dot should be in sharp focus');
  assert.equal(sharpMid.length, 1, 'Strictly one leading dot should be in sharp focus at a time');
  assert.ok(blurryMid.length >= 2, 'Trailing dots behind leader must soften into out-of-focus bokeh');
  assert.ok(
    blurryMid.every((d) => d.opacity < 0.45),
    'Out-of-focus trailing dots must stay subtly less visible than the bright focal dot'
  );
  assert.ok(
    sharpMid[0].xNorm > sharpEarly.xNorm,
    `Bright sharp focus must move forward rightward (${sharpEarly.xNorm} -> ${sharpMid[0].xNorm})`
  );
  assert.ok(
    sharpRight && sharpRight.xNorm > 0.8 && sharpRight.isLead,
    'Bright sharp lead dot must arrive at the right edge before opening the walk'
  );

  const revealed = evaluateTimeline(SEQUENCE_BEATS.BARREL_REVEAL_END + 0.25);
  assert.equal(revealed.dots.length, 0, 'Dots clear once barrel is fully revealed');
  assert.ok(revealed.barrelOpacity > 0.95, '3D barrel should be fully opaque during tracking');
  assert.ok(revealed.apertureRadiusH > 0.25, 'Aperture opens to full cinema radius');
});

test('barrel opens from the right edge of screen, walks steadily to dead center, and stops immediately to turn and shoot', () => {
  const startTrack = evaluateTimeline(SEQUENCE_BEATS.TRACK_START + 0.05);
  const midTrack = evaluateTimeline((SEQUENCE_BEATS.TRACK_START + SEQUENCE_BEATS.TRACK_END) * 0.5);
  const nearEndTrack = evaluateTimeline(SEQUENCE_BEATS.TRACK_END - 0.5);
  const atCenter = evaluateTimeline(SEQUENCE_BEATS.TURN_START);
  const earlyTurn = evaluateTimeline(SEQUENCE_BEATS.TURN_START + 0.14);

  assert.ok(
    startTrack.apertureX > 0.82,
    `Barrel aperture must pop open from right edge (got ${startTrack.apertureX})`
  );
  assert.ok(midTrack.apertureX < startTrack.apertureX, 'Barrel pans leftward');
  assert.ok(
    nearEndTrack.apertureX > 0.53,
    `Man must still be approaching center 0.5s before turn instead of walking in place at center (got ${nearEndTrack.apertureX})`
  );
  assert.ok(
    Math.abs(atCenter.apertureX - 0.5) < 0.005,
    `Barrel centers cleanly at 0.5 right at TURN_START (got ${atCenter.apertureX})`
  );
  assert.ok(startTrack.walkIntensity > 0.65, 'Subject walks smoothly during tracking');
  assert.equal(atCenter.walkIntensity, 0, 'Subject stops walking immediately upon reaching center');
  assert.ok(earlyTurn.turnAimProgress > 0.04, 'Turn initiates immediately upon stopping at center');
});

test('gunshot triggers muzzle flash, recoil, and camera trauma then decays', () => {
  const preShot = evaluateTimeline(SEQUENCE_BEATS.GUNSHOT_TIME - 0.05);
  const atShot = evaluateTimeline(SEQUENCE_BEATS.GUNSHOT_TIME + 0.01);
  const postShot = evaluateTimeline(SEQUENCE_BEATS.GUNSHOT_TIME + 0.6);

  assert.equal(preShot.muzzleFlash, 0);
  assert.ok(atShot.muzzleFlash > 0.75, 'Muzzle flash peaks right at gunshot');
  assert.ok(atShot.barrelFlashBoost > 0.85, 'Barrel grooves flash bright on gunshot');
  assert.ok(Math.abs(atShot.shakeX) + Math.abs(atShot.shakeY) > 0.005, 'Camera recoil shake triggers');
  assert.ok(postShot.muzzleFlash < 0.01, 'Muzzle flash decays sharply');
});

test('code curtain floods smoothly from top to bottom over exactly 2.0 seconds', () => {
  const codeFlowDuration = SEQUENCE_BEATS.CODE_FLOW_FULL - SEQUENCE_BEATS.CODE_FLOW_START;
  assert.ok(
    Math.abs(codeFlowDuration - 2.0) < 0.001,
    `Code flow duration must be exactly 2.0s (got ${codeFlowDuration.toFixed(2)}s)`
  );

  const beforeCode = evaluateTimeline(SEQUENCE_BEATS.CODE_FLOW_START - 0.1);
  const midCode = evaluateTimeline((SEQUENCE_BEATS.CODE_FLOW_START + SEQUENCE_BEATS.CODE_FLOW_FULL) * 0.5);
  const fullCode = evaluateTimeline(SEQUENCE_BEATS.CODE_FLOW_FULL + 0.1);
  const collapsed = evaluateTimeline(TOTAL_DURATION);

  assert.equal(beforeCode.codeFlowProgress, 0);
  assert.ok(
    midCode.codeFlowProgress > 0.35 && midCode.codeFlowProgress < 0.55,
    `Midway through code flow, curtain should be smoothly crossing mid-screen (got ${midCode.codeFlowProgress.toFixed(2)})`
  );
  assert.equal(fullCode.codeFlowProgress, 1);
  assert.ok(collapsed.apertureY > 0.65, 'Aperture drops downward during finale');
  assert.equal(collapsed.irisScale, 0, 'Iris collapses cleanly to pinpoint');
});

test('integrated ending freezes before the iris drop and cross-dissolves at 10.5s', () => {
  assert.equal(
    SEQUENCE_BEATS.DISSOLVE_START,
    10.5,
    'The integrated intro hands off to the site at 10.5s'
  );

  // This is the exact frame the stage freezes on before the cross-dissolve:
  // the code curtain is fully flooded, the aperture is still centered and open.
  const frozen = evaluateTimeline(SEQUENCE_BEATS.IRIS_DROP_START);
  assert.ok(
    Math.abs(frozen.apertureY - 0.465) < 0.001,
    `Aperture must not drop before the dissolve (got ${frozen.apertureY})`
  );
  assert.ok(
    Math.abs(frozen.apertureX - 0.5) < 0.01,
    'Aperture stays centered instead of swaying downward'
  );
  assert.equal(frozen.irisScale, 1, 'Iris stays fully open; no collapse');
  assert.equal(frozen.codeCurtainOpacity, 1, 'Code curtain fully covers the frame at handoff');
});

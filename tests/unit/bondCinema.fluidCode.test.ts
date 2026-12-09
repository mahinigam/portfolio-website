import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWaveFrontY,
  createCodeColumns,
  createDripRivulets,
  pickCodeGlyph,
} from '../../src/components/bond-intro/cinema/fluidCode.ts';

test('fluid wavefront starts above viewport, undulates organically mid-flow, and clears bottom', () => {
  const rivulets = createDripRivulets(7007);

  // Before flow starts: completely above top edge
  for (let i = 0; i <= 10; i++) {
    const y0 = computeWaveFrontY(i / 10, 0, 7.0, rivulets);
    assert.ok(y0 <= 0, `Wavefront at progress=0 must be <= 0, got ${y0}`);
  }

  // Mid-flow: undulating organic liquid lobes (not a flat horizontal line)
  const midSamples: number[] = [];
  for (let i = 0; i <= 20; i++) {
    midSamples.push(computeWaveFrontY(i / 20, 0.45, 8.5, rivulets));
  }
  const minMid = Math.min(...midSamples);
  const maxMid = Math.max(...midSamples);
  assert.ok(
    maxMid - minMid > 0.12,
    `Mid-flow curtain must have rich organic rivulet depth (spread=${maxMid - minMid})`
  );

  // Full saturation: every horizontal column completely past bottom edge
  for (let i = 0; i <= 10; i++) {
    const y1 = computeWaveFrontY(i / 10, 1, 11.0, rivulets);
    assert.ok(y1 >= 1.05, `Wavefront at progress=1 must flood past 1.0, got ${y1}`);
  }
});

test('code columns and glyph picker are deterministic and produce binary & code tokens', () => {
  const colsA = createCodeColumns(64, 42007);
  const colsB = createCodeColumns(64, 42007);
  assert.equal(colsA.length, 64);
  assert.deepEqual(colsA, colsB);

  // Leading meniscus tip emits pure crisp binary digits
  for (let r = 0; r < 20; r++) {
    const tip = pickCodeGlyph(1234, r, true);
    assert.ok(tip === '0' || tip === '1', `Leading tip should be binary, got ${tip}`);
  }

  // Curtain interior mixes binary digits and code tokens
  const seen = new Set<string>();
  for (let r = 0; r < 150; r++) {
    seen.add(pickCodeGlyph(5678, r, false));
  }
  assert.ok(seen.has('0') && seen.has('1'), 'Interior stream includes binary digits');
  assert.ok(seen.size > 8, 'Interior stream includes diverse code/hex tokens');
});

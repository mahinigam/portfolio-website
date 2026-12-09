import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectFootContacts,
  detectProfileGlassesAnchor,
  extractWhiteStudioSilhouette,
  segmentGridSpriteSheet,
  segmentHorizontalSpriteSheet,
} from '../../src/components/bond-intro/cinema/spriteSheetExtractor.ts';

test('segmentHorizontalSpriteSheet strips full-width ground line and segments all frames cleanly', () => {
  const w = 240;
  const h = 100;
  const rgba = new Uint8ClampedArray(w * h * 4);
  rgba.fill(255); // pure white background

  // Draw 4 evenly spaced dark figures (y: 12..86)
  const centers = [30, 90, 150, 210];
  for (const cx of centers) {
    for (let y = 12; y <= 86; y++) {
      for (let x = cx - 12; x <= cx + 12; x++) {
        const idx = (y * w + x) * 4;
        rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 10;
      }
    }
  }

  // Draw a thin black horizontal ground line across the full width at y = 88..89
  for (let y = 88; y <= 89; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 12;
    }
  }

  const res = segmentHorizontalSpriteSheet(rgba, w, h);
  assert.ok(res.effectiveBottomY <= 86, 'Ground line at y=88 must be stripped');
  assert.equal(res.frames.length, 4, 'All 4 figures must be segmented cleanly');
  assert.ok(Math.abs(res.frames[0].minX - 18) <= 1);
  assert.ok(Math.abs(res.frames[3].maxX - 222) <= 1);
});

test('extractWhiteStudioSilhouette isolates centered figure, keeps enclosed white collar opaque, and discards detached shadow', () => {
  const w = 80;
  const h = 100;
  const rgba = new Uint8ClampedArray(w * h * 4);
  rgba.fill(245); // soft studio white

  // Main tailored suit silhouette body
  for (let y = 10; y < 86; y++) {
    for (let x = 26; x < 54; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 12;
    }
  }

  // Enclosed crisp white dress shirt collar inside torso (must stay opaque!)
  for (let y = 24; y < 34; y++) {
    for (let x = 36; x < 44; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 252;
    }
  }

  // Detached dark shadow fleck in corner
  for (let y = 90; y < 96; y++) {
    for (let x = 2; x < 10; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 40;
    }
  }

  const { alpha, bounds } = extractWhiteStudioSilhouette(rgba, w, h);
  assert.equal(alpha[40 * w + 40], 255, 'Body interior must be solid');
  assert.equal(alpha[28 * w + 40], 255, 'Enclosed white shirt collar must stay 100% opaque');
  assert.equal(alpha[92 * w + 5], 0, 'Detached shadow fleck must be stripped');
  assert.ok(bounds.minX >= 25 && bounds.maxX <= 55);
});

test('segmentHorizontalSpriteSheet splits adjacent figures if shoes lightly touch', () => {
  const w = 200;
  const h = 100;
  const rgba = new Uint8ClampedArray(w * h * 4);
  rgba.fill(255);

  // Two figures with a thin bridge connecting them near the ankles
  for (let y = 10; y <= 85; y++) {
    for (let x = 15; x <= 60; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 10;
    }
    for (let x = 70; x <= 115; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 10;
    }
  }
  // Bridge of 5 dark pixels high between x=61..69 at foot level
  for (let y = 80; y <= 84; y++) {
    for (let x = 61; x <= 69; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 10;
    }
  }
  // Third separate figure
  for (let y = 10; y <= 85; y++) {
    for (let x = 140; x <= 185; x++) {
      const idx = (y * w + x) * 4;
      rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 10;
    }
  }

  const res = segmentHorizontalSpriteSheet(rgba, w, h, 190, 3);
  assert.equal(res.frames.length, 3, 'Touching pair must split cleanly into 3 individual figures');
});

test('segmentGridSpriteSheet segments 2x4 walk sheet into 8 ordered frames', () => {
  const w = 240;
  const h = 160;
  const rgba = new Uint8ClampedArray(w * h * 4);
  rgba.fill(255);

  const rowRanges: Array<[number, number]> = [
    [10, 68],
    [90, 148],
  ];
  const colCenters = [30, 90, 150, 210];

  for (const [y0, y1] of rowRanges) {
    for (const cx of colCenters) {
      for (let y = y0; y <= y1; y++) {
        for (let x = cx - 12; x <= cx + 12; x++) {
          const idx = (y * w + x) * 4;
          rgba[idx] = rgba[idx + 1] = rgba[idx + 2] = 8;
        }
      }
    }
  }

  const frames = segmentGridSpriteSheet(rgba, w, h, 2, 4);
  assert.equal(frames.length, 8, 'Must extract all 8 cells from 2x4 grid');
  assert.ok(frames[0].minY < 20 && frames[4].minY >= 88, 'Row order must be top-to-bottom');
  assert.ok(frames[0].minX < frames[3].minX, 'Column order must be left-to-right');
});

test('detectFootContacts separates planted front shoe from lifted trailing shoe accurately', () => {
  const w = 100;
  const h = 200;
  const alpha = new Uint8Array(w * h);

  // Planted front shoe on the left (x: 15..34, y: 184..199 -> touches bottom row 199)
  for (let y = 184; y <= 199; y++) {
    for (let x = 15; x <= 34; x++) {
      alpha[y * w + x] = 255;
    }
  }
  // Lifted trailing shoe on the right (x: 68..84, y: 178..189 -> 10px lifted off ground!)
  for (let y = 178; y <= 189; y++) {
    for (let x = 68; x <= 84; x++) {
      alpha[y * w + x] = 255;
    }
  }

  const bounds = { minX: 0, maxX: w - 1, minY: 0, maxY: h - 1, width: w, height: h, comX: 50 };
  const contacts = detectFootContacts(alpha, w, bounds, false, 0);
  assert.equal(contacts.length, 2, 'Both feet must be detected independently');
  assert.equal(contacts[0].lift, 0, 'Planted front shoe must have zero ground lift');
  assert.ok(contacts[1].lift >= 0.04, `Trailing shoe must report lift (got ${contacts[1].lift})`);
  assert.ok(contacts[0].centerX < 0.35 && contacts[1].centerX > 0.65);
});

test('detectProfileGlassesAnchor locates eye-level nose bridge below forehead hair tuft', () => {
  const w = 100;
  const h = 200;
  const alpha = new Uint8Array(w * h);

  // Head block spanning x: 42..60, y: 0..28
  for (let y = 0; y <= 28; y++) {
    for (let x = 42; x <= 60; x++) {
      alpha[y * w + x] = 255;
    }
  }
  // Forehead wavy hair tuft at y = 10..12, x = 36..41 (must NOT pull glasses up to forehead!)
  for (let y = 10; y <= 12; y++) {
    for (let x = 36; x <= 41; x++) {
      alpha[y * w + x] = 255;
    }
  }
  // True nose tip at y = 18..19 (9.0..9.5% of height), x = 38..41
  for (let y = 18; y <= 19; y++) {
    for (let x = 38; x <= 41; x++) {
      alpha[y * w + x] = 255;
    }
  }

  const bounds = { minX: 0, maxX: w - 1, minY: 0, maxY: h - 1, width: w, height: h, comX: 50 };
  const anchor = detectProfileGlassesAnchor(alpha, w, bounds, false, 0);
  assert.ok(anchor.eyeY >= 0.078 && anchor.eyeY <= 0.092, `Eye level must sit at eyes, not forehead (got ${anchor.eyeY})`);
  assert.ok(anchor.bridgeX >= 0.37 && anchor.bridgeX <= 0.45, `Bridge X should align with face front (got ${anchor.bridgeX})`);
  assert.ok(anchor.headDepth > 0.12 && anchor.headDepth < 0.25);
});

/**
 * Precision cinema silhouette sprite-sheet segmenter, baseline normalizer,
 * and border flood-fill studio-white matte extractor.
 *
 * Processes the reference-generated tailored gentleman's suit silhouette sheets
 * so every frame has:
 * - Zero ground-line artifacts & zero stray detached specks (largest component)
 * - Zero transparent interior holes at crisp white shirt collar / cuffs / lapels
 * - Zero white halo (smooth sub-pixel anti-aliased edge feathering)
 * - Rock-steady upper-torso center-of-mass alignment so the walk glides smoothly
 */

export const WALK_SHEET_URL = new URL(
  './assets/bond-suit-walk.jpg',
  import.meta.url
).href;
export const TURN_SHEET_URL = new URL(
  './assets/bond-suit-turn.jpg',
  import.meta.url
).href;
export const HERO_AIM_URL = new URL(
  './assets/bond-suit-aim.jpg',
  import.meta.url
).href;

export interface FrameBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  /** Horizontal center of mass relative to minX (0..width) for rock-steady animation */
  comX: number;
}

export interface FootContact {
  /** Full shoe horizontal center [0..1] of final frame canvas width */
  centerX: number;
  /** Full shoe horizontal span width [0..1] of final frame canvas width */
  width: number;
  /** Exact floor-contacting sole center [0..1] of final frame canvas width */
  contactX: number;
  /** Exact floor-contacting sole width [0..1] of final frame canvas width */
  contactWidth: number;
  /** Vertical clearance above the floor plane as fraction of figure height (0 = planted flat) */
  lift: number;
}

export interface ProfileGlassesAnchor {
  /** Normalized X of the nose bridge / brow notch on the face profile [0..1] */
  bridgeX: number;
  /** Normalized Y of eye / glasses centerline [0..1] */
  eyeY: number;
  /** Normalized horizontal head depth (bridge to back of skull) [0..1] of canvas width */
  headDepth: number;
}

export interface NormalizedSilhouetteFrame {
  canvas: HTMLCanvasElement;
  /** Solid matte silhouette canvas used to project realistic directional body shadows */
  shadowCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Normalized center-of-mass X in [0..1] of canvas width */
  anchorX: number;
  /** Pixel-exact normalized Y of the lowest sole pixel [0..1] of canvas height */
  soleBottomY: number;
  /** Automatically detected per-shoe ground contacts for physically grounded floor shadows */
  footContacts: FootContact[];
  /** Automatically detected profile eye/bridge anchor for normal-proportioned glasses (walk frames) */
  glassesAnchor?: ProfileGlassesAnchor;
}

export interface BondSilhouettePack {
  /** Smooth 8-beat walking gait cycle facing LEFT in tailored gentleman's suit */
  walkFrames: NormalizedSilhouetteFrame[];
  /** 4 dynamic turn-and-draw frames (Profile Stop -> 45 deg Turn -> Crouch Draw -> Front Aim) */
  turnFrames: NormalizedSilhouetteFrame[];
  /** Iconic Daniel Craig standalone hero aiming silhouette in tailored suit */
  heroAimFrame: NormalizedSilhouetteFrame;
}

/**
 * Pure, DOM-free ground-line detector and horizontal column segmenter for a
 * single horizontal strip [yStart..yEnd] inside a white-background sheet.
 */
export function segmentHorizontalSpriteSheet(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  darkThreshold = 190,
  expectedFrameCount?: number,
  yStart = 0,
  yEnd = height - 1
): { effectiveBottomY: number; frames: FrameBox[] } {
  const bandH = Math.max(1, yEnd - yStart + 1);
  const lum = new Uint8Array(width * bandH);
  for (let by = 0; by < bandH; by++) {
    const sy = yStart + by;
    const srcRow = sy * width;
    const dstRow = by * width;
    for (let x = 0; x < width; x++) {
      const idx = (srcRow + x) * 4;
      lum[dstRow + x] = Math.round(
        0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2]
      );
    }
  }

  // 1. Detect and strip any solid/near-solid horizontal baseline drawn under the feet
  let effectiveLocalBottom = bandH - 1;
  for (let y = bandH - 1; y >= Math.floor(bandH * 0.65); y--) {
    let darkCount = 0;
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      if (lum[rowOff + x] < darkThreshold) darkCount++;
    }
    if (darkCount > width * 0.45) {
      effectiveLocalBottom = Math.max(0, y - 6);
    }
  }

  // 2. Column projection: count dark pixels per vertical column above the ground line
  const colCounts = new Int32Array(width);
  for (let y = 0; y <= effectiveLocalBottom; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      if (lum[rowOff + x] < darkThreshold) {
        colCounts[x]++;
      }
    }
  }

  // 3. Find contiguous horizontal spans with ink (ignoring tiny toe-grazes or jpeg noise)
  const minColInk = Math.max(3, Math.floor(bandH * 0.018));
  const minSpanWidth = Math.max(8, Math.floor(width * 0.04));
  const rawSpans: Array<[number, number]> = [];
  let inSpan = false;
  let spanStart = 0;

  for (let x = 0; x < width; x++) {
    const hasInk = colCounts[x] >= minColInk;
    if (hasInk && !inSpan) {
      inSpan = true;
      spanStart = x;
    } else if (!hasInk && inSpan) {
      inSpan = false;
      if (x - spanStart >= minSpanWidth) {
        rawSpans.push([spanStart, x - 1]);
      }
    }
  }
  if (inSpan && width - spanStart >= minSpanWidth) {
    rawSpans.push([spanStart, width - 1]);
  }

  // 3b. If expectedFrameCount is provided and two adjacent figures' shoes touched,
  //     recursively split any over-wide span at its lowest-ink vertical valley.
  const spans: Array<[number, number]> = [];
  const maxSingleW = expectedFrameCount
    ? (width / expectedFrameCount) * 1.38
    : Number.POSITIVE_INFINITY;

  const queue: Array<[number, number]> = [...rawSpans];
  while (queue.length > 0) {
    const [a, b] = queue.shift()!;
    const spanW = b - a + 1;
    if (spanW > maxSingleW) {
      const searchStart = Math.floor(a + spanW * 0.32);
      const searchEnd = Math.floor(a + spanW * 0.68);
      let bestX = Math.floor((a + b) * 0.5);
      let bestInk = Number.POSITIVE_INFINITY;
      for (let x = searchStart; x <= searchEnd; x++) {
        if (colCounts[x] < bestInk) {
          bestInk = colCounts[x];
          bestX = x;
        }
      }
      if (bestX - a >= minSpanWidth) queue.push([a, bestX - 1]);
      if (b - bestX >= minSpanWidth) queue.push([bestX + 1, b]);
    } else {
      spans.push([a, b]);
    }
  }
  spans.sort((p, q) => p[0] - q[0]);

  // 4. Compute exact tight vertical bounding box + upper-torso center of mass for each figure
  const frames: FrameBox[] = [];
  for (const [minX, maxX] of spans) {
    let minY = effectiveLocalBottom;
    let maxY = 0;
    let weightedXSum = 0;
    let massCount = 0;

    for (let y = 0; y <= effectiveLocalBottom; y++) {
      const rowOff = y * width;
      for (let x = minX; x <= maxX; x++) {
        if (lum[rowOff + x] < darkThreshold) {
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxY > minY) {
      const fw = maxX - minX + 1;
      const fh = maxY - minY + 1;
      // Anchor strictly to head + upper torso (top 52% of body) so swinging legs
      // never shift his torso center sideways between frames!
      const torsoBottom = minY + Math.floor(fh * 0.52);
      for (let y = minY; y <= torsoBottom; y++) {
        const rowOff = y * width;
        for (let x = minX; x <= maxX; x++) {
          if (lum[rowOff + x] < darkThreshold) {
            weightedXSum += x - minX;
            massCount++;
          }
        }
      }

      const comX = massCount > 0 ? weightedXSum / massCount : fw * 0.5;
      frames.push({
        minX,
        maxX,
        minY: yStart + minY,
        maxY: yStart + maxY,
        width: fw,
        height: fh,
        comX,
      });
    }
  }

  return { effectiveBottomY: yStart + effectiveLocalBottom, frames };
}

/**
 * Pure, DOM-free multi-row grid segmenter (e.g. 2 rows x 4 columns = 8 frames).
 * Splits horizontal row bands via empty white row-projection gaps, then segments
 * each row independently in left-to-right, top-to-bottom reading order.
 */
export function segmentGridSpriteSheet(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  expectedRows: number,
  expectedCols: number,
  darkThreshold = 195
): FrameBox[] {
  const rowCounts = new Int32Array(height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    let dark = 0;
    for (let x = 0; x < width; x++) {
      const idx = (rowOff + x) * 4;
      const l = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
      if (l < darkThreshold) dark++;
    }
    rowCounts[y] = dark;
  }

  const minRowInk = Math.max(6, Math.floor(width * 0.015));
  const minBandH = Math.max(12, Math.floor(height * 0.15));
  const bands: Array<[number, number]> = [];
  let inBand = false;
  let bandStart = 0;

  for (let y = 0; y < height; y++) {
    const hasInk = rowCounts[y] >= minRowInk;
    if (hasInk && !inBand) {
      inBand = true;
      bandStart = y;
    } else if (!hasInk && inBand) {
      inBand = false;
      if (y - bandStart >= minBandH) {
        bands.push([bandStart, y - 1]);
      }
    }
  }
  if (inBand && height - bandStart >= minBandH) {
    bands.push([bandStart, height - 1]);
  }

  // Fallback equal split if rows touched vertically
  if (bands.length !== expectedRows && expectedRows > 1) {
    bands.length = 0;
    const step = Math.floor(height / expectedRows);
    for (let r = 0; r < expectedRows; r++) {
      const y0 = r * step;
      const y1 = r === expectedRows - 1 ? height - 1 : (r + 1) * step - 1;
      bands.push([y0, y1]);
    }
  }

  const allFrames: FrameBox[] = [];
  for (const [y0, y1] of bands) {
    const { frames } = segmentHorizontalSpriteSheet(
      rgba,
      width,
      height,
      darkThreshold,
      expectedCols,
      y0,
      y1
    );
    allFrames.push(...frames);
  }

  return allFrames;
}

/**
 * Pure, DOM-free border flood-fill + largest connected component extractor.
 *
 * Because background separation starts strictly from the 4 outer edges of the
 * image/cell across bright studio white, enclosed bright details INSIDE the
 * gentleman's silhouette (such as crisp white dress shirt collar, shirt cuffs,
 * glasses reflections, or lapel accents) remain 100% OPAQUE instead of punching
 * transparent holes through his body!
 */
export function extractWhiteStudioSilhouette(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  bgFloor = 175
): { alpha: Uint8Array; bounds: FrameBox } {
  const total = width * height;
  const lum = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    lum[i] = Math.round(
      0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2]
    );
  }

  // Seed flood fill from all 4 outer edges across bright studio white/light-gray backdrop
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const seed = (x: number, y: number) => {
    const idx = y * width + x;
    if (isBg[idx] === 0 && lum[idx] >= bgFloor) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    seed(x, 0);
    seed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    seed(0, y);
    seed(width - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = (curr - cx) / width;
    const cLum = lum[curr];

    const check = (nx: number, ny: number) => {
      const n = ny * width + nx;
      if (isBg[n] !== 0) return;
      if (lum[n] >= bgFloor && Math.abs(lum[n] - cLum) <= 34) {
        isBg[n] = 1;
        queue[tail++] = n;
      }
    };

    if (cx > 0) check(cx - 1, cy);
    if (cx + 1 < width) check(cx + 1, cy);
    if (cy > 0) check(cx, cy - 1);
    if (cy + 1 < height) check(cx, cy + 1);
  }

  // Keep largest connected foreground component so any detached ground flecks vanish
  const labels = new Int32Array(total);
  let nextLabel = 1;
  let bestLabel = 0;
  let bestSize = 0;

  for (let i = 0; i < total; i++) {
    if (isBg[i] === 1 || labels[i] !== 0) continue;
    const label = nextLabel++;
    let qh = 0;
    let qt = 0;
    labels[i] = label;
    queue[qt++] = i;

    while (qh < qt) {
      const curr = queue[qh++];
      const cx = curr % width;
      const cy = (curr - cx) / width;
      if (cx > 0 && isBg[curr - 1] === 0 && labels[curr - 1] === 0) {
        labels[curr - 1] = label;
        queue[qt++] = curr - 1;
      }
      if (cx + 1 < width && isBg[curr + 1] === 0 && labels[curr + 1] === 0) {
        labels[curr + 1] = label;
        queue[qt++] = curr + 1;
      }
      if (cy > 0 && isBg[curr - width] === 0 && labels[curr - width] === 0) {
        labels[curr - width] = label;
        queue[qt++] = curr - width;
      }
      if (cy + 1 < height && isBg[curr + width] === 0 && labels[curr + width] === 0) {
        labels[curr + width] = label;
        queue[qt++] = curr + width;
      }
    }
    if (qt > bestSize) {
      bestSize = qt;
      bestLabel = label;
    }
  }

  // Build crisp anti-aliased alpha matte:
  // - Interior pixels (no adjacent bg neighbor) stay 100% opaque (255), preserving white collar/cuffs!
  // - Boundary pixels touching bg get smooth luminance-weighted feathering for crisp edges!
  const alpha = new Uint8Array(total);
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      if (labels[idx] === bestLabel) {
        const touchesBg =
          (x > 0 && isBg[idx - 1] === 1) ||
          (x + 1 < width && isBg[idx + 1] === 1) ||
          (y > 0 && isBg[idx - width] === 1) ||
          (y + 1 < height && isBg[idx + width] === 1);

        let a = 255;
        if (touchesBg && lum[idx] > 140) {
          a = Math.max(0, Math.min(255, Math.round(((245 - lum[idx]) / 105) * 255)));
        }
        alpha[idx] = a;
        if (a > 90) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  if (minX > maxX || minY > maxY) {
    minX = 0;
    minY = 0;
    maxX = width - 1;
    maxY = height - 1;
  }

  // Compute upper-torso center-of-mass (top 52% of figure) for rock-steady gait anchor
  const fh = Math.max(1, maxY - minY + 1);
  const torsoBottom = minY + Math.floor(fh * 0.52);
  let weightedX = 0;
  let mass = 0;
  for (let y = minY; y <= torsoBottom; y++) {
    const rowOff = y * width;
    for (let x = minX; x <= maxX; x++) {
      if (alpha[rowOff + x] > 128) {
        weightedX += x;
        mass++;
      }
    }
  }

  const bounds: FrameBox = {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(1, maxX - minX + 1),
    height: fh,
    comX: mass > 0 ? weightedX / mass - minX : (maxX - minX) * 0.5,
  };

  return { alpha, bounds };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load silhouette asset: ${url}`));
    img.src = url;
  });
}

type SuitToneMode = 'walk_suit' | 'turn_crush' | 'hero_suit';

/**
 * Pure, DOM-free per-shoe ground-contact detector.
 * Scans the bottom shoe band of the extracted alpha matte to pinpoint every
 * distinct foot span, its exact floor-touching sole patch (heel, flat sole, or
 * toe push-off), and its vertical lift above the ground plane.
 */
export function detectFootContacts(
  alpha: Uint8Array,
  cellW: number,
  bounds: FrameBox,
  flipHorizontal: boolean,
  outPad = 2
): FootContact[] {
  const fw = bounds.width;
  const fh = bounds.height;
  const cw = fw + outPad * 2;
  const bandStartY = Math.max(0, Math.floor(fh * 0.87));

  const lowestY = new Int32Array(fw);
  lowestY.fill(-1);

  for (let fx = 0; fx < fw; fx++) {
    const sx = bounds.minX + (flipHorizontal ? fw - 1 - fx : fx);
    for (let fy = fh - 1; fy >= bandStartY; fy--) {
      const sy = bounds.minY + fy;
      if (alpha[sy * cellW + sx] > 110) {
        lowestY[fx] = fy;
        break;
      }
    }
  }

  // Bridge tiny 1..2px anti-aliasing gaps inside a single shoe sole
  for (let fx = 1; fx < fw - 1; fx++) {
    if (lowestY[fx] === -1 && lowestY[fx - 1] >= 0 && lowestY[fx + 1] >= 0) {
      lowestY[fx] = Math.max(lowestY[fx - 1], lowestY[fx + 1]);
    }
  }

  const minFootW = Math.max(3, Math.floor(fw * 0.035));
  const spans: Array<[number, number]> = [];
  let inSpan = false;
  let sStart = 0;

  for (let fx = 0; fx < fw; fx++) {
    if (lowestY[fx] >= 0 && !inSpan) {
      inSpan = true;
      sStart = fx;
    } else if (lowestY[fx] < 0 && inSpan) {
      inSpan = false;
      if (fx - sStart >= minFootW) {
        spans.push([sStart, fx - 1]);
      }
    }
  }
  if (inSpan && fw - sStart >= minFootW) {
    spans.push([sStart, fw - 1]);
  }

  const contacts: FootContact[] = [];
  const soleTol = Math.max(2, Math.round(fh * 0.02));

  for (const [minX, maxX] of spans) {
    let footMaxY = -1;
    for (let fx = minX; fx <= maxX; fx++) {
      if (lowestY[fx] > footMaxY) footMaxY = lowestY[fx];
    }
    if (footMaxY < 0) continue;

    let contactMinX = maxX;
    let contactMaxX = minX;
    for (let fx = minX; fx <= maxX; fx++) {
      if (lowestY[fx] >= footMaxY - soleTol) {
        if (fx < contactMinX) contactMinX = fx;
        if (fx > contactMaxX) contactMaxX = fx;
      }
    }
    if (contactMinX > contactMaxX) {
      contactMinX = minX;
      contactMaxX = maxX;
    }

    const lift = Math.max(0, (fh - 1 - footMaxY) / Math.max(1, fh));
    contacts.push({
      centerX: ((minX + maxX) * 0.5 + outPad) / cw,
      width: (maxX - minX + 1) / cw,
      contactX: ((contactMinX + contactMaxX) * 0.5 + outPad) / cw,
      contactWidth: (contactMaxX - contactMinX + 1) / cw,
      lift,
    });
  }

  return contacts;
}

/**
 * Pure, DOM-free profile eye & nose-bridge detector for left-facing walk frames.
 * Finds the furthest-protruding nose tip on the left silhouette profile and
 * anchors normal-proportioned rectangular glasses precisely at the nose bridge
 * just above it.
 */
export function detectProfileGlassesAnchor(
  alpha: Uint8Array,
  cellW: number,
  bounds: FrameBox,
  flipHorizontal: boolean,
  outPad = 2
): ProfileGlassesAnchor {
  const fw = bounds.width;
  const fh = bounds.height;
  const cw = fw + outPad * 2;
  const ch = fh + outPad * 2;

  const yTop = Math.max(0, Math.floor(fh * 0.055));
  const yBot = Math.min(fh - 1, Math.floor(fh * 0.125));

  const frontX = new Int32Array(fh);
  const backX = new Int32Array(fh);
  frontX.fill(fw);
  backX.fill(0);

  for (let fy = yTop; fy <= yBot; fy++) {
    const sy = bounds.minY + fy;
    let minFx = fw;
    let maxFx = -1;
    for (let fx = 0; fx < fw; fx++) {
      const sx = bounds.minX + (flipHorizontal ? fw - 1 - fx : fx);
      if (alpha[sy * cellW + sx] > 120) {
        if (fx < minFx) minFx = fx;
        if (fx > maxFx) maxFx = fx;
      }
    }
    if (maxFx >= minFx) {
      frontX[fy] = minFx;
      backX[fy] = maxFx;
    }
  }

  // Locate the TRUE nose tip strictly below the forehead/hair tuft (8.4%..11.2% of body height)
  // so wavy hair on the forehead never pulls the glasses upward!
  const noseStart = Math.max(yTop, Math.floor(fh * 0.084));
  const noseEnd = Math.min(yBot, Math.floor(fh * 0.112));
  let noseTipY = Math.floor(fh * 0.094);
  let minFront = fw;
  for (let fy = noseStart; fy <= noseEnd; fy++) {
    if (frontX[fy] < minFront) {
      minFront = frontX[fy];
      noseTipY = fy;
    }
  }

  // Eye & nose-bridge centerline sits squarely at the inward eye notch right above the nose tip
  const eyeY = Math.max(
    Math.floor(fh * 0.079),
    Math.min(Math.floor(fh * 0.091), Math.round(noseTipY - fh * 0.009))
  );
  const bridgePx = frontX[eyeY] < fw ? frontX[eyeY] : minFront;
  const backPx = backX[eyeY] > bridgePx ? backX[eyeY] : bridgePx + Math.round(fh * 0.085);
  const headDepthPx = Math.max(fh * 0.065, Math.min(fh * 0.115, backPx - bridgePx));

  return {
    bridgeX: (bridgePx + outPad) / cw,
    eyeY: (eyeY + outPad) / ch,
    headDepth: headDepthPx / cw,
  };
}

/**
 * Extracts a single clean, border-flood-filled silhouette frame from a padded
 * sub-rectangle of `srcImageData`.
 */
function buildCleanCellFrame(
  srcData: Uint8ClampedArray,
  sheetW: number,
  sheetH: number,
  box: FrameBox,
  flipHorizontal: boolean,
  toneMode: SuitToneMode
): NormalizedSilhouetteFrame {
  // Add a 3px outer white border around the cropped cell so border flood-fill
  // always starts cleanly in studio white even if a shoe touches the box edge.
  const cropPad = 3;
  const rx0 = Math.max(0, box.minX - cropPad);
  const ry0 = Math.max(0, box.minY - cropPad);
  const rx1 = Math.min(sheetW - 1, box.maxX + cropPad);
  const ry1 = Math.min(sheetH - 1, box.maxY + cropPad);
  const rw = rx1 - rx0 + 1;
  const rh = ry1 - ry0 + 1;

  const cellW = rw + 2;
  const cellH = rh + 2;
  const cellRgba = new Uint8ClampedArray(cellW * cellH * 4);
  cellRgba.fill(255); // guaranteed 1px pure white frame around perimeter

  for (let y = 0; y < rh; y++) {
    const sy = ry0 + y;
    for (let x = 0; x < rw; x++) {
      const sx = rx0 + x;
      const sIdx = (sy * sheetW + sx) * 4;
      const dIdx = ((y + 1) * cellW + (x + 1)) * 4;
      cellRgba[dIdx] = srcData[sIdx];
      cellRgba[dIdx + 1] = srcData[sIdx + 1];
      cellRgba[dIdx + 2] = srcData[sIdx + 2];
      cellRgba[dIdx + 3] = 255;
    }
  }

  const { alpha, bounds } = extractWhiteStudioSilhouette(cellRgba, cellW, cellH, 182);

  const outPad = 2;
  const cw = bounds.width + outPad * 2;
  const ch = bounds.height + outPad * 2;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const oCtx = out.getContext('2d')!;
  const dst = oCtx.createImageData(cw, ch);

  // Pre-rendered solid matte shadow silhouette (identical alpha, uniform cool studio shadow tint)
  const shadowOut = document.createElement('canvas');
  shadowOut.width = cw;
  shadowOut.height = ch;
  const sCtx = shadowOut.getContext('2d')!;
  const shadowDst = sCtx.createImageData(cw, ch);

  for (let y = 0; y < bounds.height; y++) {
    const sy = bounds.minY + y;
    const relY = y / Math.max(1, bounds.height);
    for (let x = 0; x < bounds.width; x++) {
      const sx = bounds.minX + x;
      const pIdx = sy * cellW + sx;
      const a = alpha[pIdx];
      if (a === 0) continue;

      const sIdx = pIdx * 4;
      const l =
        0.299 * cellRgba[sIdx] +
        0.587 * cellRgba[sIdx + 1] +
        0.114 * cellRgba[sIdx + 2];

      let inkTone = 5;
      if (toneMode === 'walk_suit') {
        // Keep gentleman's suit pitch black (#06070a) and white dress shirt collar crisp,
        // while keeping the eye/glasses band strictly MATTE (zero bright white shine!).
        if (relY >= 0.05 && relY <= 0.11) {
          inkTone = Math.min(26, 6 + Math.round((l / 255) * 20));
        } else if (l > 160 && relY >= 0.12 && relY < 0.42) {
          inkTone = Math.min(185, Math.round(40 + ((l - 160) / 95) * 145));
        } else if (l > 165) {
          inkTone = Math.min(42, Math.round(10 + ((l - 165) / 90) * 32));
        } else {
          inkTone = 5 + Math.round((l / 160) * 8);
        }
      } else if (toneMode === 'turn_crush') {
        // Deep matte wool crush across turn frames — zero white sketch outlines or shine.
        inkTone = Math.min(18, 5 + Math.round((l / 255) * 13));
      } else {
        // Hero Daniel Craig shot: pitch-black tailored suit with subtle matte glasses readability (zero shine).
        if (relY >= 0.055 && relY <= 0.155 && l > 42) {
          inkTone = Math.min(64, Math.max(7, Math.round(7 + Math.pow((l - 42) / 213, 1.35) * 57)));
        } else {
          inkTone = Math.min(48, Math.max(5, Math.round(Math.pow(l / 255, 1.9) * 84)));
        }
      }

      const dx = flipHorizontal ? bounds.width - 1 - x : x;
      const dIdx = ((y + outPad) * cw + (dx + outPad)) * 4;
      dst.data[dIdx] = inkTone;
      dst.data[dIdx + 1] = Math.min(255, inkTone + 1);
      dst.data[dIdx + 2] = Math.min(255, inkTone + 3);
      dst.data[dIdx + 3] = a;

      shadowDst.data[dIdx] = 18;
      shadowDst.data[dIdx + 1] = 22;
      shadowDst.data[dIdx + 2] = 30;
      shadowDst.data[dIdx + 3] = a;
    }
  }

  oCtx.putImageData(dst, 0, 0);
  sCtx.putImageData(shadowDst, 0, 0);

  const anchorRaw = flipHorizontal
    ? (bounds.width - bounds.comX) / bounds.width
    : bounds.comX / bounds.width;

  const footContacts = detectFootContacts(alpha, cellW, bounds, flipHorizontal, outPad);
  const glassesAnchor =
    toneMode === 'walk_suit'
      ? detectProfileGlassesAnchor(alpha, cellW, bounds, flipHorizontal, outPad)
      : undefined;

  return {
    canvas: out,
    shadowCanvas: shadowOut,
    width: cw,
    height: ch,
    anchorX: Math.max(0.28, Math.min(0.72, anchorRaw)),
    // Exact normalized Y of the bottom-most shoe pixel (accounting for outPad)
    soleBottomY: (bounds.height + outPad) / ch,
    footContacts,
    glassesAnchor,
  };
}

function rasterizeImage(
  img: HTMLImageElement,
  maxDim: number
): { data: Uint8ClampedArray; width: number; height: number } {
  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  const scale = longest > maxDim ? maxDim / longest : 1;
  const width = Math.max(100, Math.round(img.naturalWidth * scale));
  const height = Math.max(60, Math.round(img.naturalHeight * scale));

  const work = document.createElement('canvas');
  work.width = width;
  work.height = height;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, width, height);
  const src = ctx.getImageData(0, 0, width, height);
  return { data: src.data, width, height };
}

/**
 * Loads all 3 tailored gentleman's suit silhouette assets in parallel and normalizes
 * them into a smooth, rock-steady cinema animation pack ready for 60fps rendering.
 */
export async function loadBondSilhouettePack(): Promise<BondSilhouettePack> {
  const [walkImg, turnImg, heroImg] = await Promise.all([
    loadImage(WALK_SHEET_URL),
    loadImage(TURN_SHEET_URL),
    loadImage(HERO_AIM_URL),
  ]);

  // 1. 2x4 Gentleman's Suit Walk Sheet (all 8 figures face RIGHT -> mirror to walk RIGHT-TO-LEFT)
  const walkRaster = rasterizeImage(walkImg, 1500);
  const rawWalkBoxes = segmentGridSpriteSheet(
    walkRaster.data,
    walkRaster.width,
    walkRaster.height,
    2,
    4,
    195
  );
  const extractedWalk = rawWalkBoxes.map((box) =>
    buildCleanCellFrame(
      walkRaster.data,
      walkRaster.width,
      walkRaster.height,
      box,
      true,
      'walk_suit'
    )
  );

  // Lock glasses eyeY and headDepth (in figure-height units) to the exact MEDIAN across all
  // extracted walk frames so the glasses NEVER bob up and down between frames!
  const eyeYs = extractedWalk
    .map((f) => f.glassesAnchor?.eyeY)
    .filter((v): v is number => typeof v === 'number')
    .sort((a, b) => a - b);
  const headDepthAspect = extractedWalk
    .map((f) => (f.glassesAnchor ? f.glassesAnchor.headDepth * (f.width / f.height) : undefined))
    .filter((v): v is number => typeof v === 'number')
    .sort((a, b) => a - b);

  if (eyeYs.length > 0 && headDepthAspect.length > 0) {
    const medianEyeY = eyeYs[Math.floor(eyeYs.length / 2)];
    const medianHeadDepthInH = headDepthAspect[Math.floor(headDepthAspect.length / 2)];
    for (const f of extractedWalk) {
      if (f.glassesAnchor) {
        const aspect = f.width / f.height;
        f.glassesAnchor = {
          bridgeX: f.glassesAnchor.bridgeX,
          eyeY: medianEyeY,
          headDepth: medianHeadDepthInH / aspect,
        };
      }
    }
  }

  // Order the 8 extracted suit poses into a biomechanically continuous 8-beat gait loop:
  // Wide Contact A -> Down A -> Passing A -> Reach A -> Wide Contact B -> Down B -> Passing B -> Reach B
  // Every single frame step moves monotonically with zero stutter or snap-back!
  const walkFrames: NormalizedSilhouetteFrame[] =
    extractedWalk.length >= 8
      ? [
          extractedWalk[0], // Wide Contact A
          extractedWalk[5], // Down / Weight Transfer A
          extractedWalk[2], // Passing A
          extractedWalk[1], // Reach / High-Point A
          extractedWalk[3], // Wide Contact B
          extractedWalk[7], // Down / Weight Transfer B
          extractedWalk[6], // Passing B
          extractedWalk[1], // Reach / High-Point B -> lands seamlessly into Wide Contact A
        ]
      : extractedWalk;

  // 2. 2x4 Gentleman's Suit Classy Smooth Turn-and-Draw Sheet
  // Start immediately on rotational pivot frame 1 (reach inside jacket) -> 2 (smooth draw)
  // -> 6 (near-front raise) -> 7 (front-on balance) -> heroAimFrame so he pivots cleanly
  // toward the camera the instant his walk stops at dead center!
  const turnRaster = rasterizeImage(turnImg, 1500);
  const rawTurnBoxes = segmentGridSpriteSheet(
    turnRaster.data,
    turnRaster.width,
    turnRaster.height,
    2,
    4,
    195
  );
  const turnOrder = rawTurnBoxes.length >= 8 ? [1, 2, 6, 7] : rawTurnBoxes.map((_, idx) => idx);
  const turnFrames = turnOrder.map((rawIdx) =>
    buildCleanCellFrame(
      turnRaster.data,
      turnRaster.width,
      turnRaster.height,
      rawTurnBoxes[rawIdx],
      rawIdx !== 7,
      'turn_crush'
    )
  );

  // 3. Standalone Hero Tailored Suit Aiming Silhouette
  const heroRaster = rasterizeImage(heroImg, 780);
  const heroFullBox: FrameBox = {
    minX: 0,
    maxX: heroRaster.width - 1,
    minY: 0,
    maxY: heroRaster.height - 1,
    width: heroRaster.width,
    height: heroRaster.height,
    comX: heroRaster.width * 0.5,
  };
  const heroAimFrame = buildCleanCellFrame(
    heroRaster.data,
    heroRaster.width,
    heroRaster.height,
    heroFullBox,
    false,
    'hero_suit'
  );

  return {
    walkFrames,
    turnFrames,
    heroAimFrame,
  };
}

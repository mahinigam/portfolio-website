#!/usr/bin/env node
/**
 * Deterministic, zero-dependency ultra-fine stipple PNG plate generator.
 * Generates 5 transparent RGBA archival engraving plates into public/stipple/.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve('public/stipple');

const INK = { r: 23, g: 23, b: 23 }; // #171717 carbon ink
const VERMILION = { r: 201, g: 61, b: 31 }; // #C93D1F vermilion

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32)
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Minimal Pure PNG Writer (RGBA 8-bit, color type 6)
// ---------------------------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.allocUnsafe(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.allocUnsafe(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const rawNone = Buffer.allocUnsafe(height * (stride + 1));
  const rawSub = Buffer.allocUnsafe(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const srcStart = y * stride;
    rawNone[rowStart] = 0; // None
    rawNone.set(rgba.subarray(srcStart, srcStart + stride), rowStart + 1);

    rawSub[rowStart] = 1; // Sub (left pixel predictor)
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? rgba[srcStart + x - 4] : 0;
      rawSub[rowStart + 1 + x] = (rgba[srcStart + x] - a) & 0xff;
    }
  }

  const defNone = zlib.deflateSync(rawNone, { level: 9, strategy: zlib.constants.Z_DEFAULT_STRATEGY });
  const defSub = zlib.deflateSync(rawSub, { level: 9, strategy: zlib.constants.Z_DEFAULT_STRATEGY });
  const idat = defSub.length < defNone.length ? defSub : defNone;

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Raster Helper with sub-pixel anti-aliased dot drawing & alpha-over blending
// ---------------------------------------------------------------------------
function createRaster(width, height, alphaStep = 64) {
  const data = new Uint8Array(width * height * 4);

  function drawDot(cx, cy, radius, r, g, b, alpha) {
    if (alpha <= 0.01 || radius <= 0.05) return;
    const outer = radius + 0.35;
    const inner = Math.max(0, radius - 0.35);
    const minX = Math.max(0, Math.floor(cx - outer));
    const maxX = Math.min(width - 1, Math.ceil(cx + outer));
    const minY = Math.max(0, Math.floor(cy - outer));
    const maxY = Math.min(height - 1, Math.ceil(cy + outer));

    for (let y = minY; y <= maxY; y++) {
      const dy = y - cy;
      const rowOffset = y * width * 4;
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dist = Math.hypot(dx, dy);
        if (dist >= outer) continue;

        let coverage = 1;
        if (dist > inner) {
          const t = (outer - dist) / (outer - inner);
          coverage = t * t * (3 - 2 * t);
        }

        const srcA = Math.min(1, alpha * coverage);
        if (srcA <= 0.04) continue;

        const idx = rowOffset + x * 4;
        const dstA = data[idx + 3] / 255;
        const outA = srcA + dstA * (1 - srcA);
        if (outA <= 0) continue;

        const qA = Math.min(255, Math.round((outA * 255) / alphaStep) * alphaStep);
        if (qA === 0) continue;

        // Keep exact RGB when overlaying same ink color for cleaner deflate runs
        if (dstA > 0 && (data[idx] !== r || data[idx + 1] !== g || data[idx + 2] !== b)) {
          const invOutA = 1 / outA;
          data[idx] = Math.round((r * srcA + data[idx] * dstA * (1 - srcA)) * invOutA);
          data[idx + 1] = Math.round((g * srcA + data[idx + 1] * dstA * (1 - srcA)) * invOutA);
          data[idx + 2] = Math.round((b * srcA + data[idx + 2] * dstA * (1 - srcA)) * invOutA);
        } else {
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
        }
        data[idx + 3] = qA;
      }
    }
  }

  return { width, height, data, drawDot };
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// ---------------------------------------------------------------------------
// 1. celestial-sphere.png (1120 × 1120, seed 404)
//    D-style 3D Lambert-shaded celestial sphere + fading coronal halo
// ---------------------------------------------------------------------------
function generateCelestialSphere() {
  const W = 1120;
  const H = 1120;
  const cx = 560;
  const cy = 560;
  const R = 340;
  const rand = mulberry32(404);
  const raster = createRaster(W, H);

  // Normalized light direction (-0.58, -0.52, 0.62)
  const lLen = Math.hypot(-0.58, -0.52, 0.62);
  const lx = -0.58 / lLen;
  const ly = -0.52 / lLen;
  const lz = 0.62 / lLen;

  let drawn = 0;

  // Sphere body via rejection sampling against Lambert + rim darkening
  const sphereTarget = 12800;
  let attempts = 0;
  const maxAttempts = sphereTarget * 28;
  while (drawn < sphereTarget && attempts < maxAttempts) {
    attempts++;
    const u = rand() * 2 - 1;
    const v = rand() * 2 - 1;
    const d2 = u * u + v * v;
    if (d2 > 1) continue;

    const nz = Math.sqrt(Math.max(0, 1 - d2));
    const ndotl = Math.max(0, u * lx + v * ly + nz * lz);

    // Shadow factor from Lambert term + subtle rim darkening
    const shade = 1 - ndotl;
    const rim = Math.pow(d2, 2.2) * 0.45;
    let density = Math.pow(clamp01(shade), 1.35) * 0.92 + rim;

    // Gentle engraving contour line texture along latitude
    const latWave = 0.94 + 0.06 * Math.sin(v * 26);
    density = clamp01(density * latWave);

    if (rand() > density) continue;

    const x = cx + u * R;
    const y = cy + v * R;
    const radius = 0.65 + Math.pow(rand(), 1.6) * 0.90; // 0.65–1.55px
    const alpha = 0.24 + density * 0.62;
    raster.drawDot(x, y, radius, INK.r, INK.g, INK.b, Math.min(0.88, alpha));
    drawn++;
  }

  // Coronal halo ring extending outside R to ~R + 170
  const haloTarget = 1800;
  for (let i = 0; i < haloTarget; i++) {
    const angle = rand() * Math.PI * 2;
    // Skew radial offset tightly toward the limb, dispersing to stray single dots
    const t = Math.pow(rand(), 2.15);
    const dist = R + 2 + t * 170;

    // Slight directional bias favoring shadow side of limb
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const shadowBias = 0.55 + 0.45 * clamp01(-(dx * lx + dy * ly) * 0.6 + 0.5);
    if (rand() > shadowBias) continue;

    const x = cx + dx * dist;
    const y = cy + dy * dist;
    const falloff = 1 - t;
    const radius = 0.62 + rand() * (0.45 + falloff * 0.35);
    const alpha = (0.14 + falloff * 0.38) * (0.65 + rand() * 0.35);
    raster.drawDot(x, y, radius, INK.r, INK.g, INK.b, alpha);
  }

  return encodePNG(W, H, raster.data);
}

// ---------------------------------------------------------------------------
// 2. hero-engraving.png (2400 × 1350, seed 101)
//    1.5× scale of 1600×900 hero viewBox
// ---------------------------------------------------------------------------
function generateHeroEngraving() {
  const W = 2400;
  const H = 1350;
  const sx = W / 1600;
  const sy = H / 900;
  const rand = mulberry32(101);
  const raster = createRaster(W, H);

  // Left copy pocket kept strictly clean: x in [0, 760], y in [0, 680]
  function inCopyPocket(vx, vy) {
    return vx >= 0 && vx <= 760 && vy >= 0 && vy <= 680;
  }

  // (a) Observatory tower shadow on right face
  //     Path: M1126 654 L1150 292 L1230 292 L1262 654 Z
  const towerDots = 2400;
  let placed = 0;
  let tries = 0;
  while (placed < towerDots && tries < towerDots * 14) {
    tries++;
    const vy = 292 + rand() * (654 - 292);
    const t = (vy - 292) / (654 - 292); // 0 top, 1 bottom
    const leftEdge = 1150 + t * (1126 - 1150);
    const rightEdge = 1230 + t * (1262 - 1230);
    const u = rand(); // 0 left, 1 right
    const vx = leftEdge + u * (rightEdge - leftEdge);

    // Densest along the right half, fading cleanly toward sunlit left edge
    const rightShade = Math.pow(u, 1.55);
    const baseWeight = 0.8 + 0.2 * t;
    if (rand() > rightShade * baseWeight) continue;

    // Slight crispness near the right bevel
    const radius = 0.65 + rand() * 0.72;
    const alpha = 0.22 + rightShade * 0.56;
    raster.drawDot(vx * sx, vy * sy, radius, INK.r, INK.g, INK.b, alpha);
    placed++;
  }

  // (b) Cliff plateau shadow (x: 990–1600, y: 652–780), fading gently downward
  const cliffDots = 2800;
  placed = 0;
  tries = 0;
  while (placed < cliffDots && tries < cliffDots * 10) {
    tries++;
    const vx = 990 + rand() * (1600 - 990);
    const vy = 652 + rand() * (780 - 652);
    const tx = (vx - 990) / (1600 - 990);
    const ty = (vy - 652) / (780 - 652);

    // Taper left side softly and fade downward
    const leftFade = clamp01(tx / 0.22);
    const vertFade = Math.pow(1 - ty, 1.35);
    // Subtle rocky horizontal ridge banding
    const ridge = 0.82 + 0.18 * Math.sin(vx * 0.032 + Math.cos(vy * 0.09) * 1.4);
    const density = leftFade * vertFade * ridge;

    if (rand() > density) continue;

    const radius = 0.62 + rand() * 0.68;
    const alpha = 0.16 + density * 0.44;
    raster.drawDot(vx * sx, vy * sy, radius, INK.r, INK.g, INK.b, alpha);
    placed++;
  }

  // (c) Foreground terraced slope stipple wash (y: 690–900, x: 0–1600)
  //     Subtle under left copy (x < 780), slightly richer on right ridges
  const slopeDots = 3200;
  placed = 0;
  tries = 0;
  while (placed < slopeDots && tries < slopeDots * 10) {
    tries++;
    const vx = rand() * 1600;
    const vy = 690 + rand() * (900 - 690);
    if (inCopyPocket(vx, vy)) continue;

    const ty = (vy - 690) / (900 - 690); // 0 top, 1 bottom
    // Terraced wave silhouette
    const ridgeY = 708 + Math.sin(vx * 0.0045 + 0.7) * 18 + Math.sin(vx * 0.014) * 6;
    if (vy < ridgeY) continue;

    const distFromRidge = clamp01((vy - ridgeY) / 140);
    const rightRichness = vx < 780 ? 0.34 : 0.34 + 0.66 * clamp01((vx - 780) / 560);
    const contour = 0.8 + 0.2 * Math.sin((vy - ridgeY) * 0.18 + vx * 0.008);
    const density = rightRichness * (0.28 + 0.72 * distFromRidge) * (1 - ty * 0.18) * contour;

    if (rand() > density) continue;

    const radius = 0.62 + rand() * 0.64;
    const alpha = (vx < 780 ? 0.10 : 0.16) + density * (vx < 780 ? 0.16 : 0.34);
    raster.drawDot(vx * sx, vy * sy, radius, INK.r, INK.g, INK.b, alpha);
    placed++;
  }

  return encodePNG(W, H, raster.data);
}

// ---------------------------------------------------------------------------
// 3. work-vignette.png (720 × 560, seed 303)
//    2× of 360×280 — whisper-fine top-right corner dot-density vignette
// ---------------------------------------------------------------------------
function generateWorkVignette() {
  const W = 720;
  const H = 560;
  const rand = mulberry32(303);
  const raster = createRaster(W, H);

  const target = 2800;
  let placed = 0;
  let tries = 0;
  while (placed < target && tries < target * 12) {
    tries++;
    const x = rand() * W;
    const y = rand() * H;

    // Distance from top-right corner (W, 0), normalized elliptically
    const dx = (W - x) / W;
    const dy = y / H;
    const d = Math.hypot(dx * 1.04, dy * 1.02);
    if (d > 1.08) continue;

    const falloff = Math.pow(clamp01(1 - d / 1.08), 1.9);
    if (rand() > falloff) continue;

    const radius = 0.65 + rand() * (0.55 + falloff * 0.4);
    const alpha = 0.16 + falloff * 0.46;
    raster.drawDot(x, y, radius, INK.r, INK.g, INK.b, alpha);
    placed++;
  }

  return encodePNG(W, H, raster.data);
}

// ---------------------------------------------------------------------------
// 4. atlas-halos.png (1520 × 1240, seed 202)
//    2× of 760×620 chart space — B-style soft radial stipple clouds
// ---------------------------------------------------------------------------
function generateAtlasHalos() {
  const W = 1520;
  const H = 1240;
  const scale = 2;
  const rand = mulberry32(202);
  const raster = createRaster(W, H);

  const clusters = [
    { name: 'ml', cx: 216, cy: 130, rx: 174, ry: 136, color: INK, count: 2400, maxAlpha: 0.56 },
    { name: 'data', cx: 582, cy: 162, rx: 172, ry: 136, color: VERMILION, count: 2300, maxAlpha: 0.42 },
    { name: 'interface', cx: 163, cy: 478, rx: 170, ry: 134, color: INK, count: 2250, maxAlpha: 0.54 },
    { name: 'systems', cx: 562, cy: 485, rx: 174, ry: 136, color: INK, count: 2350, maxAlpha: 0.56 },
  ];

  for (const c of clusters) {
    const cx = c.cx * scale;
    const cy = c.cy * scale;
    const rx = c.rx * scale;
    const ry = c.ry * scale;

    for (let i = 0; i < c.count; i++) {
      const angle = rand() * Math.PI * 2;
      // Soft radial cloud: dense core dispersing smoothly to stray single dots
      const rNorm = Math.pow(rand(), 0.72) * (0.2 + 0.8 * Math.pow(rand(), 0.85));
      const x = cx + Math.cos(angle) * rNorm * rx;
      const y = cy + Math.sin(angle) * rNorm * ry;
      if (x < 2 || x > W - 2 || y < 2 || y > H - 2) continue;

      const falloff = Math.pow(clamp01(1 - rNorm), 1.6);
      const radius = 0.65 + rand() * (0.45 + falloff * 0.45);
      const alpha = (0.10 + falloff * (c.maxAlpha - 0.10)) * (0.72 + rand() * 0.28);
      raster.drawDot(x, y, radius, c.color.r, c.color.g, c.color.b, alpha);
    }
  }

  return encodePNG(W, H, raster.data);
}

// ---------------------------------------------------------------------------
// 5. footer-horizon.png (2880 × 360, seed 505)
//    2× of 1440×180 — delicate upward-fading stipple horizon along bottom edge
// ---------------------------------------------------------------------------
function generateFooterHorizon() {
  const W = 2880;
  const H = 360;
  const rand = mulberry32(505);
  const raster = createRaster(W, H);

  const target = 6400;
  let placed = 0;
  let tries = 0;
  while (placed < target && tries < target * 10) {
    tries++;
    const x = rand() * W;
    const y = rand() * H;

    // Gentle organic horizontal wave varying the horizon height
    const nx = x / W;
    const wave =
      0.72 +
      0.16 * Math.sin(nx * Math.PI * 2 * 1.5 + 0.6) +
      0.08 * Math.sin(nx * Math.PI * 2 * 3.7 + 2.1) +
      0.04 * Math.cos(nx * Math.PI * 2 * 6.3 + 0.3);

    // 0 at top, 1 at bottom edge
    const fromBottom = y / H;
    const heightLimit = 1 - wave; // higher wave = lower y threshold
    if (fromBottom < heightLimit * 0.2) continue;

    const normalized = clamp01((fromBottom - heightLimit * 0.2) / (1 - heightLimit * 0.2));
    const density = Math.pow(normalized, 2.35);
    if (rand() > density) continue;

    const radius = 0.62 + rand() * (0.45 + density * 0.42);
    const alpha = 0.12 + density * 0.42;
    raster.drawDot(x, y, radius, INK.r, INK.g, INK.b, alpha);
    placed++;
  }

  return encodePNG(W, H, raster.data);
}

// ---------------------------------------------------------------------------
// 6. paper-stipple.png (512 × 512, seed 606)
//    Seamless global ultra-fine cotton-rag stipple tile for every page
// ---------------------------------------------------------------------------
function generatePaperStipple() {
  const W = 512;
  const H = 512;
  const rand = mulberry32(606);
  const raster = createRaster(W, H);

  // Subtle tileable scatter of ultra-fine carbon dots + rare micro-specks
  const count = 2600;
  for (let i = 0; i < count; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const isAccent = rand() < 0.03;
    const color = isAccent ? VERMILION : INK;
    const radius = 0.45 + Math.pow(rand(), 2.2) * 0.72;
    const alpha = isAccent ? 0.14 + rand() * 0.14 : 0.07 + Math.pow(rand(), 1.5) * 0.16;

    // Wrap across edges for seamless tiling
    for (const ox of [-W, 0, W]) {
      for (const oy of [-H, 0, H]) {
        const px = x + ox;
        const py = y + oy;
        if (px >= -2 && px <= W + 2 && py >= -2 && py <= H + 2) {
          raster.drawDot(px, py, radius, color.r, color.g, color.b, alpha);
        }
      }
    }
  }

  return encodePNG(W, H, raster.data);
}

// ---------------------------------------------------------------------------
// 7. section-wash.png (1280 × 440, seed 707)
//    Sweeping organic topographic stipple wash for method/contact/case/404
// ---------------------------------------------------------------------------
function generateSectionWash() {
  const W = 1280;
  const H = 440;
  const rand = mulberry32(707);
  const raster = createRaster(W, H);

  const target = 5200;
  let placed = 0;
  let tries = 0;
  while (placed < target && tries < target * 12) {
    tries++;
    const x = rand() * W;
    const y = rand() * H;
    const nx = x / W;
    const ny = y / H;

    // Dual organic lobes fading softly away from the right-center and bottom
    const d1 = Math.hypot((nx - 0.82) * 1.45, (ny - 0.34) * 1.55);
    const d2 = Math.hypot((nx - 0.24) * 1.65, (ny - 0.82) * 1.9);
    const field = Math.max(
      Math.pow(clamp01(1 - d1), 1.85),
      Math.pow(clamp01(1 - d2), 2.1) * 0.72,
    );
    const contour = 0.72 + 0.28 * Math.sin(nx * 14 + Math.cos(ny * 8) * 1.8);
    const density = field * contour;
    if (rand() > density) continue;

    const isVermilion = d1 < 0.42 && rand() < 0.14;
    const color = isVermilion ? VERMILION : INK;
    const radius = 0.6 + rand() * (0.55 + density * 0.45);
    const alpha = (isVermilion ? 0.16 : 0.13) + density * (isVermilion ? 0.28 : 0.38);
    raster.drawDot(x, y, radius, color.r, color.g, color.b, alpha);
    placed++;
  }

  return encodePNG(W, H, raster.data);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
const plates = [
  { name: 'celestial-sphere.png', generate: generateCelestialSphere },
  { name: 'hero-engraving.png', generate: generateHeroEngraving },
  { name: 'work-vignette.png', generate: generateWorkVignette },
  { name: 'atlas-halos.png', generate: generateAtlasHalos },
  { name: 'footer-horizon.png', generate: generateFooterHorizon },
  { name: 'paper-stipple.png', generate: generatePaperStipple },
  { name: 'section-wash.png', generate: generateSectionWash },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

let totalBytes = 0;
for (const plate of plates) {
  const buf = plate.generate();
  const outPath = path.join(OUT_DIR, plate.name);
  fs.writeFileSync(outPath, buf);
  totalBytes += buf.length;
  console.log(`${plate.name.padEnd(22)} ${String(buf.length).padStart(7)} bytes (${(buf.length / 1024).toFixed(2)} KB)`);
}

console.log('------------------------------------------------');
console.log(`Total:                 ${String(totalBytes).padStart(7)} bytes (${(totalBytes / 1024).toFixed(2)} KB)`);
if (totalBytes > 360 * 1024) {
  console.error(`ERROR: Total size exceeds 360 KB budget!`);
  process.exit(1);
}

/**
 * Pure deterministic fluid-curtain mathematics and binary/code stream generator
 * for the Bond-style pouring liquid code ("blood") replacement.
 */

export interface DripRivuleSpec {
  /** Normalized horizontal center 0..1 */
  xNorm: number;
  /** Gaussian width of the viscous finger */
  width: number;
  /** Extra downward lead relative to main wavefront (in frame height units) */
  leadAmplitude: number;
  /** Secondary oscillation phase */
  phase: number;
  /** Slight downward flow speed multiplier */
  speed: number;
}

export interface CodeColumnSpec {
  /** Normalized horizontal position 0..1 */
  xNorm: number;
  /** Font size multiplier (for multi-depth parallax layers) */
  scale: number;
  /** Downward liquid scroll velocity in rows/sec */
  flowSpeed: number;
  /** Layer depth: 0 = deep translucent background, 1 = midground, 2 = bright foreground */
  layer: 0 | 1 | 2;
  /** Deterministic seed offset into the code token stream */
  tokenSeed: number;
  /** Column brightness variation */
  alphaWeight: number;
}

/** Curated cinema-grade compact binary & hex tokens (strictly 1-2 chars so columns never overlap) */
export const CODE_TOKENS: readonly string[] = [
  '0', '1', '0', '1', '1', '0', '0', '1', '1', '0',
  '0', '1', '1', '0', '0', '1', '1', '0', '0', '1',
  '28', 'FF', '00', '7F', 'A4', 'C8', '1E', '0x',
  '>>', '<<', '&&', '||', '!=', '::', '{}', '[]',
  '01', '10', '11', '00',
];

/** Deterministic PRNG (Mulberry32) so tests and playback are reproducible */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates organic viscous drip rivulets modeled after the iconic heavy liquid
 * drape in Daniel Craig Bond openings (heavier lobes near center-left, center,
 * and right-of-center with smaller secondary tendrils between them).
 */
export function createDripRivulets(seed = 7007): DripRivuleSpec[] {
  const rng = mulberry32(seed);
  // Hand-tuned primary cinema lobes + procedural secondary drips
  const primaryLobes: DripRivuleSpec[] = [
    { xNorm: 0.14, width: 0.065, leadAmplitude: 0.14, phase: 0.4, speed: 1.08 },
    { xNorm: 0.31, width: 0.085, leadAmplitude: 0.21, phase: 1.7, speed: 1.15 },
    { xNorm: 0.48, width: 0.075, leadAmplitude: 0.25, phase: 2.9, speed: 1.22 },
    { xNorm: 0.64, width: 0.082, leadAmplitude: 0.19, phase: 4.1, speed: 1.12 },
    { xNorm: 0.83, width: 0.070, leadAmplitude: 0.16, phase: 5.3, speed: 1.06 },
  ];

  const secondary: DripRivuleSpec[] = [];
  for (let i = 0; i < 11; i++) {
    secondary.push({
      xNorm: 0.04 + (i / 10) * 0.92 + (rng() - 0.5) * 0.05,
      width: 0.018 + rng() * 0.026,
      leadAmplitude: 0.05 + rng() * 0.12,
      phase: rng() * Math.PI * 2,
      speed: 0.95 + rng() * 0.35,
    });
  }

  return [...primaryLobes, ...secondary];
}

/**
 * Generates multi-layer parallax vertical columns of binary/code streams.
 */
export function createCodeColumns(columnCount = 72, seed = 42007): CodeColumnSpec[] {
  const rng = mulberry32(seed);
  const cols: CodeColumnSpec[] = [];

  for (let i = 0; i < columnCount; i++) {
    const xNorm = (i + 0.5) / columnCount;
    const layerRoll = rng();
    const layer: 0 | 1 | 2 = layerRoll < 0.35 ? 0 : layerRoll < 0.78 ? 1 : 2;

    const scale = layer === 0 ? 0.78 : layer === 1 ? 1.0 : 1.22;
    const baseSpeed = layer === 0 ? 6.5 : layer === 1 ? 10.5 : 14.5;

    cols.push({
      xNorm,
      scale,
      flowSpeed: baseSpeed * (0.75 + rng() * 0.5),
      layer,
      tokenSeed: Math.floor(rng() * 10000),
      alphaWeight: 0.55 + rng() * 0.45,
    });
  }

  return cols;
}

/**
 * Computes the normalized vertical position `yNorm` (0 = top of frame, 1 = bottom)
 * of the undulating viscous liquid wavefront at horizontal coordinate `xNorm` (0..1).
 *
 * - At `progress === 0`, returns <= 0 (completely hidden above top edge).
 * - At `progress === 1`, returns >= 1.08 (completely flooded past bottom edge).
 * - Between 0 and 1, produces a smooth, heavy multi-harmonic Bond-blood-style wave
 *   with glossy viscous rivulets racing ahead of the main sheet.
 */
export function computeWaveFrontY(
  xNorm: number,
  progress: number,
  time: number,
  rivulets: readonly DripRivuleSpec[]
): number {
  if (progress <= 0) return -0.04;

  // Base curtain elevation travels from -0.06 to +1.18 so even the slowest trough clears the bottom
  const baseY = -0.06 + progress * 1.24;

  // Amplitude of undulations ramps in quickly as fluid enters and flattens slightly after passing bottom
  const envelope = Math.sin(Math.min(1, progress * 1.05) * Math.PI);
  const activeMask = Math.min(1, progress * 3.8) * (0.35 + 0.65 * envelope);

  // Broad heavy fluid swell across screen width
  const macroWave =
    Math.sin(xNorm * Math.PI * 3.2 + 0.7 + time * 0.45) * 0.048 +
    Math.sin(xNorm * Math.PI * 6.8 - time * 0.65) * 0.022 +
    Math.cos(xNorm * Math.PI * 11.4 + time * 0.32) * 0.011;

  // Viscous dripping tendrils (Gaussian lobes that elongate downward like thick paint/blood)
  let rivuletPull = 0;
  for (let i = 0; i < rivulets.length; i++) {
    const r = rivulets[i];
    const dx = xNorm - r.xNorm;
    const gauss = Math.exp(-(dx * dx) / (2 * r.width * r.width));
    const stretch = 0.75 + 0.25 * Math.sin(time * 1.4 * r.speed + r.phase);
    rivuletPull += gauss * r.leadAmplitude * stretch;
  }

  // Slightly faster center-gravity bulge (classic cinema curtain weight)
  const centerBias = Math.exp(-Math.pow((xNorm - 0.5) / 0.42, 2)) * 0.055;

  return baseY + (macroWave + rivuletPull + centerBias) * activeMask;
}

/**
 * Picks a deterministic binary or code glyph for a given column & vertical row index.
 * Foreground columns emphasize crisp binary `0`/`1` and occasional `028`/hex tokens;
 * deeper layers mix crisp hex and low-level code tokens for cinematic density.
 */
export function pickCodeGlyph(
  columnSeed: number,
  rowIndex: number,
  isLeadingTip: boolean
): string {
  const hash = Math.imul(columnSeed ^ (rowIndex * 374761393), 668265263) >>> 0;
  if (isLeadingTip) {
    // Leading meniscus droplets read cleanly as crisp glowing binary digits
    return (hash & 1) === 0 ? '0' : '1';
  }
  // 65% pure crisp binary (0/1), 35% hex & compact code tokens
  if (hash % 100 < 65) {
    return (hash & 2) === 0 ? '0' : '1';
  }
  return CODE_TOKENS[hash % CODE_TOKENS.length];
}

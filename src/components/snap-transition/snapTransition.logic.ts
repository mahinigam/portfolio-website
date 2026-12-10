import type { SnapTransitionConfig, WindDirection } from './snapTransition.config.ts';
import { DEFAULT_SNAP_TRANSITION_CONFIG } from './snapTransition.config.ts';

export interface WindVector {
  x: number;
  y: number;
}

export interface ParticleGrid {
  cols: number;
  rows: number;
  total: number;
}

export const MIN_INK_DENSITY = 0.4;
export const MAX_INK_DENSITY = 2;

export function clampInkDensity(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SNAP_TRANSITION_CONFIG.inkDensity;
  return Math.max(MIN_INK_DENSITY, Math.min(MAX_INK_DENSITY, value));
}

export function mergeSnapConfig(
  overrides?: Partial<SnapTransitionConfig>
): SnapTransitionConfig {
  const merged = {
    ...DEFAULT_SNAP_TRANSITION_CONFIG,
    ...overrides,
  };
  return {
    ...merged,
    inkDensity: clampInkDensity(merged.inkDensity),
  };
}

/**
 * Tuning hook: `?ink=1.4` makes the black cloud heavier without editing shader
 * constants or rebuilding. The value is clamped, and an absent/invalid param
 * changes nothing.
 */
export function readSnapUrlOverrides(
  search: string
): Partial<SnapTransitionConfig> {
  if (!search) return {};
  const raw = new URLSearchParams(search).get('ink');
  if (raw === null) return {};
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return {};
  return { inkDensity: clampInkDensity(value) };
}

export function parseHexColor01(
  hex: string,
  fallback: [number, number, number] = [0.027, 0.216, 0.212]
): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255,
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255,
    ];
  }
  return fallback;
}

export function computeWindVector(
  direction: WindDirection,
  angleDeg: number
): WindVector {
  const rad = (angleDeg * Math.PI) / 180;
  const horizontalSign = direction === 'right-to-left' ? -1 : 1;
  const x = Math.cos(rad) * horizontalSign;
  const y = Math.sin(rad);
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

export function computeParticleGrid(
  viewportWidth: number,
  config: Pick<SnapTransitionConfig, 'desktopParticleCols' | 'desktopParticleRows'>
): ParticleGrid {
  const scale = viewportWidth < 640 ? 0.58 : viewportWidth < 1024 ? 0.78 : 1.0;
  const cols = Math.max(36, Math.round(config.desktopParticleCols * scale));
  const rows = Math.max(24, Math.round(config.desktopParticleRows * scale));
  return { cols, rows, total: cols * rows };
}

export function shouldRunSnapAnimation(prefersReducedMotion: boolean): boolean {
  return !prefersReducedMotion;
}

export function easeSnapProgress(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 1.45);
}

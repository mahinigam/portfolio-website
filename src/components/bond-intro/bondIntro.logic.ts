import type { BondIntroConfig } from './bondIntro.config.ts';
import { DEFAULT_BOND_INTRO_CONFIG } from './bondIntro.config.ts';

export interface IntroGateEnvironment {
  prefersReducedMotion: boolean;
  searchQuery: string;
  hasSeenInSession: boolean;
  isMobile?: boolean;
  forceReplay?: boolean;
}

export interface IntroGateDecision {
  shouldPlay: boolean;
  reason:
    | 'play'
    | 'forced_replay'
    | 'reduced_motion'
    | 'query_bypass'
    | 'mobile_device'
    | 'already_seen_in_session';
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export function mergeBondConfig(
  overrides?: DeepPartial<BondIntroConfig>
): BondIntroConfig {
  if (!overrides) return structuredClone(DEFAULT_BOND_INTRO_CONFIG);

  return {
    ...DEFAULT_BOND_INTRO_CONFIG,
    ...overrides,
    theme: {
      ...DEFAULT_BOND_INTRO_CONFIG.theme,
      ...overrides.theme,
    },
    branding: {
      ...DEFAULT_BOND_INTRO_CONFIG.branding,
      ...overrides.branding,
    },
    timing: {
      ...DEFAULT_BOND_INTRO_CONFIG.timing,
      ...overrides.timing,
    },
  };
}

export function shouldSkipFromQuery(searchQuery: string): boolean {
  if (!searchQuery) return false;
  const params = new URLSearchParams(searchQuery);
  const val = params.get('skipIntro') ?? params.get('noIntro');
  return val === '1' || val === 'true' || val === '';
}

export const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function evaluateIntroGate(
  env: IntroGateEnvironment,
  config: Pick<BondIntroConfig, 'playOncePerSession'> &
    Partial<Pick<BondIntroConfig, 'disableOnMobile'>>
): IntroGateDecision {
  if (env.forceReplay) {
    return { shouldPlay: true, reason: 'forced_replay' };
  }
  if (env.prefersReducedMotion) {
    return { shouldPlay: false, reason: 'reduced_motion' };
  }
  if (shouldSkipFromQuery(env.searchQuery)) {
    return { shouldPlay: false, reason: 'query_bypass' };
  }
  if (config.disableOnMobile && env.isMobile) {
    return { shouldPlay: false, reason: 'mobile_device' };
  }
  if (config.playOncePerSession && env.hasSeenInSession) {
    return { shouldPlay: false, reason: 'already_seen_in_session' };
  }
  return { shouldPlay: true, reason: 'play' };
}

/**
 * Pure hex parser (#RGB or #RRGGBB -> normalized [0..1] RGB tuple).
 * Used as a deterministic fallback and tested directly in Node.
 */
export function parseHexToRgb01(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16) / 255;
    const g = parseInt(cleaned[1] + cleaned[1], 16) / 255;
    const b = parseInt(cleaned[2] + cleaned[2], 16) / 255;
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16) / 255;
    const g = parseInt(cleaned.slice(2, 4), 16) / 255;
    const b = parseInt(cleaned.slice(4, 6), 16) / 255;
    return [r, g, b];
  }
  return null;
}

/**
 * Resolves ANY valid CSS Color 4 input (hex, rgb, hsl, oklch, var(--token))
 * into WebGL-ready normalized [r, g, b] floats in the browser.
 */
export function resolveCssColorToRgb01(
  colorInput: string,
  fallbackHex = '#38bdf8'
): [number, number, number] {
  const directHex = parseHexToRgb01(colorInput);
  if (directHex) return directHex;

  if (typeof document !== 'undefined') {
    try {
      const probe = document.createElement('span');
      probe.style.color = colorInput;
      probe.style.display = 'none';
      document.documentElement.appendChild(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();

      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.fillStyle = computed || colorInput;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return [r / 255, g / 255, b / 255];
      }
    } catch {
      // Fall through to deterministic fallback
    }
  }

  return parseHexToRgb01(fallbackHex) ?? [0.22, 0.74, 0.97];
}

/** Computes the exact zoom radius needed to guarantee the iris clears all 4 viewport corners. */
export function computeExitZoomRadius(width: number, height: number): number {
  const safeW = Math.max(width, 1);
  const safeH = Math.max(height, 1);
  const unit = Math.min(safeW, safeH);
  const halfDiag = Math.hypot(safeW * 0.5, safeH * 0.5) / unit;
  return halfDiag * 1.18;
}

/** Fallback intro audio length (seconds) when the media element duration is unavailable. */
export const INTRO_AUDIO_FALLBACK_SEC = 13.0;
/** Default fade-out window (seconds) applied to the last stretch of the intro music. */
export const INTRO_AUDIO_FADE_OUT_SEC = 2.7;
/** Final stretch (seconds) where the music is driven to near-silence. */
export const INTRO_AUDIO_SILENT_TAIL_SEC = 0.5;

/**
 * Music fade multiplier for a given intro playback time.
 * Full volume (1) before the fade window, then a squared curve across the window,
 * with a steeper cubic crush over the final silent tail so the last half-second
 * is effectively inaudible. Returns 0 at and after the end of the track.
 */
export function computeMusicFade(
  introSec: number,
  audioEndSec: number,
  fadeOutSec: number = INTRO_AUDIO_FADE_OUT_SEC,
  silentTailSec: number = INTRO_AUDIO_SILENT_TAIL_SEC
): number {
  const end = Number.isFinite(audioEndSec) && audioEndSec > 0
    ? audioEndSec
    : INTRO_AUDIO_FALLBACK_SEC;
  const fadeCandidate = Number.isFinite(fadeOutSec)
    ? fadeOutSec
    : INTRO_AUDIO_FADE_OUT_SEC;
  const fade = fadeCandidate > 0 ? Math.min(fadeCandidate, end) : 0;
  if (fade === 0 || introSec <= end - fade) return 1;

  const remainingSec = Math.max(0, end - introSec);
  const base = Math.min(1, remainingSec / fade) ** 2;

  const tailCandidate = Number.isFinite(silentTailSec)
    ? silentTailSec
    : INTRO_AUDIO_SILENT_TAIL_SEC;
  const tail = tailCandidate > 0 ? Math.min(tailCandidate, fade) : 0;
  if (tail === 0) return base;

  const tailGain = Math.min(1, remainingSec / tail) ** 3;
  return base * tailGain;
}

export interface BondIntroTheme {
  /**
   * Primary accent color inside the center aperture (reticle, glow, steel rim bounce).
   * Supports hex, rgb(), oklch(), or Tailwind v4 CSS variables like "var(--color-accent)".
   */
  centerAccent: string;
  /**
   * Inner aperture backdrop color before the smooth iris zoom reveals your live hero.
   * Defaults to deep obsidian-slate; tune to your portfolio's hero background token.
   */
  centerBg: string;
  /** Text color for the monogram & designation inside the aperture. */
  centerText: string;
}

export interface BondIntroBranding {
  /** Large focal monogram/mark inside the lens (2–4 chars looks sharpest). */
  monogram: string;
  /** Name or display title revealed directly beneath the monogram. */
  title: string;
  /** Subtle tactical micro-label underneath (set to "" to hide). */
  designation: string;
}

export interface BondIntroTiming {
  /** Global playback speed multiplier (1.0 = ~13.0s total synced to intro audio). */
  speedMultiplier: number;
  /** Duration in seconds of the final smooth iris zoom-out (recommended: 1.5–2.7). */
  zoomDurationSec: number;
}

export interface BondIntroConfig {
  theme: BondIntroTheme;
  branding: BondIntroBranding;
  timing: BondIntroTiming;
  /** Play only once per browser tab session via sessionStorage. */
  playOncePerSession: boolean;
  /** Skip the intro automatically on mobile viewports (< 768px). */
  disableOnMobile: boolean;
  /** Storage key used when playOncePerSession is enabled. */
  sessionStorageKey: string;
  /** Enable procedural Web Audio cinema SFX and soundtrack (gracefully respects browser autoplay policy). */
  enableAudio: boolean;
  /** Optional path or URL to an intro music track synced with the timeline. */
  audioSrc: string | null;
  /** Master volume (0.0 to 1.0). */
  audioVolume: number;
  /** Length in seconds of the music fade-out at the very end of the intro (recommended: 2–3). */
  audioFadeOutSec: number;
  /** Intensity of 35mm celluloid film grain (0.0 to 0.1). */
  filmGrainIntensity: number;
  /** Show subtle bottom-right audio toggle and ESC skip hint. */
  showHudControls: boolean;
}

export const DEFAULT_BOND_INTRO_CONFIG: BondIntroConfig = {
  theme: {
    centerAccent: '#a1a1aa',
    centerBg: '#121214',
    centerText: '#e4e4e7',
  },
  branding: {
    monogram: 'MN',
    title: 'MAHI NIGAM',
    designation: '028 // PORTFOLIO ARCHIVE',
  },
  timing: {
    speedMultiplier: 1.0,
    zoomDurationSec: 1.5,
  },
  playOncePerSession: true,
  disableOnMobile: true,
  sessionStorageKey: 'portfolio_bond_intro_seen_v1',
  enableAudio: true,
  audioSrc: '/audio/bond-intro.mp3',
  audioVolume: 0.72,
  audioFadeOutSec: 2.7,
  filmGrainIntensity: 0.045,
  showHudControls: true,
};

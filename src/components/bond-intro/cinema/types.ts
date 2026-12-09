export type SequencePhase =
  | 'dots'
  | 'barrel_track'
  | 'turn_aim'
  | 'gunshot'
  | 'code_flow'
  | 'iris_drop'
  | 'finale';

export type CodeThemeId = 'crimson' | 'emerald' | 'silver';

export interface CodeTheme {
  id: CodeThemeId;
  label: string;
  swatch: string;
  /** Rich viscous liquid background glaze gradient stops (top -> mid -> meniscus) */
  glazeTop: string;
  glazeMid: string;
  glazeEdge: string;
  /** Ambient tint cast over the white aperture as liquid floods over it */
  apertureTint: string;
  /** Primary cascading code color */
  glyphPrimary: string;
  /** Secondary dimmer background layer code color */
  glyphSecondary: string;
  /** Luminous leading-edge droplet highlight color */
  glyphLeading: string;
  /** Specular glossy rim along the liquid meniscus curve */
  meniscusHighlight: string;
  /** Barrel metallic reflection tint during code flow */
  barrelLightHex: number;
}

export const CODE_THEMES: Record<CodeThemeId, CodeTheme> = {
  crimson: {
    id: 'crimson',
    label: 'Bond Crimson',
    swatch: '#a30d19',
    glazeTop: 'rgba(42, 1, 7, 0.96)',
    glazeMid: 'rgba(112, 4, 14, 0.92)',
    glazeEdge: 'rgba(168, 8, 24, 0.88)',
    apertureTint: 'rgba(150, 6, 20, 0.78)',
    glyphPrimary: 'rgba(255, 214, 208, 0.94)',
    glyphSecondary: 'rgba(198, 26, 40, 0.62)',
    glyphLeading: '#fff6f3',
    meniscusHighlight: 'rgba(255, 120, 132, 0.75)',
    barrelLightHex: 0xb01022,
  },
  emerald: {
    id: 'emerald',
    label: 'Cipher Emerald',
    swatch: '#10b981',
    glazeTop: 'rgba(2, 26, 16, 0.95)',
    glazeMid: 'rgba(5, 68, 42, 0.88)',
    glazeEdge: 'rgba(12, 118, 74, 0.80)',
    apertureTint: 'rgba(10, 128, 78, 0.68)',
    glyphPrimary: 'rgba(167, 243, 208, 0.94)',
    glyphSecondary: 'rgba(16, 185, 129, 0.52)',
    glyphLeading: '#ecfdf5',
    meniscusHighlight: 'rgba(110, 231, 183, 0.72)',
    barrelLightHex: 0x10b981,
  },
  silver: {
    id: 'silver',
    label: 'Skyfall Steel',
    swatch: '#94a3b8',
    glazeTop: 'rgba(8, 13, 22, 0.95)',
    glazeMid: 'rgba(24, 38, 58, 0.88)',
    glazeEdge: 'rgba(54, 80, 112, 0.82)',
    apertureTint: 'rgba(52, 82, 116, 0.66)',
    glyphPrimary: 'rgba(226, 238, 250, 0.94)',
    glyphSecondary: 'rgba(148, 178, 212, 0.54)',
    glyphLeading: '#ffffff',
    meniscusHighlight: 'rgba(203, 224, 248, 0.76)',
    barrelLightHex: 0x7da6d8,
  },
};

export interface SweepingDot {
  id: number;
  xNorm: number;
  yNorm: number;
  radiusNorm: number;
  opacity: number;
  isLead: boolean;
  /** Optical lens focus amount: 1 = razor-sharp focus, 0 = soft out-of-focus bokeh blur */
  focusAmount: number;
}

export interface TimelineState {
  time: number;
  duration: number;
  normalizedTime: number;
  phase: SequencePhase;

  /** Sweeping Craig-era white dots (active in early sequence) */
  dots: SweepingDot[];

  /** 3D Rifled Barrel visibility & kinematics */
  barrelOpacity: number;
  /** Aperture center in normalized cinema frame coords (0..1) */
  apertureX: number;
  apertureY: number;
  /** Aperture radius as fraction of cinema frame height */
  apertureRadiusH: number;
  /** Perspective barrel yaw (-1..+1) as barrel pans right -> center */
  barrelYaw: number;
  /** Subtle helical roll angle in radians */
  barrelRoll: number;
  /** Extra camera FOV punch on recoil */
  barrelFovKick: number;

  /** Subject choreography inside the white aperture */
  subjectOpacity: number;
  /** Horizontal offset relative to aperture center in aperture-radius units */
  subjectOffsetX: number;
  /** Walk gait cycle phase in radians */
  walkCycle: number;
  /** Walk stride amplitude (1 while striding, 0 when planted) */
  walkIntensity: number;
  /** Turn-to-camera aim transition (0 = profile walk, 1 = full Craig aim stance) */
  turnAimProgress: number;
  /** Recoil kickback after gunshot (0..1) */
  gunRecoil: number;

  /** Muzzle flash & shockwave optics */
  muzzleFlash: number;
  lensStreak: number;
  barrelFlashBoost: number;
  shakeX: number;
  shakeY: number;
  smokeProgress: number;

  /** Flowing binary/code liquid curtain ("blood" replacement) */
  codeFlowProgress: number; // 0 = above frame, 1 = completely flooded
  codeCurtainOpacity: number;
  /** Smooth fadeout of code curtain only at very end if desired */
  finaleOpacity: number;
  /** Iris collapse factor (1 = full aperture, 0 = vanished pinpoint) */
  irisScale: number;
}

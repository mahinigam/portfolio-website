export type WindDirection = 'left-to-right' | 'right-to-left';

export interface SnapTransitionConfig {
  /** Length of the disintegration sweep in milliseconds. */
  durationMs: number;
  /** Minimum time the crackle edge charges before the sweep begins. */
  minIgnitionMs: number;
  windDirection: WindDirection;
  windAngleDeg: number;
  krackleEdgeColor: string;
  krackleEdgeIntensity: number;
  krackleStepFps: number;
  desktopParticleCols: number;
  desktopParticleRows: number;
  fallbackDustColor: string;
  /**
   * Multiplier for the black ink mass in the ignition band and the tear seam.
   * 1 = the authored density; >1 fuses the blobs into a heavier cloud without
   * touching the teal rim or the bright sparks. Overridable with `?ink=` while
   * tuning.
   */
  inkDensity: number;
}

export const DEFAULT_SNAP_TRANSITION_CONFIG: SnapTransitionConfig = {
  durationMs: 400,
  minIgnitionMs: 60,
  windDirection: 'left-to-right',
  windAngleDeg: 16,
  krackleEdgeColor: '#073736',
  krackleEdgeIntensity: 0.78,
  krackleStepFps: 16,
  desktopParticleCols: 120,
  desktopParticleRows: 72,
  fallbackDustColor: '#1e293b',
  inkDensity: 1,
};

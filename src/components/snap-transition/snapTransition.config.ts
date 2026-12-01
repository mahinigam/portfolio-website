export type WindDirection = 'left-to-right' | 'right-to-left';

export interface SnapTransitionConfig {
  durationMs: number;
  captureTimeoutMs: number;
  windDirection: WindDirection;
  windAngleDeg: number;
  krackleEdgeColor: string;
  krackleEdgeIntensity: number;
  krackleStepFps: number;
  desktopParticleCols: number;
  desktopParticleRows: number;
  fallbackDustColor: string;
}

export const DEFAULT_SNAP_TRANSITION_CONFIG: SnapTransitionConfig = {
  durationMs: 640,
  captureTimeoutMs: 95,
  windDirection: 'left-to-right',
  windAngleDeg: 16,
  krackleEdgeColor: '#073736',
  krackleEdgeIntensity: 0.78,
  krackleStepFps: 16,
  desktopParticleCols: 120,
  desktopParticleRows: 72,
  fallbackDustColor: '#1e293b',
};

import {
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuint,
  lerp,
  SEQUENCE_BEATS,
  smoothstep,
} from './timeline.ts';

/**
 * Start and end times (seconds) for the seamless cinematic handoff from the
 * Bond gun-barrel crimson code curtain into the live portfolio home screen.
 *
 * Ends cleanly before TOTAL_DURATION (13.0s) so visuals reach 100% clarity
 * while the final orchestral audio tail decays smoothly into silence.
 */
export const REVEAL_HANDOFF_BEATS = {
  START: SEQUENCE_BEATS.DISSOLVE_START, // 10.5s
  END: 12.65,
  INTERACTIVE_PROGRESS: 0.35, // ~11.25s — user can already interact with home screen
} as const;

export interface RevealHandoffState {
  /** Whether the handoff phase has started (time >= START). */
  active: boolean;
  /** Whether the visual reveal has completely cleared the viewport (time >= END). */
  complete: boolean;
  /** Normalized handoff progress in [0..1]. */
  progress: number;
  /**
   * Effective timeline evaluation time for subject/barrel/wavefront geometry.
   * Clamped at IRIS_DROP_START so the barrel stays centered instead of dropping.
   */
  geometryTime: number;
  /**
   * Continuous flowing time for binary code columns and liquid shimmer.
   * Never freezes dead — gently decelerates with viscous inertia during reveal.
   */
  codeFlowTime: number;
  /**
   * Opacity of the subject silhouette & 3D rifled barrel layers underneath the
   * crimson code curtain (1 -> 0 smoothly as the iris portal opens).
   */
  underlayOpacity: number;
  /**
   * Subtle camera dolly-forward scale on the 3D barrel & subject layer as the
   * viewer glides through the aperture into the portfolio (1.0 -> 1.18).
   */
  barrelDollyScale: number;
  /**
   * Radius of the expanding feathered optical iris punch-out, normalized to
   * the viewport corner radius (`maxCornerDist`).
   * Starts at 0 and expands past 1.32 so the soft feather completely clears
   * every viewport corner regardless of aspect ratio.
   */
  irisClearFraction: number;
  /**
   * Radial feather width as a fraction of viewport corner distance.
   * Starts tighter around the gun-barrel aperture and softens organically as
   * the iris widens.
   */
  irisFeatherFraction: number;
  /**
   * Intensity [0..1] of the warm crimson-vermilion (#C93D1F) to editorial paper
   * (#ECEBE7) luminous rim halo riding along the retreating liquid iris edge.
   */
  rimHaloIntensity: number;
  /**
   * Chromatic warming factor [0..1] shifting the deep Bond crimson toward the
   * portfolio's warm vermilion-crimson accent as daylight emerges.
   */
  chromaticWarmth: number;
  /**
   * Global opacity of the crimson code curtain & vignette layer (1 -> 0).
   */
  curtainAlpha: number;
  /**
   * Retraction progress [0..1] of the 2.39:1 top and bottom cinema letterbox
   * bars gliding smoothly off-screen to unveil the full viewport.
   */
  letterboxRetract: number;
  /**
   * Whether the overlay should release pointer events so the revealed home
   * screen is immediately interactive.
   */
  releasePointerEvents: boolean;
}

/**
 * Pure deterministic evaluator for every parameter of the seamless cinematic
 * transition between the Bond gun-barrel intro and the live home screen.
 */
export function evaluateRevealHandoff(rawTimeSec: number): RevealHandoffState {
  const time = Math.max(0, rawTimeSec);
  const start = REVEAL_HANDOFF_BEATS.START;
  const end = REVEAL_HANDOFF_BEATS.END;
  const duration = end - start;

  const geometryTime = Math.min(time, SEQUENCE_BEATS.IRIS_DROP_START);

  if (time < start) {
    return {
      active: false,
      complete: false,
      progress: 0,
      geometryTime,
      codeFlowTime: time,
      underlayOpacity: 1,
      barrelDollyScale: 1,
      irisClearFraction: 0,
      irisFeatherFraction: 0.16,
      rimHaloIntensity: 0,
      chromaticWarmth: 0,
      curtainAlpha: 1,
      letterboxRetract: 0,
      releasePointerEvents: false,
    };
  }

  const progress = clamp01((time - start) / duration);
  const elapsed = Math.max(0, time - start);

  // Viscous deceleration integral: code continues drifting smoothly instead of
  // freezing at 10.25s, easing gently from 1.0x speed down to ~0.28x drift.
  const u = progress;
  const integralDecel =
    elapsed <= duration
      ? duration * (u - 0.72 * (u - 0.25 * Math.pow(1 - u, 4) + 0.25) * 0.6)
      : duration * 0.68 + (elapsed - duration) * 0.28;
  const codeFlowTime = start + Math.max(0, integralDecel);

  // Underlay (subject + 3D barrel) fades smoothly while gently dollying forward
  // as the camera passes through the aperture into the bright editorial page.
  const underlayFadeP = smoothstep(0.0, 0.34, progress);
  const underlayOpacity = 1 - easeInOutCubic(underlayFadeP);
  const barrelDollyScale = 1 + easeOutCubic(underlayFadeP) * 0.18;

  // Optical iris expands from the gun-barrel center across all 4 viewport corners.
  // Delayed by a tiny 0.03 beat so the warm paper light starts glowing first,
  // then accelerates smoothly with a filmic lens-opening curve.
  const irisP = smoothstep(0.02, 0.88, progress);
  const irisCurve = lerp(easeInOutCubic(irisP), easeOutQuint(irisP), 0.32);
  const irisClearFraction = irisCurve * 1.36;
  const irisFeatherFraction = lerp(0.18, 0.38, easeOutCubic(irisP));

  // Warm vermilion-to-paper optical halo peaks mid-expansion and dissolves cleanly.
  const haloIn = smoothstep(0.02, 0.24, progress);
  const haloOut = 1 - smoothstep(0.58, 0.92, progress);
  const rimHaloIntensity = haloIn * haloOut;

  // Chromatic alchemy: deep blood crimson subtly warms toward the portfolio's
  // #C93D1F vermilion accent as the iris unveils the daylight paper canvas.
  const chromaticWarmth = easeOutCubic(smoothstep(0.0, 0.65, progress));

  // Outer curtain & anamorphic vignette evaporate cleanly by progress = 1.0.
  const curtainFadeP = smoothstep(0.52, 0.98, progress);
  const curtainAlpha = 1 - easeInOutCubic(curtainFadeP);

  // 2.39:1 cinema letterbox bars glide off the top & bottom viewport edges.
  const letterboxP = smoothstep(0.04, 0.62, progress);
  const letterboxRetract = easeOutQuint(letterboxP);

  return {
    active: true,
    complete: progress >= 1,
    progress,
    geometryTime,
    codeFlowTime,
    underlayOpacity,
    barrelDollyScale,
    irisClearFraction,
    irisFeatherFraction,
    rimHaloIntensity,
    chromaticWarmth,
    curtainAlpha,
    letterboxRetract,
    releasePointerEvents: progress >= REVEAL_HANDOFF_BEATS.INTERACTIVE_PROGRESS,
  };
}

/**
 * Computes the exact pixel distance from an aperture center `(cx, cy)` to the
 * farthest viewport corner, guaranteeing the expanding optical iris clears the
 * entire frame on ultrawide, 16:9, square, and portrait mobile viewports.
 */
export function computeMaxCornerDistance(
  width: number,
  height: number,
  cx: number,
  cy: number
): number {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const dx = Math.max(cx, safeW - cx);
  const dy = Math.max(cy, safeH - cy);
  return Math.hypot(dx, dy);
}

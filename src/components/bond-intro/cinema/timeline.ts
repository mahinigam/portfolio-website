import type { SequencePhase, SweepingDot, TimelineState } from './types';

export const TOTAL_DURATION = 13.0;

export const SEQUENCE_BEATS = {
  DOTS_END: 3.35,
  BARREL_REVEAL_START: 2.95,
  BARREL_REVEAL_END: 3.52,
  TRACK_START: 3.35,
  TRACK_END: 6.8,
  TURN_START: 6.8,
  TURN_END: 7.75,
  GUNSHOT_TIME: 7.81,
  CODE_FLOW_START: 8.15,
  CODE_FLOW_FULL: 10.15,
  IRIS_DROP_START: 10.25,
  IRIS_COLLAPSE_START: 11.15,
  IRIS_COLLAPSE_END: 12.25,
  FINALE_START: 12.3,
  /**
   * The code curtain is fully covering the frame here, so this is where the
   * integrated intro stops the sequence and cross-dissolves straight into the
   * live home page instead of dropping/collapsing the aperture.
   */
  DISSOLVE_START: 10.5,
  /** Length in seconds of the cross-dissolve from the code curtain to the site. */
  DISSOLVE_DURATION: 1.4,
} as const;

export function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

export function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function easeOutQuint(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 5);
}

export function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
}

export function easeOutBack(t: number): number {
  const u = clamp01(t);
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

export function getPhaseAtTime(t: number): SequencePhase {
  if (t < SEQUENCE_BEATS.TRACK_START) return 'dots';
  if (t < SEQUENCE_BEATS.TURN_START) return 'barrel_track';
  if (t < SEQUENCE_BEATS.GUNSHOT_TIME) return 'turn_aim';
  if (t < SEQUENCE_BEATS.CODE_FLOW_START + 0.15) return 'gunshot';
  if (t < SEQUENCE_BEATS.IRIS_DROP_START) return 'code_flow';
  if (t < SEQUENCE_BEATS.FINALE_START) return 'iris_drop';
  return 'finale';
}

/**
 * Pure deterministic evaluator for every cinematic parameter of the Daniel Craig
 * style gun barrel sequence at elapsed time `rawTime` (seconds) over 13.0s total.
 */
export function evaluateTimeline(rawTime: number): TimelineState {
  const time = Math.max(0, Math.min(TOTAL_DURATION, rawTime));
  const phase = getPhaseAtTime(time);

  // ---------------------------------------------------------------------------
  // 1. EXTENDED, SILKY-SMOOTH BOND-MOVIE OPENING DOTS (0.00s -> 3.52s)
  // Pure pitch-black screen. Crisp white cinema circles glide smoothly and
  // unhurriedly from left to right across 7 rhythmic beats (~2.75s sweep).
  // The leading dot stays razor-sharp pure white while trailing out-of-focus
  // dots sit subtly low-key. Reaching the RIGHT EDGE (0.87), the bright dot
  // expands smoothly into the gun barrel to begin the walk.
  // ---------------------------------------------------------------------------
  const dotCount = 7;
  const dots: SweepingDot[] = [];
  const leadStopX = 0.87; // right edge of screen where gun barrel pops open
  const firstDotX = 0.08;
  const stepX = (leadStopX - firstDotX) / (dotCount - 1);
  const baseDotRadiusH = 0.061;
  const beatInterval = 0.445; // extended, ultra-smooth cinema-paced sweep across screen
  const firstBeatTime = 0.08;

  // Silky continuous forward focus wave LEFT -> RIGHT (0 -> 6) matched to the extended cadence
  const sweepNorm = clamp01((time - firstBeatTime) / ((dotCount - 1) * beatInterval));
  const focusWaveIndex = sweepNorm * (dotCount - 1);

  if (time < SEQUENCE_BEATS.BARREL_REVEAL_END + 0.12) {
    for (let i = 0; i < dotCount; i++) {
      const isRightEdgeDot = i === dotCount - 1;
      const appearTime = firstBeatTime + i * beatInterval;
      const localT = time - appearTime;
      // Right side stays pure pitch black until each advancing dot actually arrives
      if (localT < 0) continue;

      const targetX = firstDotX + i * stepX;
      // Extra-smooth forward glide tuned to the extended beat window
      const slideU = clamp01(localT / (beatInterval * 1.18));
      const slideIn = lerp(easeOutCubic(slideU), easeInOutSine(slideU), 0.35);
      const startX = i === 0 ? -0.05 : targetX - stepX * 0.92;
      const xNorm = lerp(startX, targetX, slideIn);

      // Leading dot stays brilliantly sharp white while it leads; the moment the next dot
      // glides out ahead, this dot smoothly recedes into faint out-of-focus 35mm bokeh
      const distBehind = Math.max(0, focusWaveIndex - i);
      const defocusLag = Math.max(0, distBehind - 0.45);
      const rawFocus = Math.exp(-Math.pow(defocusLag / 0.36, 2));

      if (isRightEdgeDot) {
        // Right-edge dot (id = 6) glides smoothly to x = 0.87 in sharp bright white,
        // then blooms open into the gun barrel aperture!
        const expandP = smoothstep(
          SEQUENCE_BEATS.BARREL_REVEAL_START,
          SEQUENCE_BEATS.BARREL_REVEAL_END,
          time
        );
        const radiusNorm = lerp(baseDotRadiusH, 0.282, easeOutQuint(expandP));
        const enterFade = smoothstep(0, 0.11, localT);
        const fadeOut =
          1 - smoothstep(SEQUENCE_BEATS.BARREL_REVEAL_END - 0.16, SEQUENCE_BEATS.BARREL_REVEAL_END + 0.04, time);
        const opacity = enterFade * fadeOut;
        const focusAmount = 1;

        if (opacity > 0.001) {
          dots.push({
            id: i,
            xNorm,
            yNorm: 0.465,
            radiusNorm,
            opacity,
            isLead: true,
            focusAmount,
          });
        }
      } else {
        const enterFade = smoothstep(0, 0.11, localT);
        // Out-of-focus trailing dots recede subtly so the bright lead dot dominates
        const defocusedOpacity = Math.max(0.11, 0.36 - distBehind * 0.065);
        const focusLuminance = lerp(defocusedOpacity, 1.0, rawFocus);
        const clearDelay = i * 0.04;
        const clearFade = 1 - smoothstep(2.86 + clearDelay, 3.3 + clearDelay, time);
        const opacity = enterFade * focusLuminance * clearFade;
        const focusAmount = clamp01(rawFocus * (1 - smoothstep(2.82, 3.04, time)));

        if (opacity > 0.006) {
          dots.push({
            id: i,
            xNorm,
            yNorm: 0.465,
            radiusNorm: baseDotRadiusH,
            opacity,
            isLead: false,
            focusAmount,
          });
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 2. 3D RIFLED BARREL POSITION, APERTURE, YAW & DROP
  // ---------------------------------------------------------------------------
  const barrelReveal = smoothstep(
    SEQUENCE_BEATS.BARREL_REVEAL_START + 0.14,
    SEQUENCE_BEATS.BARREL_REVEAL_END,
    time
  );

  // Tracking at a steady, natural walking speed from right edge (0.87) directly into dead center (0.50)
  // without stalling early near center so he stops cleanly at 0.50 and immediately pivots!
  const trackLinear = clamp01(
    (time - SEQUENCE_BEATS.TRACK_START) /
      (SEQUENCE_BEATS.TRACK_END - SEQUENCE_BEATS.TRACK_START)
  );
  const trackEased = lerp(trackLinear, easeInOutSine(trackLinear), 0.14);
  let apertureX = lerp(leadStopX, 0.5, trackEased);
  let apertureY = 0.465;

  // Subtle organic camera tracking breathing while panning
  const walkMotionMask =
    smoothstep(SEQUENCE_BEATS.TRACK_START + 0.05, SEQUENCE_BEATS.TRACK_START + 0.4, time) *
    (1 - smoothstep(SEQUENCE_BEATS.TRACK_END - 0.3, SEQUENCE_BEATS.TRACK_END + 0.08, time));
  apertureY += Math.sin(time * 2.6) * 0.0035 * walkMotionMask;

  // Barrel yaw & roll tracking smoothly from right edge to center
  let barrelYaw = lerp(0.3, 0, trackEased);
  let barrelRoll = lerp(-0.22, 0.08, trackEased);

  // Iris drop & sway after code curtain floods the frame (10.32s -> 12.30s)
  const dropP = smoothstep(
    SEQUENCE_BEATS.IRIS_DROP_START,
    SEQUENCE_BEATS.IRIS_COLLAPSE_END,
    time
  );
  const dropEased = easeInOutCubic(dropP);
  if (dropP > 0) {
    apertureY += dropEased * 0.21;
    apertureX += Math.sin(dropEased * Math.PI * 1.45) * 0.055 * (1 - dropEased * 0.4);
    barrelYaw += Math.sin(dropEased * Math.PI) * 0.14;
    barrelRoll += dropEased * 0.35;
  }

  // Iris collapse from full aperture to pinpoint (11.25s -> 12.30s)
  const collapseP = smoothstep(
    SEQUENCE_BEATS.IRIS_COLLAPSE_START,
    SEQUENCE_BEATS.IRIS_COLLAPSE_END,
    time
  );
  const irisScale = 1 - easeInOutCubic(collapseP);

  // Base aperture radius as fraction of frame height (cleanly framed above bottom cinema dock)
  const apertureRadiusH =
    lerp(
      baseDotRadiusH,
      0.282,
      easeOutQuint(
        smoothstep(SEQUENCE_BEATS.BARREL_REVEAL_START, SEQUENCE_BEATS.BARREL_REVEAL_END, time)
      )
    ) * irisScale;

  // Barrel fades out gracefully as the liquid code overtakes the screen & drops
  const barrelDropFade =
    1 - smoothstep(SEQUENCE_BEATS.IRIS_DROP_START - 0.12, SEQUENCE_BEATS.IRIS_COLLAPSE_START + 0.35, time);
  const barrelOpacity = barrelReveal * barrelDropFade;

  // ---------------------------------------------------------------------------
  // 3. SUBJECT SILHOUETTE CHOREOGRAPHY (RELAXED STROLL -> SMOOTH CLASSY TURN -> AIM)
  // ---------------------------------------------------------------------------
  const subjectOpacity =
    smoothstep(SEQUENCE_BEATS.BARREL_REVEAL_START + 0.16, SEQUENCE_BEATS.BARREL_REVEAL_START + 0.38, time) *
    (1 - smoothstep(SEQUENCE_BEATS.IRIS_COLLAPSE_START + 0.05, SEQUENCE_BEATS.IRIS_COLLAPSE_END - 0.25, time));

  // Subject glides steadily across the aperture right in sync with his forward steps,
  // arriving at dead center (0.0) on the exact beat TRACK_END === TURN_START.
  const strideStart = SEQUENCE_BEATS.BARREL_REVEAL_START + 0.22;
  const strideLinear = clamp01((time - strideStart) / (SEQUENCE_BEATS.TRACK_END - strideStart));
  const subjectOffsetX = lerp(0.36, 0.0, lerp(strideLinear, easeOutCubic(strideLinear), 0.22));

  // Calm, poised, relaxed Daniel Craig stroll cadence (~0.72 full cycles/sec = ~1.45 steps/sec)
  // Halts immediately right as he reaches dead center (TURN_START) — zero walking in place!
  const walkTime = Math.min(time, SEQUENCE_BEATS.TURN_START);
  const walkCycle = Math.max(0, walkTime - (SEQUENCE_BEATS.BARREL_REVEAL_START + 0.18)) * 4.55;
  const walkIntensity =
    smoothstep(SEQUENCE_BEATS.BARREL_REVEAL_START + 0.14, SEQUENCE_BEATS.TRACK_START + 0.04, time) *
    (1 - smoothstep(SEQUENCE_BEATS.TRACK_END - 0.14, SEQUENCE_BEATS.TURN_START, time));

  // Immediate, smooth, classy upright gentleman pivot & draw the moment he arrives at center
  const turnAimProgress = smoothstep(SEQUENCE_BEATS.TURN_START, SEQUENCE_BEATS.TURN_END, time);

  // ---------------------------------------------------------------------------
  // 4. GUNSHOT MUZZLE FLASH, RECOIL & CAMERA TRAUMA (7.72s)
  // ---------------------------------------------------------------------------
  const shotDt = time - SEQUENCE_BEATS.GUNSHOT_TIME;
  let muzzleFlash = 0;
  let lensStreak = 0;
  let barrelFlashBoost = 0;
  let gunRecoil = 0;
  let shakeX = 0;
  let shakeY = 0;
  let barrelFovKick = 0;
  let smokeProgress = 0;

  if (shotDt >= 0) {
    muzzleFlash = Math.exp(-shotDt * 18.0) * (shotDt < 0.35 ? 1 : 0);
    lensStreak = Math.exp(-shotDt * 11.5) * (shotDt < 0.45 ? 1 : 0);
    barrelFlashBoost = Math.exp(-shotDt * 7.5);

    gunRecoil = Math.sin(Math.min(Math.PI, shotDt * 14.0)) * Math.exp(-shotDt * 5.2);
    barrelFovKick = Math.exp(-shotDt * 9.0) * 6.5;

    const trauma = Math.exp(-shotDt * 6.2);
    const amp = trauma * trauma * 0.022;
    shakeX = Math.sin(shotDt * 68.0) * amp + Math.cos(shotDt * 43.0) * amp * 0.45;
    shakeY = Math.cos(shotDt * 57.0) * amp * 1.15;

    smokeProgress = clamp01(shotDt / 2.8);
  }

  // ---------------------------------------------------------------------------
  // 5. VISCOUS FLOWING CODE / BINARY CURTAIN (6.88s -> 9.28s = smooth 2.40s pour)
  // Smooth, heavy gravitational progression from top edge down across the whole
  // screen (no rushed early surge) so the liquid drape reads clearly all the way down.
  // ---------------------------------------------------------------------------
  const rawCodeP =
    (time - SEQUENCE_BEATS.CODE_FLOW_START) /
    (SEQUENCE_BEATS.CODE_FLOW_FULL - SEQUENCE_BEATS.CODE_FLOW_START);
  const clampedCodeP = clamp01(rawCodeP);
  const codeFlowProgress =
    clampedCodeP <= 0
      ? 0
      : clampedCodeP >= 1
      ? 1
      : Math.pow(clampedCodeP, 1.15);

  const codeCurtainOpacity =
    (time >= SEQUENCE_BEATS.CODE_FLOW_START ? 1 : 0) *
    (1 - smoothstep(SEQUENCE_BEATS.IRIS_COLLAPSE_END - 0.1, TOTAL_DURATION - 0.05, time));

  const finaleOpacity = smoothstep(SEQUENCE_BEATS.FINALE_START, TOTAL_DURATION - 0.25, time);

  return {
    time,
    duration: TOTAL_DURATION,
    normalizedTime: time / TOTAL_DURATION,
    phase,
    dots,
    barrelOpacity,
    apertureX,
    apertureY,
    apertureRadiusH,
    barrelYaw,
    barrelRoll,
    barrelFovKick,
    subjectOpacity,
    subjectOffsetX,
    walkCycle,
    walkIntensity,
    turnAimProgress,
    gunRecoil,
    muzzleFlash,
    lensStreak,
    barrelFlashBoost,
    shakeX,
    shakeY,
    smokeProgress,
    codeFlowProgress,
    codeCurtainOpacity,
    finaleOpacity,
    irisScale,
  };
}

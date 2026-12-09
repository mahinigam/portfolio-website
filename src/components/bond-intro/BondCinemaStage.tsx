import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { BondAudioEngine } from './bondAudioEngine';
import { computeMusicFade, INTRO_AUDIO_FALLBACK_SEC } from './bondIntro.logic';
import {
  createOverlayVfxState,
  renderCinemaOverlay,
} from './cinema/overlayRenderer';
import {
  createRifledBarrel3D,
  type RifledBarrelController,
} from './cinema/rifledBarrel3D';
import {
  loadBondSilhouettePack,
  type BondSilhouettePack,
} from './cinema/spriteSheetExtractor';
import { renderApertureAndSubject } from './cinema/subjectRenderer';
import {
  evaluateTimeline,
  SEQUENCE_BEATS,
  TOTAL_DURATION,
} from './cinema/timeline';
import { CODE_THEMES, type CodeThemeId, type SequencePhase } from './cinema/types';

export interface BondCinemaStageHandle {
  /** Pauses playback, jumps to a time and paints that exact frame. */
  seekTo: (seconds: number) => void;
  /** Resumes playback from the current time. */
  play: () => void;
  getTime: () => number;
  setMuted: (muted: boolean) => void;
}

export interface BondCinemaStageProps {
  muted: boolean;
  audioSrc: string | null;
  audioVolume: number;
  audioFadeOutSec: number;
  speed?: number;
  themeId?: CodeThemeId;
  onRevealStart?: () => void;
  onComplete?: () => void;
  onPhaseChange?: (phase: SequencePhase) => void;
}

const DOT_BEATS = Array.from({ length: 7 }, (_, index) => 0.08 + index * 0.445);
const NOTE_BEATS = Array.from(
  { length: 6 },
  (_, index) => SEQUENCE_BEATS.BARREL_REVEAL_START + 0.4 + index * 0.56
);
const NOTE_FREQS = [164.81, 174.61, 185.0, 174.61, 164.81, 196.0];
const TURN_SWELL_BEAT = SEQUENCE_BEATS.TURN_START + 0.08;

let silhouettePackPromise: Promise<BondSilhouettePack> | null = null;

function loadPackOnce(): Promise<BondSilhouettePack> {
  if (!silhouettePackPromise) {
    silhouettePackPromise = loadBondSilhouettePack().catch((error) => {
      silhouettePackPromise = null;
      throw error;
    });
  }
  return silhouettePackPromise;
}

function fireSfx(
  audio: BondAudioEngine,
  previousTime: number,
  nextTime: number
): void {
  if (nextTime <= previousTime) return;

  DOT_BEATS.forEach((beat, index) => {
    if (previousTime < beat && nextTime >= beat) {
      audio.playDotPulse(index);
    }
  });

  if (
    previousTime < SEQUENCE_BEATS.BARREL_REVEAL_START &&
    nextTime >= SEQUENCE_BEATS.BARREL_REVEAL_START
  ) {
    audio.playBarrelOpen();
  }

  NOTE_BEATS.forEach((beat, index) => {
    if (previousTime < beat && nextTime >= beat) {
      audio.playSpyNote(NOTE_FREQS[index]);
    }
  });

  if (previousTime < TURN_SWELL_BEAT && nextTime >= TURN_SWELL_BEAT) {
    audio.playTurnStab();
  }

  if (
    previousTime < SEQUENCE_BEATS.GUNSHOT_TIME &&
    nextTime >= SEQUENCE_BEATS.GUNSHOT_TIME
  ) {
    audio.playGunshot();
  }

  if (
    previousTime < SEQUENCE_BEATS.CODE_FLOW_START &&
    nextTime >= SEQUENCE_BEATS.CODE_FLOW_START
  ) {
    audio.playCodeCurtainChord();
  }

  if (
    previousTime < SEQUENCE_BEATS.DISSOLVE_START &&
    nextTime >= SEQUENCE_BEATS.DISSOLVE_START
  ) {
    audio.playIrisZoom(SEQUENCE_BEATS.DISSOLVE_DURATION);
  }
}

export const BondCinemaStage = forwardRef<
  BondCinemaStageHandle,
  BondCinemaStageProps
>(function BondCinemaStage(
  {
    muted,
    audioSrc,
    audioVolume,
    audioFadeOutSec,
    speed = 1,
    themeId = 'crimson',
    onRevealStart,
    onComplete,
    onPhaseChange,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const subjectCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const webglMountRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<BondAudioEngine | null>(null);
  const currentTimeRef = useRef(0);
  const pausedRef = useRef(false);
  const requestSingleDrawRef = useRef<(() => void) | null>(null);

  const propsRef = useRef({
    onRevealStart,
    onComplete,
    onPhaseChange,
    audioFadeOutSec,
    speed,
    themeId,
  });
  propsRef.current = {
    onRevealStart,
    onComplete,
    onPhaseChange,
    audioFadeOutSec,
    speed,
    themeId,
  };

  useImperativeHandle(
    ref,
    () => ({
      seekTo: (seconds: number) => {
        const clamped = Math.max(0, Math.min(TOTAL_DURATION, seconds));
        pausedRef.current = true;
        currentTimeRef.current = clamped;
        audioRef.current?.syncMusicToTime(clamped);
        requestSingleDrawRef.current?.();
      },
      play: () => {
        pausedRef.current = false;
        requestSingleDrawRef.current?.();
      },
      getTime: () => currentTimeRef.current,
      setMuted: (nextMuted: boolean) => {
        audioRef.current?.setMuted(nextMuted, currentTimeRef.current);
      },
    }),
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    const subjectCanvas = subjectCanvasRef.current;
    const webglMount = webglMountRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!container || !subjectCanvas || !webglMount || !overlayCanvas) return;

    const subjectCtx = subjectCanvas.getContext('2d');
    const overlayCtx = overlayCanvas.getContext('2d');
    if (!subjectCtx || !overlayCtx) return;

    let disposed = false;
    let frameId = 0;
    let lastTimestamp = performance.now();
    let completed = false;
    let revealFired = false;
    let lastPhase: SequencePhase | null = null;
    let pack: BondSilhouettePack | null = null;

    const vfxState = createOverlayVfxState();
    const audio = new BondAudioEngine(!muted, audioVolume, audioSrc);
    audioRef.current = audio;
    if (!muted) {
      void audio.initAndUnlock(0);
    }

    let barrel3D: RifledBarrelController | null = null;
    try {
      barrel3D = createRifledBarrel3D(webglMount);
    } catch (error) {
      console.warn('WebGL 3D barrel unavailable, using the 2D aperture:', error);
    }

    const isSoftwareGl = barrel3D?.isSoftwareGl ?? false;
    let width = 1280;
    let height = 720;
    let dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasSizes = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(200, Math.round(rect.height));
      dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

      subjectCanvas.width = Math.round(width * dpr);
      subjectCanvas.height = Math.round(height * dpr);
      subjectCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      overlayCanvas.width = Math.round(width * dpr);
      overlayCanvas.height = Math.round(height * dpr);
      overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      barrel3D?.resize(width, height);
    };

    syncCanvasSizes();
    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSizes();
      drawCurrentFrame();
    });
    resizeObserver.observe(container);

    const unlockAudio = () => {
      if (!audio.isMuted() && !audio.isRunning()) {
        void audio.initAndUnlock(currentTimeRef.current);
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
    window.addEventListener('wheel', unlockAudio, { passive: true });

    loadPackOnce()
      .then((loaded) => {
        if (disposed) return;
        pack = loaded;
        drawCurrentFrame();
      })
      .catch((error) => {
        console.error('Silhouette sprite pack extraction error:', error);
      });

    const drawCurrentFrame = () => {
      if (disposed) return;
      // Freeze the frame at the moment the code curtain fully floods the screen,
      // before the aperture would begin its downward iris drop. The cross-dissolve
      // to the site takes over from here.
      const time = Math.min(
        currentTimeRef.current,
        SEQUENCE_BEATS.IRIS_DROP_START
      );
      const state = evaluateTimeline(time);
      const theme = CODE_THEMES[propsRef.current.themeId];

      if (state.phase !== lastPhase) {
        lastPhase = state.phase;
        propsRef.current.onPhaseChange?.(state.phase);
      }

      renderApertureAndSubject(subjectCtx, width, height, state, pack);
      barrel3D?.renderFrame(state, theme);
      renderCinemaOverlay(overlayCtx, width, height, state, theme, vfxState);
    };

    requestSingleDrawRef.current = drawCurrentFrame;

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl && barrel3D) {
        frameId = barrel3D.afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      if (!pausedRef.current) {
        const previous = currentTimeRef.current;
        let next = Math.min(
          TOTAL_DURATION,
          previous + dt * propsRef.current.speed
        );

        const musicTime = audio.getMusicTimeSec();
        if (musicTime !== null) {
          const drift = musicTime - next;
          if (Math.abs(drift) > 0.12) {
            next = Math.max(0, Math.min(TOTAL_DURATION, musicTime));
          }
        }

        currentTimeRef.current = next;
        fireSfx(audio, previous, next);

        const duration = audio.getMusicDurationSec() ?? INTRO_AUDIO_FALLBACK_SEC;
        // The theme starts receding right after the gunshot crack and keeps
        // fading under the code flow, the cross-dissolve, and the revealed site.
        const fadeStart = SEQUENCE_BEATS.GUNSHOT_TIME + 0.12;
        const fadeLen = Math.max(0.4, duration - fadeStart);
        audio.setMusicFade(computeMusicFade(next, duration, fadeLen));

        if (!revealFired && next >= SEQUENCE_BEATS.DISSOLVE_START) {
          revealFired = true;
          propsRef.current.onRevealStart?.();
        }

        if (!completed && next >= TOTAL_DURATION) {
          completed = true;
          propsRef.current.onComplete?.();
        }
      }

      drawCurrentFrame();
      if (!disposed) scheduleNext();
    };

    drawCurrentFrame();
    scheduleNext();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('wheel', unlockAudio);
      audio.dispose();
      audioRef.current = null;
      barrel3D?.dispose();
      requestSingleDrawRef.current = null;
    };
    // The stage is mounted once per intro; live prop changes are read via refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    audioRef.current?.setMuted(muted, currentTimeRef.current);
  }, [muted]);

  useEffect(() => {
    requestSingleDrawRef.current?.();
  }, [themeId]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-black select-none"
      data-testid="bond-cinema-stage"
    >
      <canvas
        ref={subjectCanvasRef}
        className="pointer-events-none absolute inset-0 block h-full w-full"
        aria-hidden="true"
      />
      <div
        ref={webglMountRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
      <canvas
        ref={overlayCanvasRef}
        className="pointer-events-none absolute inset-0 block h-full w-full"
        aria-hidden="true"
      />
    </div>
  );
});

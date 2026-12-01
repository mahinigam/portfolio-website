import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { BondIntroConfig } from './bondIntro.config';
import type { DeepPartial } from './bondIntro.logic';
import {
  computeExitZoomRadius,
  evaluateIntroGate,
  mergeBondConfig,
  resolveCssColorToRgb01,
} from './bondIntro.logic';
import { BondAudioEngine } from './bondAudioEngine';
import { BondRenderer, type BondRenderState } from './bondRenderer';

export interface BondIntroProps {
  config?: DeepPartial<BondIntroConfig>;
  onRevealStart?: () => void;
  onComplete?: () => void;
  replayKey?: number;
}

export function BondIntro({
  config: configOverrides,
  onRevealStart,
  onComplete,
  replayKey = 0,
}: BondIntroProps) {
  const mergedConfig = useMemo(
    () => mergeBondConfig(configOverrides),
    [configOverrides]
  );

  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const hasSeenInSession =
      window.sessionStorage.getItem(mergedConfig.sessionStorageKey) === '1';

    return evaluateIntroGate(
      {
        prefersReducedMotion,
        searchQuery: window.location.search,
        hasSeenInSession,
        forceReplay: replayKey > 0,
      },
      mergedConfig
    ).shouldPlay;
  });

  const [isMuted, setIsMuted] = useState<boolean>(!mergedConfig.enableAudio);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lensTextRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<BondAudioEngine | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (replayKey > 0) {
      completedRef.current = false;
      setIsVisible(true);
    }
  }, [replayKey]);

  useEffect(() => {
    if (!isVisible && !completedRef.current) {
      completedRef.current = true;
      onRevealStart?.();
      onComplete?.();
    }
  }, [isVisible, onRevealStart, onComplete]);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    if (mergedConfig.playOncePerSession && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(mergedConfig.sessionStorageKey, '1');
      } catch {
        // Ignore storage quota / private mode errors
      }
    }

    onRevealStart?.();
    setIsVisible(false);
    onComplete?.();
  }, [mergedConfig.playOncePerSession, mergedConfig.sessionStorageKey, onRevealStart, onComplete]);

  const handleSkip = useCallback(() => {
    timelineRef.current?.kill();
    finishIntro();
  }, [finishIntro]);

  const handleToggleAudio = useCallback(() => {
    const engine = audioRef.current;
    if (!engine) return;
    const nextMuted = !engine.isMuted();
    engine.setMuted(nextMuted);
    setIsMuted(nextMuted);
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    completedRef.current = false;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const renderer = new BondRenderer(canvas);
    let metrics = renderer.resize();

    const audio = new BondAudioEngine(
      mergedConfig.enableAudio,
      mergedConfig.audioVolume
    );
    audioRef.current = audio;
    if (mergedConfig.enableAudio) {
      void audio.initAndUnlock();
    }

    const unlockOnGesture = () => {
      if (!audio.isMuted() && !audio.isRunning()) {
        void audio.initAndUnlock();
      }
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const accentRgb = resolveCssColorToRgb01(
      mergedConfig.theme.centerAccent,
      '#38bdf8'
    );
    const centerBgRgb = resolveCssColorToRgb01(
      mergedConfig.theme.centerBg,
      '#070b14'
    );

    const halfW = (0.5 * metrics.width) / metrics.unit;
    const startBarrelX = halfW * 0.5;
    const exitZoomRadius = computeExitZoomRadius(metrics.width, metrics.height);

    const renderState: BondRenderState = {
      time: 0,
      dotProgress: 0,
      dotOpacity: 1,
      barrelCenterX: startBarrelX,
      barrelCenterY: 0,
      apertureRadius: 0.0,
      barrelOpacity: 0,
      barrelTwist: 0,
      centerReveal: 0,
      glint: 0,
      reticleAlpha: 0,
      reticleLock: 0,
      masterAlpha: 1,
      accentColor: accentRgb,
      centerBgColor: centerBgRgb,
      grainIntensity: mergedConfig.filmGrainIntensity,
    };

    const handleResize = () => {
      metrics = renderer.resize();
      renderer.render(renderState);
    };
    window.addEventListener('resize', handleResize);

    const startTime = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      renderState.time = (now - startTime) * 0.001;
      renderer.render(renderState);

      if (lensTextRef.current) {
        const offsetX = renderState.barrelCenterX * metrics.unit;
        const offsetY = -renderState.barrelCenterY * metrics.unit;
        lensTextRef.current.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    const speed = Math.max(0.4, mergedConfig.timing.speedMultiplier);
    const zoomDur = Math.max(0.55, mergedConfig.timing.zoomDurationSec);
    let lastDotTriggered = -1;
    let revealFired = false;

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      onComplete: finishIntro,
    });
    tl.timeScale(speed);
    timelineRef.current = tl;

    tl.to(renderState, {
      dotProgress: 1.0,
      duration: 1.05,
      ease: 'power1.inOut',
      onUpdate: () => {
        const beat = Math.min(4, Math.floor(renderState.dotProgress / 0.2));
        if (beat > lastDotTriggered) {
          lastDotTriggered = beat;
          audio.playDotPulse(beat);
        }
      },
    });

    tl.addLabel('barrelOpen', 1.05);
    tl.call(() => audio.playBarrelOpen(), undefined, 'barrelOpen');

    tl.set(renderState, { apertureRadius: 0.068 }, 'barrelOpen');
    tl.to(renderState, { dotOpacity: 0, duration: 0.18, ease: 'power2.out' }, 'barrelOpen');
    tl.to(renderState, { barrelOpacity: 1, apertureRadius: 0.245, duration: 0.42, ease: 'expo.out' }, 'barrelOpen');
    tl.to(renderState, { barrelCenterX: -halfW * 0.09, barrelTwist: 0.45, duration: 0.58, ease: 'power2.inOut' }, 'barrelOpen+=0.18');
    tl.to(renderState, { barrelCenterX: 0, barrelTwist: 0.68, duration: 0.42, ease: 'power3.out' }, 'barrelOpen+=0.76');

    tl.addLabel('centerLock', 1.98);
    tl.to(renderState, { reticleAlpha: 1, duration: 0.35, ease: 'power2.out' }, 'centerLock');

    if (lensTextRef.current) {
      tl.fromTo(
        lensTextRef.current,
        { opacity: 0, scale: 0.88, filter: 'blur(10px)' },
        { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.46, ease: 'power3.out' },
        'centerLock+=0.05'
      );
    }

    tl.addLabel('peakBeat', 2.48);
    tl.call(() => audio.playTargetLock(), undefined, 'peakBeat');
    tl.to(renderState, { reticleLock: 1, duration: 0.24, ease: 'back.out(2.2)' }, 'peakBeat');
    tl.to(renderState, { glint: 1, duration: 0.16, ease: 'power2.out' }, 'peakBeat');
    tl.to(renderState, { glint: 0, duration: 0.42, ease: 'power2.inOut' }, 'peakBeat+=0.16');

    tl.addLabel('irisZoom', 3.08);
    tl.call(
      () => {
        audio.playIrisZoom(zoomDur / speed);
        if (!revealFired) {
          revealFired = true;
          onRevealStart?.();
        }
      },
      undefined,
      'irisZoom'
    );

    if (lensTextRef.current) {
      tl.to(
        lensTextRef.current,
        { opacity: 0, scale: 1.14, filter: 'blur(4px)', duration: zoomDur * 0.38, ease: 'power2.in' },
        'irisZoom'
      );
    }

    tl.to(renderState, { reticleAlpha: 0, duration: zoomDur * 0.32, ease: 'power2.in' }, 'irisZoom');
    tl.to(renderState, { centerReveal: 1, duration: zoomDur * 0.48, ease: 'power2.inOut' }, 'irisZoom+=0.06');
    tl.to(renderState, { apertureRadius: exitZoomRadius, barrelTwist: 1.18, duration: zoomDur, ease: 'power3.inOut' }, 'irisZoom');
    tl.to(renderState, { masterAlpha: 0, duration: zoomDur * 0.22, ease: 'power1.out' }, `irisZoom+=${zoomDur * 0.78}`);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      tl.kill();
      timelineRef.current = null;
      renderer.dispose();
      audio.dispose();
      audioRef.current = null;
      document.body.style.overflow = prevOverflow;
    };
  }, [isVisible, mergedConfig, finishIntro, handleSkip, onRevealStart]);

  if (!isVisible) return null;

  return (
    <div
      data-testid="bond-intro-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Cinematic portfolio introduction"
      className="fixed inset-0 z-[9999] select-none overflow-hidden"
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />

      <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
        <div
          ref={lensTextRef}
          style={{ color: mergedConfig.theme.centerText }}
          className="flex flex-col items-center text-center opacity-0 will-change-transform"
        >
          <span
            style={{ textShadow: `0 0 28px ${mergedConfig.theme.centerAccent}66` }}
            className="font-mono text-4xl font-semibold tracking-[0.28em] sm:text-5xl"
          >
            {mergedConfig.branding.monogram}
          </span>
          <span className="mt-2 text-[11px] font-medium tracking-[0.36em] uppercase opacity-90 sm:text-xs">
            {mergedConfig.branding.title}
          </span>
          {mergedConfig.branding.designation ? (
            <span
              style={{ color: mergedConfig.theme.centerAccent }}
              className="mt-1.5 font-mono text-[9px] tracking-[0.28em] uppercase opacity-85"
            >
              {mergedConfig.branding.designation}
            </span>
          ) : null}
        </div>
      </div>

      {mergedConfig.showHudControls ? (
        <div className="fixed right-5 bottom-5 z-10 flex items-center gap-2.5 sm:right-8 sm:bottom-8">
          {mergedConfig.enableAudio ? (
            <button
              type="button"
              onClick={handleToggleAudio}
              data-testid="bond-intro-audio-toggle"
              aria-label={isMuted ? 'Unmute intro audio' : 'Mute intro audio'}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-[11px] font-medium tracking-wider text-white/80 uppercase backdrop-blur-md transition hover:border-white/35 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Audio'}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleSkip}
            data-testid="bond-intro-skip"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 text-[11px] font-medium tracking-wider text-white/80 uppercase backdrop-blur-md transition hover:border-white/35 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <span>Skip</span>
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function BondIntroReplayButton({
  onReplay,
  className = '',
}: {
  onReplay: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onReplay}
      data-testid="bond-intro-replay"
      title="Replay cinematic intro with audio"
      className={`inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1.5 text-xs font-medium tracking-wider uppercase opacity-75 transition hover:opacity-100 ${className}`}
    >
      <RotateCcw className="h-3.5 w-3.5" />
      <span>028 Intro</span>
    </button>
  );
}

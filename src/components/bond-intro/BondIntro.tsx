import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { BondIntroConfig } from './bondIntro.config';
import type { DeepPartial } from './bondIntro.logic';
import { evaluateIntroGate, mergeBondConfig } from './bondIntro.logic';
import type { BondCinemaStageHandle } from './BondCinemaStage';

// Three.js and the WebGL barrel only load when the intro actually plays, so
// returning visitors who skip the intro never download them.
const BondCinemaStage = lazy(() =>
  import('./BondCinemaStage').then((module) => ({
    default: module.BondCinemaStage,
  }))
);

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
  const [isFading, setIsFading] = useState(false);
  const stageRef = useRef<BondCinemaStageHandle | null>(null);
  const completedRef = useRef(false);
  const revealStartedRef = useRef(false);

  useEffect(() => {
    if (replayKey > 0) {
      completedRef.current = false;
      revealStartedRef.current = false;
      setIsFading(false);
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

  const beginReveal = useCallback(() => {
    if (revealStartedRef.current) return;
    revealStartedRef.current = true;
    setIsFading(true);
    onRevealStart?.();
  }, [onRevealStart]);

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

    beginReveal();
    setIsVisible(false);
    onComplete?.();
  }, [
    beginReveal,
    mergedConfig.playOncePerSession,
    mergedConfig.sessionStorageKey,
    onComplete,
  ]);

  const handleSkip = useCallback(() => {
    finishIntro();
  }, [finishIntro]);

  useEffect(() => {
    if (!isVisible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVisible, handleSkip]);

  const handleToggleAudio = useCallback(() => {
    const nextMuted = !isMuted;
    stageRef.current?.setMuted(nextMuted);
    setIsMuted(nextMuted);
  }, [isMuted]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const devWindow = window as Window & {
      __bondIntroSeek?: (seconds: number) => void;
      __bondIntroResume?: () => void;
    };
    devWindow.__bondIntroSeek = (seconds: number) => {
      stageRef.current?.seekTo(seconds);
    };
    devWindow.__bondIntroResume = () => {
      stageRef.current?.play();
    };
    return () => {
      delete devWindow.__bondIntroSeek;
      delete devWindow.__bondIntroResume;
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div
      data-testid="bond-intro-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Cinematic portfolio introduction"
      className="fixed inset-0 z-[9999] select-none overflow-hidden bg-black"
      style={{
        opacity: isFading ? 0 : 1,
        pointerEvents: isFading ? 'none' : undefined,
        // Film-style cross-dissolve from the red code curtain into the home page.
        transition: 'opacity 1400ms linear',
      }}
    >
      <div className="absolute inset-0">
        <Suspense fallback={<div className="absolute inset-0 bg-black" />}>
          <BondCinemaStage
            ref={stageRef}
            muted={isMuted}
            audioSrc={mergedConfig.audioSrc}
            audioVolume={mergedConfig.audioVolume}
            audioFadeOutSec={mergedConfig.audioFadeOutSec}
            speed={mergedConfig.timing.speedMultiplier}
            onRevealStart={beginReveal}
            onComplete={finishIntro}
          />
        </Suspense>

        {/* 2.39:1 cinema letterbox bars */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[5.5vh] bg-black"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[5.5vh] bg-black"
          aria-hidden="true"
        />
      </div>

      {mergedConfig.showHudControls ? (
        <div className="fixed right-5 bottom-5 z-20 flex items-center gap-2.5 sm:right-8 sm:bottom-8">
          {mergedConfig.enableAudio ? (
            <button
              type="button"
              onClick={handleToggleAudio}
              data-testid="bond-intro-audio-toggle"
              aria-label={isMuted ? 'Unmute intro audio' : 'Mute intro audio'}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-[11px] font-medium tracking-wider text-white/80 uppercase backdrop-blur-md transition hover:border-white/35 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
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

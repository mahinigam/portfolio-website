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
import {
  evaluateIntroGate,
  isMobileViewport,
  mergeBondConfig,
} from './bondIntro.logic';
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
        isMobile: isMobileViewport(),
        forceReplay: replayKey > 0,
      },
      mergedConfig
    ).shouldPlay;
  });

  const [isMuted, setIsMuted] = useState<boolean>(!mergedConfig.enableAudio);
  const [isRevealing, setIsRevealing] = useState(false);
  const [isPointerReleased, setIsPointerReleased] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const [isEnteringReplay, setIsEnteringReplay] = useState(false);
  const stageRef = useRef<BondCinemaStageHandle | null>(null);
  const completedRef = useRef(false);
  const revealStartedRef = useRef(false);
  const skipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (replayKey > 0) {
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
        skipTimerRef.current = null;
      }
      completedRef.current = false;
      revealStartedRef.current = false;
      setIsRevealing(false);
      setIsPointerReleased(false);
      setIsSkipping(false);
      setIsEnteringReplay(true);
      setIsVisible(true);
      const raf = window.requestAnimationFrame(() => {
        setIsEnteringReplay(false);
      });
      return () => window.cancelAnimationFrame(raf);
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
    setIsRevealing(true);
    onRevealStart?.();
  }, [onRevealStart]);

  const handlePointerRelease = useCallback(() => {
    setIsPointerReleased(true);
  }, []);

  const markSeenInSession = useCallback(() => {
    if (mergedConfig.playOncePerSession && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(mergedConfig.sessionStorageKey, '1');
      } catch {
        // Ignore storage quota / private mode errors
      }
    }
  }, [mergedConfig.playOncePerSession, mergedConfig.sessionStorageKey]);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    markSeenInSession();
    beginReveal();
    setIsPointerReleased(true);
    setIsVisible(false);
    onComplete?.();
  }, [beginReveal, markSeenInSession, onComplete]);

  const handleSkip = useCallback(() => {
    if (completedRef.current || isSkipping) return;
    markSeenInSession();
    beginReveal();
    setIsPointerReleased(true);
    setIsSkipping(true);
    skipTimerRef.current = window.setTimeout(() => {
      skipTimerRef.current = null;
      finishIntro();
    }, 220);
  }, [beginReveal, finishIntro, isSkipping, markSeenInSession]);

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

  const overlayOpacity = isSkipping || isEnteringReplay ? 0 : 1;
  const overlayTransition = isSkipping
    ? 'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)'
    : 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      data-testid="bond-intro-overlay"
      data-reveal-state={isSkipping ? 'skipping' : isRevealing ? 'revealing' : 'playing'}
      role="dialog"
      aria-modal={!isPointerReleased}
      aria-label="Cinematic portfolio introduction"
      className="fixed inset-0 z-[9999] select-none overflow-hidden"
      style={{
        opacity: overlayOpacity,
        pointerEvents: isPointerReleased || isSkipping ? 'none' : undefined,
        transition: overlayTransition,
      }}
    >
      <div className="absolute inset-0">
        <Suspense fallback={<div className="absolute inset-0 bg-black" />}>
          <BondCinemaStage
            key={replayKey}
            ref={stageRef}
            muted={isMuted}
            audioSrc={mergedConfig.audioSrc}
            audioVolume={mergedConfig.audioVolume}
            audioFadeOutSec={mergedConfig.audioFadeOutSec}
            speed={mergedConfig.timing.speedMultiplier}
            onRevealStart={beginReveal}
            onPointerRelease={handlePointerRelease}
            onComplete={finishIntro}
          />
        </Suspense>
      </div>

      {mergedConfig.showHudControls ? (
        <div
          className="fixed right-5 bottom-5 z-20 flex items-center gap-2.5 sm:right-8 sm:bottom-8"
          style={{
            opacity: isRevealing || isSkipping ? 0 : 1,
            transform: isRevealing || isSkipping ? 'translateY(10px)' : 'translateY(0)',
            pointerEvents: isRevealing || isSkipping ? 'none' : undefined,
            transition:
              'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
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
      className={`hidden md:inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1.5 text-xs font-medium tracking-wider uppercase opacity-75 transition hover:opacity-100 ${className}`}
    >
      <RotateCcw className="h-3.5 w-3.5" />
      <span>028 Intro</span>
    </button>
  );
}

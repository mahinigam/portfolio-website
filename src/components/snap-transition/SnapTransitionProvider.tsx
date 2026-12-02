import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { SnapTransitionConfig } from './snapTransition.config';
import {
  computeParticleGrid,
  computeWindVector,
  easeSnapProgress,
  mergeSnapConfig,
  parseHexColor01,
  shouldRunSnapAnimation,
} from './snapTransition.logic';
import { captureViewportSnapshot } from './domCapture';
import {
  SnapDisintegrationRenderer,
  type SnapRenderFrame,
} from './snapRenderer';

export interface SnapTransitionContextValue {
  triggerSnapTransition: (
    commitModeChange: () => void,
    overrides?: Partial<SnapTransitionConfig>
  ) => void;
  isTransitioning: boolean;
}

const SnapTransitionContext = createContext<SnapTransitionContextValue | null>(
  null
);

export interface SnapTransitionProviderProps {
  children: ReactNode;
  config?: Partial<SnapTransitionConfig>;
}

interface CachedSnapshot {
  canvas: HTMLCanvasElement;
  fallbackBgHex: string;
  scrollX: number;
  scrollY: number;
  width: number;
  height: number;
}

interface ViewportMetrics {
  scrollX: number;
  scrollY: number;
  width: number;
  height: number;
}

function readViewportMetrics(): ViewportMetrics {
  return {
    scrollX: window.scrollX || 0,
    scrollY: window.scrollY || 0,
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

function isSameViewport(
  snapshot: CachedSnapshot | null,
  viewport: ViewportMetrics
): boolean {
  if (!snapshot) return false;
  return (
    snapshot.scrollX === viewport.scrollX &&
    snapshot.scrollY === viewport.scrollY &&
    snapshot.width === viewport.width &&
    snapshot.height === viewport.height
  );
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

export function SnapTransitionProvider({
  children,
  config: baseConfigOverrides,
}: SnapTransitionProviderProps) {
  const baseConfig = useMemo(
    () => mergeSnapConfig(baseConfigOverrides),
    [baseConfigOverrides]
  );

  const [isTransitioning, setIsTransitioning] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<SnapDisintegrationRenderer | null>(null);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<number>(0);
  const runTokenRef = useRef<number>(0);

  // A snapshot of the current viewport is captured ahead of time so opening a
  // project never waits for the (expensive) DOM rasterisation. The cache is
  // only valid for the exact scroll position and viewport it was taken at.
  const snapshotRef = useRef<CachedSnapshot | null>(null);
  const capturePromiseRef = useRef<Promise<CachedSnapshot | null> | null>(null);
  const transitioningRef = useRef(false);
  const scheduleCaptureRef = useRef<(delay?: number) => void>(() => {});

  const captureSnapshot = useCallback(async (): Promise<CachedSnapshot | null> => {
    const viewport = readViewportMetrics();
    const result = await captureViewportSnapshot();
    if (!result.canvas) return null;

    const snapshot: CachedSnapshot = {
      canvas: result.canvas,
      fallbackBgHex: result.fallbackBgHex,
      ...viewport,
    };
    snapshotRef.current = snapshot;
    return snapshot;
  }, []);

  const getSnapshot = useCallback(async (): Promise<CachedSnapshot | null> => {
    const viewport = readViewportMetrics();
    if (isSameViewport(snapshotRef.current, viewport)) {
      return snapshotRef.current;
    }

    // If a capture is already running, join it instead of starting a second
    // one. A click during the idle pre-capture then costs nothing extra.
    const inFlight = capturePromiseRef.current;
    if (inFlight) {
      const snapshot = await inFlight;
      if (isSameViewport(snapshot, viewport)) return snapshot;
    }

    const promise = captureSnapshot();
    capturePromiseRef.current = promise;
    try {
      return await promise;
    } finally {
      if (capturePromiseRef.current === promise) {
        capturePromiseRef.current = null;
      }
    }
  }, [captureSnapshot]);

  const teardownRenderer = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = 0;
    }
    if (rendererRef.current) {
      rendererRef.current.dispose();
      rendererRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      // Invalidate any in-flight capture so its late resolution cannot draw
      // into a disposed renderer or update an unmounted tree.
      runTokenRef.current += 1;
      teardownRenderer();
    };
  }, [teardownRenderer]);

  // Pre-capture the viewport while the page is idle. Opening a project can
  // then reuse the canvas immediately instead of rasterising the whole DOM on
  // the click. Anything that changes what is on screen invalidates the cache.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let disposed = false;
    let timer = 0;
    let capturing = false;
    let failures = 0;

    const cancelTimer = () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
    };

    const schedule = (delay = 450) => {
      if (disposed) return;
      cancelTimer();
      timer = window.setTimeout(() => {
        timer = 0;
        void attempt();
      }, delay);
    };
    scheduleCaptureRef.current = schedule;

    const attempt = async () => {
      if (disposed || transitioningRef.current) return;
      if (document.visibilityState !== 'visible') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      if (isSameViewport(snapshotRef.current, readViewportMetrics())) return;
      if (document.readyState !== 'complete') {
        schedule(500);
        return;
      }
      if (
        document.getAnimations().some((animation) => animation.playState === 'running')
      ) {
        schedule(350);
        return;
      }
      if (capturing) return;

      capturing = true;
      try {
        const snapshot = await getSnapshot();
        failures = snapshot ? 0 : failures + 1;
      } finally {
        capturing = false;
        if (!disposed && failures < 2) schedule(800);
      }
    };

    const invalidate = () => {
      snapshotRef.current = null;
      schedule(450);
    };

    const observer = new MutationObserver((records) => {
      if (disposed || capturing) return;

      for (const record of records) {
        if (record.target === canvasRef.current) continue;
        if (record.type === 'attributes') {
          if ((record.attributeName || '').startsWith('data-snap')) continue;
          if (
            record.target instanceof Element &&
            record.target.closest('[data-snap-ignore]')
          ) {
            continue;
          }
        }
        invalidate();
        return;
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        'class',
        'style',
        'src',
        'hidden',
        'aria-selected',
        'aria-pressed',
        'aria-expanded',
      ],
    });

    const onScroll = () => schedule(450);
    const onResize = () => invalidate();
    const onNavigation = () => invalidate();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') schedule(300);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', onNavigation);
    window.addEventListener('popstate', onNavigation);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Let the intro and first paint settle before paying for a capture.
    schedule(1200);

    return () => {
      disposed = true;
      cancelTimer();
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onNavigation);
      window.removeEventListener('popstate', onNavigation);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (scheduleCaptureRef.current === schedule) {
        scheduleCaptureRef.current = () => {};
      }
    };
  }, [getSnapshot]);

  const triggerSnapTransition = useCallback(
    (
      commitModeChange: () => void,
      perCallOverrides?: Partial<SnapTransitionConfig>
    ) => {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!shouldRunSnapAnimation(prefersReducedMotion)) {
        commitModeChange();
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas) {
        commitModeChange();
        return;
      }

      const activeConfig = mergeSnapConfig({
        ...baseConfig,
        ...perCallOverrides,
      });

      const token = ++runTokenRef.current;
      teardownRenderer();
      transitioningRef.current = true;
      setIsTransitioning(true);

      const wind = computeWindVector(
        activeConfig.windDirection,
        activeConfig.windAngleDeg
      );
      const krackleEdgeColor = parseHexColor01(
        activeConfig.krackleEdgeColor,
        [0.027, 0.216, 0.212]
      );

      // The canvas is always mounted, so the renderer can be created
      // immediately. Nothing waits for a React commit or a ref to appear.
      const renderer = new SnapDisintegrationRenderer(canvas);
      rendererRef.current = renderer;
      const { width } = renderer.resize();
      const grid = computeParticleGrid(width, activeConfig);
      renderer.warmUp(grid);

      const ignitionStart = performance.now();
      const frameState: SnapRenderFrame = {
        progress: 0,
        elapsedSec: 0,
        isIgnitionOnly: true,
        wind,
        krackleEdgeColor,
        krackleEdgeIntensity: activeConfig.krackleEdgeIntensity,
        krackleStepFps: activeConfig.krackleStepFps,
        fallbackColor: parseHexColor01(activeConfig.fallbackDustColor),
        hasSnapshot: false,
      };

      canvas.dataset.snapSnapshot = '0';

      const ignitionTick = (now: number) => {
        if (runTokenRef.current !== token) return;
        frameState.elapsedSec = (now - ignitionStart) * 0.001;
        renderer.render(frameState, grid);
        rafRef.current = window.requestAnimationFrame(ignitionTick);
      };

      // Paint one frame immediately so the overlay is never blank when React
      // makes it visible.
      renderer.render(frameState, grid);
      rafRef.current = window.requestAnimationFrame(ignitionTick);

      const startSweep = () => {
        const duration = Math.max(320, activeConfig.durationMs);
        let sweepElapsed = 0;
        let lastFrame = performance.now();

        const sweepTick = (now: number) => {
          if (runTokenRef.current !== token) return;

          // Clamp the step so a slow frame cannot consume the whole sweep.
          // The effect always plays through; it may run a little longer under
          // load, but it never flashes and disappears.
          const delta = Math.min(Math.max(0, now - lastFrame), 50);
          lastFrame = now;
          sweepElapsed += delta;

          const rawT = Math.min(1, sweepElapsed / duration);
          frameState.elapsedSec = (now - ignitionStart) * 0.001;
          frameState.isIgnitionOnly = false;
          frameState.progress = easeSnapProgress(rawT);

          renderer.render(frameState, grid);

          if (rawT < 1) {
            rafRef.current = window.requestAnimationFrame(sweepTick);
          } else {
            delete canvas.dataset.snapSnapshot;
            teardownRenderer();
            transitioningRef.current = false;
            setIsTransitioning(false);
            // The page underneath changed, so the old snapshot is stale.
            snapshotRef.current = null;
            scheduleCaptureRef.current(600);
          }
        };

        rafRef.current = window.requestAnimationFrame(sweepTick);
      };

      const runCapture = async () => {
        const capture = await getSnapshot();
        if (runTokenRef.current !== token) return;
        if (!capture) {
          // Without a snapshot there is nothing to dissolve; fall back to an
          // immediate navigation rather than freezing on a blank overlay.
          teardownRenderer();
          transitioningRef.current = false;
          setIsTransitioning(false);
          commitModeChange();
          return;
        }

        const elapsed = performance.now() - ignitionStart;
        const remaining = activeConfig.minIgnitionMs - elapsed;
        if (remaining > 0) {
          await new Promise<void>((resolve) => {
            timerRef.current = window.setTimeout(() => {
              timerRef.current = 0;
              resolve();
            }, remaining);
          });
          if (runTokenRef.current !== token) return;
        }

        if (rafRef.current) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }

        const uploaded = renderer.uploadSnapshot(capture.canvas);
        frameState.hasSnapshot = uploaded;
        frameState.fallbackColor = parseHexColor01(
          capture.fallbackBgHex,
          parseHexColor01(activeConfig.fallbackDustColor)
        );
        frameState.isIgnitionOnly = false;
        frameState.progress = 0;
        canvas.dataset.snapSnapshot = uploaded ? '1' : '0';

        // Show the captured page on the overlay before the route swaps
        // underneath it, so the hand-off is invisible.
        renderer.render(frameState, grid);
        commitModeChange();

        // Give React and the browser a frame to mount and paint the case
        // study before the sweep starts revealing it.
        await nextFrame();
        await nextFrame();
        if (runTokenRef.current !== token) return;

        startSweep();
      };

      // Let the ignition paint once before the (synchronous part of the)
      // snapshot capture begins. This keeps the first visible moment alive.
      window.requestAnimationFrame(() => {
        if (runTokenRef.current !== token) return;
        void runCapture();
      });
    },
    [baseConfig, getSnapshot, teardownRenderer]
  );

  const contextValue = useMemo<SnapTransitionContextValue>(
    () => ({ triggerSnapTransition, isTransitioning }),
    [triggerSnapTransition, isTransitioning]
  );

  return (
    <SnapTransitionContext.Provider value={contextValue}>
      {children}
      <canvas
        ref={canvasRef}
        data-testid="snap-transition-canvas"
        data-snap-ignore="true"
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[9998] block h-full w-full ${
          isTransitioning ? '' : 'hidden'
        }`}
      />
    </SnapTransitionContext.Provider>
  );
}

export function useSnapModeTransition(): SnapTransitionContextValue {
  const ctx = useContext(SnapTransitionContext);
  if (!ctx) {
    throw new Error(
      'useSnapModeTransition must be used inside <SnapTransitionProvider>.'
    );
  }
  return ctx;
}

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
  const runTokenRef = useRef<number>(0);

  const teardownRenderer = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (rendererRef.current) {
      rendererRef.current.dispose();
      rendererRef.current = null;
    }
  }, []);

  useEffect(() => teardownRenderer, [teardownRenderer]);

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

      const activeConfig = mergeSnapConfig({
        ...baseConfig,
        ...perCallOverrides,
      });

      const token = ++runTokenRef.current;
      teardownRenderer();
      setIsTransitioning(true);

      const wind = computeWindVector(
        activeConfig.windDirection,
        activeConfig.windAngleDeg
      );
      const krackleEdgeColor = parseHexColor01(
        activeConfig.krackleEdgeColor,
        [0.027, 0.216, 0.212]
      );

      const capturePromise = captureViewportSnapshot(
        activeConfig.captureTimeoutMs
      );

      rafRef.current = window.requestAnimationFrame(() => {
        if (runTokenRef.current !== token) return;
        const canvas = canvasRef.current;
        if (!canvas) {
          commitModeChange();
          setIsTransitioning(false);
          return;
        }

        const renderer = new SnapDisintegrationRenderer(canvas);
        rendererRef.current = renderer;
        const { width } = renderer.resize();
        const grid = computeParticleGrid(width, activeConfig);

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

        const ignitionTick = (now: number) => {
          if (runTokenRef.current !== token || !frameState.isIgnitionOnly) {
            return;
          }
          frameState.elapsedSec = (now - ignitionStart) * 0.001;
          renderer.render(frameState, grid);
          rafRef.current = window.requestAnimationFrame(ignitionTick);
        };
        rafRef.current = window.requestAnimationFrame(ignitionTick);

        void capturePromise.then((capture) => {
          if (runTokenRef.current !== token) return;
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

          renderer.render(frameState, grid);
          commitModeChange();

          rafRef.current = window.requestAnimationFrame(() => {
            if (runTokenRef.current !== token) return;
            const sweepStart = performance.now();
            const duration = Math.max(260, activeConfig.durationMs);

            const sweepTick = (now: number) => {
              if (runTokenRef.current !== token) return;
              const rawT = (now - sweepStart) / duration;
              frameState.elapsedSec = (now - ignitionStart) * 0.001;
              frameState.progress = easeSnapProgress(rawT);

              renderer.render(frameState, grid);

              if (rawT < 1) {
                rafRef.current = window.requestAnimationFrame(sweepTick);
              } else {
                teardownRenderer();
                setIsTransitioning(false);
              }
            };

            rafRef.current = window.requestAnimationFrame(sweepTick);
          });
        });
      });
    },
    [baseConfig, teardownRenderer]
  );

  const contextValue = useMemo<SnapTransitionContextValue>(
    () => ({ triggerSnapTransition, isTransitioning }),
    [triggerSnapTransition, isTransitioning]
  );

  return (
    <SnapTransitionContext.Provider value={contextValue}>
      {children}
      {isTransitioning ? (
        <canvas
          ref={canvasRef}
          data-testid="snap-transition-canvas"
          data-snap-ignore="true"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[9998] block h-full w-full"
        />
      ) : null}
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

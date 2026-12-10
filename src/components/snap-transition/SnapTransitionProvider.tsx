import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import type { SnapTransitionConfig } from './snapTransition.config';
import {
  computeParticleGrid,
  computeWindVector,
  easeSnapProgress,
  mergeSnapConfig,
  parseHexColor01,
  readSnapUrlOverrides,
  shouldRunSnapAnimation,
  type ParticleGrid,
} from './snapTransition.logic';
import { captureViewportSnapshot } from './domCapture';
import {
  SnapDisintegrationRenderer,
  type SnapRenderFrame,
} from './snapRenderer';
import {
  resetSnapMarks,
  snapMark,
  snapMeasure,
  snapReportCacheReady,
  snapReportToWindow,
} from './snapPerf';

export interface SnapTransitionContextValue {
  triggerSnapTransition: (
    commitModeChange: () => void,
    overrides?: Partial<SnapTransitionConfig>
  ) => void;
}

const SnapTransitionContext = createContext<SnapTransitionContextValue | null>(
  null
);

export interface SnapTransitionProviderProps {
  children: ReactNode;
  config?: Partial<SnapTransitionConfig>;
}

interface CachedSnapshot {
  image: ImageBitmap | HTMLCanvasElement;
  fallbackBgHex: string;
  scrollX: number;
  scrollY: number;
  width: number;
  height: number;
  uploaded: boolean;
  uploadedOk: boolean;
}

interface ViewportMetrics {
  scrollX: number;
  scrollY: number;
  width: number;
  height: number;
}

interface Charge {
  token: number;
  config: SnapTransitionConfig;
  grid: ParticleGrid;
  frame: SnapRenderFrame;
  startedAt: number;
  fallback: [number, number, number];
}

type Phase = 'idle' | 'charging' | 'sweeping';

/** How long a stale cache may hold up navigation before we give up on the effect. */
const STALE_CAPTURE_DEADLINE_MS = 220;
/** First idle capture after mount, once the intro and first paint settle. */
const INITIAL_CAPTURE_DELAY_MS = 1200;
/** Quiet window after a navigation: never rasterise while the user arrives. */
const POST_NAVIGATION_QUIET_MS = 2400;
/** A pointer must rest on a plate before we pay for a capture during hover. */
const POINTER_INTENT_DELAY_MS = 120;
const PRESS_CANCEL_DISTANCE_PX = 10;
const PRESS_CANCEL_GRACE_MS = 250;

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

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve(null);
    }, ms);

    const finish = (value: T | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };

    promise.then(finish, () => finish(null));
  });
}

function inputPending(): boolean {
  const scheduling = (
    navigator as Navigator & {
      scheduling?: { isInputPending?: () => boolean };
    }
  ).scheduling;
  return typeof scheduling?.isInputPending === 'function'
    ? scheduling.isInputPending()
    : false;
}

export function SnapTransitionProvider({
  children,
  config: baseConfigOverrides,
}: SnapTransitionProviderProps) {
  const baseConfig = useMemo(
    () =>
      mergeSnapConfig({
        ...readSnapUrlOverrides(
          typeof window === 'undefined' ? '' : window.location.search
        ),
        ...baseConfigOverrides,
      }),
    [baseConfigOverrides]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<SnapDisintegrationRenderer | null>(null);
  const warmedRef = useRef(false);
  const phaseRef = useRef<Phase>('idle');
  const chargeRef = useRef<Charge | null>(null);
  const rafRef = useRef(0);
  const igniteRafRef = useRef(0);
  const runTokenRef = useRef(0);
  const epochRef = useRef(0);
  const navEpochRef = useRef(0);
  const suppressCaptureUntilRef = useRef(0);

  // A snapshot of the current viewport is captured ahead of time so opening a
  // project never waits for the (expensive) DOM rasterisation. The cache is
  // only valid for the exact scroll position and viewport it was taken at.
  const snapshotRef = useRef<CachedSnapshot | null>(null);
  const capturePromiseRef = useRef<Promise<CachedSnapshot | null> | null>(null);
  // The rasteriser mounts a temporary node while it draws. Those mutations are
  // not user-visible changes and must not invalidate the capture in flight.
  const capturingRef = useRef(false);

  const storeSnapshot = useCallback((next: CachedSnapshot | null) => {
    snapshotRef.current = next;
    snapReportCacheReady(Boolean(next), next?.scrollY ?? 0);
  }, []);

  const showCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) canvas.dataset.snapActive = 'true';
  }, []);

  const hideCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.dataset.snapActive = 'false';
      delete canvas.dataset.snapSnapshot;
    }
  }, []);

  const ensureRenderer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    let renderer = rendererRef.current;
    if (!renderer) {
      renderer = new SnapDisintegrationRenderer(canvas);
      rendererRef.current = renderer;
      warmedRef.current = false;
    }
    const { width, height } = renderer.resizeIfNeeded();
    return { renderer, width, height };
  }, []);

  // Create the renderer (and compile both programs) off the critical path so
  // the first transition never pays for shader compilation.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Nothing to warm for someone who never sees the effect.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => {
      ensureRenderer();
    }, 600);
    return () => window.clearTimeout(id);
  }, [ensureRenderer]);

  const captureSnapshot = useCallback(async (): Promise<CachedSnapshot | null> => {
    const epoch = epochRef.current;
    const viewport = readViewportMetrics();
    capturingRef.current = true;
    const result = await captureViewportSnapshot().finally(() => {
      capturingRef.current = false;
    });
    if (!result.canvas) return null;

    let image: ImageBitmap | HTMLCanvasElement = result.canvas;
    if (typeof createImageBitmap === 'function') {
      try {
        image = await createImageBitmap(result.canvas);
      } catch {
        image = result.canvas;
      }
    }

    // The route may have changed while the bitmap was decoding. Never let a
    // capture of the old page be cached for the new one.
    if (epoch !== epochRef.current) {
      if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) {
        image.close();
      }
      return null;
    }

    const snapshot: CachedSnapshot = {
      image,
      fallbackBgHex: result.fallbackBgHex,
      ...viewport,
      uploaded: false,
      uploadedOk: false,
    };
    storeSnapshot(snapshot);

    // Warm the texture while the page is idle so the click path does nothing
    // but draw.
    const renderer = rendererRef.current;
    if (renderer) {
      snapshot.uploadedOk = renderer.uploadSnapshot(snapshot.image);
      snapshot.uploaded = true;
    }

    return snapshot;
  }, [storeSnapshot]);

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

  // Idle pre-capture. This is the only place that rasterises the DOM outside a
  // click, and it is deferred to a real idle slot so it cannot stall scrolling.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let disposed = false;
    let timer = 0;
    let idle = 0;

    const clearTimers = () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
      if (idle && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idle);
        idle = 0;
      }
    };

    const run = () => {
      idle = 0;
      if (disposed || phaseRef.current !== 'idle') return;
      if (document.visibilityState !== 'visible') return;
      if (performance.now() < suppressCaptureUntilRef.current) {
        schedule(suppressCaptureUntilRef.current - performance.now());
        return;
      }
      if (isSameViewport(snapshotRef.current, readViewportMetrics())) return;
      if (document.readyState !== 'complete') {
        timer = window.setTimeout(run, 500);
        return;
      }
      if (inputPending()) {
        timer = window.setTimeout(run, 600);
        return;
      }
      if (
        document
          .getAnimations()
          .some((animation) => animation.playState === 'running')
      ) {
        timer = window.setTimeout(run, 400);
        return;
      }
      void getSnapshot();
    };

    const schedule = (delayMs = 450) => {
      if (disposed) return;
      clearTimers();
      const quiet = suppressCaptureUntilRef.current - performance.now();
      const wait = Math.max(delayMs, quiet, 0);
      const scheduledEpoch = navEpochRef.current;
      timer = window.setTimeout(() => {
        timer = 0;
        // A navigation happened after this was queued: the viewport it was
        // scheduled for no longer exists, so drop it instead of rasterising
        // the new page during the user's first moments on it.
        if (navEpochRef.current !== scheduledEpoch) return;
        if (typeof window.requestIdleCallback === 'function') {
          idle = window.requestIdleCallback(run, { timeout: 1500 });
        } else {
          run();
        }
      }, wait);
    };

    // Every real mutation bumps the epoch, which discards any capture that
    // started before it: a bitmap rasterised from the old DOM can never be
    // stored after the page has moved on. Scheduling is not triggered here —
    // React mounting a route mutates constantly, and a capture right after
    // navigation would land in the user's first scroll. Pointer intent, scroll
    // settling, resize and the initial load are what re-warm the cache.
    const invalidate = () => {
      epochRef.current += 1;
      storeSnapshot(null);
    };

    const observer = new MutationObserver((records) => {
      if (disposed) return;

      for (const record of records) {
        if (record.target === canvasRef.current) continue;
        // Anything the app or the perf readout owns is not a visual change.
        if (
          record.target instanceof Element &&
          record.target.closest('[data-snap-ignore]')
        ) {
          continue;
        }
        if (record.target.parentElement?.closest('[data-snap-ignore]')) {
          continue;
        }
        if (record.type === 'attributes') {
          if ((record.attributeName || '').startsWith('data-snap')) continue;
        }
        // The rasteriser mounts and removes one sandbox node on <body> while
        // it draws. That is not a change to the page, so it must not throw
        // away the capture it is currently producing.
        if (
          capturingRef.current &&
          record.type === 'childList' &&
          record.target === document.body
        ) {
          continue;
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

    // Programmatic scrolls (the route change resets scroll to zero) must not
    // queue a capture at the end of the quiet window.
    const onScroll = () => {
      if (performance.now() < suppressCaptureUntilRef.current) return;
      schedule(450);
    };
    const onResize = () => {
      invalidate();
      schedule(450);
    };
    const onNavigation = () => {
      invalidate();
      navEpochRef.current += 1;
      // Let the new route settle before touching the DOM rasteriser again.
      suppressCaptureUntilRef.current =
        performance.now() + POST_NAVIGATION_QUIET_MS;
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') schedule(300);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', onNavigation);
    window.addEventListener('popstate', onNavigation);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Let the intro and first paint settle before paying for a capture.
    schedule(INITIAL_CAPTURE_DELAY_MS);

    return () => {
      disposed = true;
      clearTimers();
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onNavigation);
      window.removeEventListener('popstate', onNavigation);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [getSnapshot, storeSnapshot]);

  const beginCharge = useCallback(
    (overrides?: Partial<SnapTransitionConfig>): Charge | null => {
      if (phaseRef.current !== 'idle') return null;
      if (typeof window === 'undefined') return null;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return null;
      }

      const canvas = canvasRef.current;
      if (!canvas) return null;

      const config = mergeSnapConfig({ ...baseConfig, ...overrides });
      const info = ensureRenderer();
      if (!info) return null;

      const token = ++runTokenRef.current;
      const wind = computeWindVector(config.windDirection, config.windAngleDeg);
      const color = parseHexColor01(config.krackleEdgeColor, [0.027, 0.216, 0.212]);
      const fallback = parseHexColor01(config.fallbackDustColor);
      const grid = computeParticleGrid(info.width, config);
      const frame: SnapRenderFrame = {
        progress: 0,
        elapsedSec: 0,
        isIgnitionOnly: true,
        wind,
        krackleEdgeColor: color,
        krackleEdgeIntensity: config.krackleEdgeIntensity,
        krackleStepFps: config.krackleStepFps,
        fallbackColor: fallback,
        hasSnapshot: false,
        inkDensity: config.inkDensity,
      };

      const charge: Charge = {
        token,
        config,
        grid,
        frame,
        startedAt: performance.now(),
        fallback,
      };
      chargeRef.current = charge;
      phaseRef.current = 'charging';

      resetSnapMarks();
      snapMark('snap:press');
      canvas.dataset.snapSnapshot = '0';

      if (!warmedRef.current) {
        info.renderer.warmUp(grid);
        warmedRef.current = true;
      }

      // Unhide and paint inside the press handler. The first visible frame must
      // never wait on a React render.
      showCanvas();
      info.renderer.render(frame, grid);
      snapMark('snap:visible');

      const tick = (now: number) => {
        if (chargeRef.current !== charge) return;
        charge.frame.elapsedSec = (now - charge.startedAt) * 0.001;
        rendererRef.current?.render(charge.frame, charge.grid);
        igniteRafRef.current = window.requestAnimationFrame(tick);
      };
      igniteRafRef.current = window.requestAnimationFrame(tick);

      return charge;
    },
    [baseConfig, ensureRenderer, showCanvas]
  );

  const cancelCharge = useCallback(() => {
    if (phaseRef.current !== 'charging') return;
    phaseRef.current = 'idle';
    chargeRef.current = null;
    if (igniteRafRef.current) {
      window.cancelAnimationFrame(igniteRafRef.current);
      igniteRafRef.current = 0;
    }
    rendererRef.current?.clear();
    hideCanvas();
    snapMark('snap:cancel');
  }, [hideCanvas]);

  const stopIgnition = useCallback(() => {
    if (igniteRafRef.current) {
      window.cancelAnimationFrame(igniteRafRef.current);
      igniteRafRef.current = 0;
    }
  }, []);

  const finishCharge = useCallback(
    (charge: Charge) => {
      if (runTokenRef.current !== charge.token) return;
      phaseRef.current = 'idle';
      chargeRef.current = null;
      stopIgnition();
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      rendererRef.current?.clear();
      hideCanvas();
      snapMeasure();
      snapReportToWindow();
    },
    [hideCanvas, stopIgnition]
  );

  const abortToInstant = useCallback(
    (commitModeChange: () => void) => {
      phaseRef.current = 'idle';
      chargeRef.current = null;
      stopIgnition();
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      rendererRef.current?.clear();
      hideCanvas();
      // A capture that lands after we navigated must not be cached for the
      // new route.
      epochRef.current += 1;
      navEpochRef.current += 1;
      storeSnapshot(null);
      snapMark('snap:instant');
      commitModeChange();
      snapMark('snap:committed');
      snapMeasure();
      snapReportToWindow();
    },
    [hideCanvas, stopIgnition, storeSnapshot]
  );

  const startSweep = useCallback(
    (charge: Charge, renderer: SnapDisintegrationRenderer) => {
      const duration = Math.max(240, charge.config.durationMs);
      let elapsed = 0;
      let last = performance.now();
      snapMark('snap:sweep-start');

      const tick = (now: number) => {
        if (runTokenRef.current !== charge.token) return;

        // Clamp the step so a slow frame cannot consume the whole sweep.
        // The effect always plays through; it may run a little longer under
        // load, but it never flashes and disappears.
        const delta = Math.min(Math.max(0, now - last), 50);
        last = now;
        elapsed += delta;

        const rawT = Math.min(1, elapsed / duration);
        charge.frame.elapsedSec = (now - charge.startedAt) * 0.001;
        charge.frame.isIgnitionOnly = false;
        charge.frame.progress = easeSnapProgress(rawT);

        renderer.render(charge.frame, charge.grid);

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          snapMark('snap:sweep-end');
          finishCharge(charge);
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [finishCharge]
  );

  const runTransition = useCallback(
    async (charge: Charge, commitModeChange: () => void) => {
      const token = charge.token;
      const info = ensureRenderer();
      const renderer = info?.renderer;
      const canvas = canvasRef.current;
      if (!renderer || !canvas) {
        abortToInstant(commitModeChange);
        return;
      }

      const viewport = readViewportMetrics();
      let snapshot = isSameViewport(snapshotRef.current, viewport)
        ? snapshotRef.current
        : null;

      if (!snapshot) {
        // The idle capture is stale. Give it a hard deadline: a cold click must
        // never stall the navigation on a blank overlay.
        snapMark('snap:capture-start');
        snapshot = await withDeadline(
          getSnapshot(),
          STALE_CAPTURE_DEADLINE_MS
        );
        if (runTokenRef.current !== token) return;
        if (!snapshot) {
          abortToInstant(commitModeChange);
          return;
        }
        snapMark('snap:captured');
      }

      stopIgnition();

      if (!snapshot.uploaded) {
        snapshot.uploadedOk = renderer.uploadSnapshot(snapshot.image);
        snapshot.uploaded = true;
      }

      charge.frame.isIgnitionOnly = false;
      charge.frame.progress = 0;
      charge.frame.hasSnapshot = snapshot.uploadedOk;
      charge.frame.fallbackColor = parseHexColor01(
        snapshot.fallbackBgHex,
        charge.fallback
      );

      // Show the captured page on the overlay before the route swaps
      // underneath it, so the hand-off is invisible.
      renderer.render(charge.frame, charge.grid);
      canvas.dataset.snapSnapshot = snapshot.uploadedOk ? '1' : '0';

      // Commit while the snapshot is on screen. React mounts the case study
      // during the ignition hold instead of after it.
      commitModeChange();
      snapMark('snap:committed');
      epochRef.current += 1;
      navEpochRef.current += 1;
      storeSnapshot(null);
      suppressCaptureUntilRef.current =
        performance.now() + POST_NAVIGATION_QUIET_MS;

      // Give React and the browser a frame to mount and paint the case study
      // before the sweep starts revealing it.
      await nextFrame();
      await nextFrame();
      if (runTokenRef.current !== token) return;

      const remaining =
        charge.config.minIgnitionMs - (performance.now() - charge.startedAt);
      if (remaining > 0) {
        await delay(remaining);
        if (runTokenRef.current !== token) return;
      }

      startSweep(charge, renderer);
    },
    [abortToInstant, ensureRenderer, getSnapshot, startSweep, stopIgnition, storeSnapshot]
  );

  const triggerSnapTransition = useCallback(
    (
      commitModeChange: () => void,
      perCallOverrides?: Partial<SnapTransitionConfig>
    ) => {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!shouldRunSnapAnimation(prefersReducedMotion)) {
        snapMark('snap:instant');
        commitModeChange();
        return;
      }

      if (phaseRef.current === 'sweeping') return;

      // A press already charged the edge; reuse it so the sweep starts from the
      // moment the click lands instead of restarting the ignition.
      const charge =
        chargeRef.current ?? beginCharge(perCallOverrides ?? undefined);
      if (!charge) {
        commitModeChange();
        return;
      }

      phaseRef.current = 'sweeping';
      void runTransition(charge, commitModeChange);
    },
    [beginCharge, runTransition]
  );

  // Press intent: begin the (cheap) ignition on pointerdown so the crackle is
  // already charging by the time the click resolves. Abort on drag, scroll or
  // cancel; nothing navigates until the click handler runs.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let active = false;
    let downX = 0;
    let downY = 0;
    let graceTimer = 0;

    const detach = () => {
      active = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };

    const onMove = (event: PointerEvent) => {
      if (!active) return;
      if (
        Math.hypot(event.clientX - downX, event.clientY - downY) >
        PRESS_CANCEL_DISTANCE_PX
      ) {
        detach();
        cancelCharge();
      }
    };

    const onUp = () => {
      detach();
      window.clearTimeout(graceTimer);
      graceTimer = window.setTimeout(() => {
        graceTimer = 0;
        cancelCharge();
      }, PRESS_CANCEL_GRACE_MS);
    };

    const onCancel = () => {
      detach();
      cancelCharge();
    };

    const onScroll = () => {
      if (!active) return;
      detach();
      cancelCharge();
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || event.pointerType === 'touch') return;
      if (phaseRef.current !== 'idle') return;
      const target =
        event.target instanceof Element
          ? event.target.closest('[data-snap-open]')
          : null;
      if (!target) return;

      active = true;
      downX = event.clientX;
      downY = event.clientY;
      window.clearTimeout(graceTimer);
      beginCharge();

      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onCancel, { passive: true });
    };

    document.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      detach();
      window.clearTimeout(graceTimer);
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, [beginCharge, cancelCharge]);

  // Pointer intent: if the cache is stale, start a capture as the cursor comes
  // to rest on something openable. By the time the click lands, the bitmap is
  // usually ready. A short dwell avoids capturing while the mouse sweeps across
  // twelve plates.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let intentTimer = 0;
    let hovered: Element | null = null;

    const scheduleIntent = () => {
      window.clearTimeout(intentTimer);
      // Right after a navigation the page must be left alone for a moment. If
      // the cursor is already resting on a plate, retry when the quiet window
      // ends instead of dropping the only chance to warm the cache.
      const quiet = Math.max(
        0,
        suppressCaptureUntilRef.current - performance.now()
      );
      intentTimer = window.setTimeout(
        () => {
          intentTimer = 0;
          if (phaseRef.current !== 'idle') return;
          if (!hovered || !hovered.isConnected) return;
          if (isSameViewport(snapshotRef.current, readViewportMetrics())) return;
          void getSnapshot();
        },
        Math.max(POINTER_INTENT_DELAY_MS, quiet + POINTER_INTENT_DELAY_MS)
      );
    };

    const onIntent = (event: Event) => {
      if (phaseRef.current !== 'idle') return;
      const target =
        event.target instanceof Element
          ? event.target.closest('[data-snap-open]')
          : null;
      if (!target) return;
      hovered = target;
      if (isSameViewport(snapshotRef.current, readViewportMetrics())) return;
      scheduleIntent();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!hovered) return;
      const next = event.relatedTarget;
      if (next instanceof Node && hovered.contains(next)) return;
      hovered = null;
      window.clearTimeout(intentTimer);
      intentTimer = 0;
    };

    document.addEventListener('pointerover', onIntent, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    document.addEventListener('focusin', onIntent);
    return () => {
      window.clearTimeout(intentTimer);
      document.removeEventListener('pointerover', onIntent);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('focusin', onIntent);
    };
  }, [getSnapshot]);

  useEffect(() => {
    return () => {
      // Invalidate any in-flight capture so its late resolution cannot draw
      // into a disposed renderer or update an unmounted tree.
      runTokenRef.current += 1;
      epochRef.current += 1;
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (igniteRafRef.current) window.cancelAnimationFrame(igniteRafRef.current);
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  const contextValue = useMemo<SnapTransitionContextValue>(
    () => ({ triggerSnapTransition }),
    [triggerSnapTransition]
  );

  return (
    <SnapTransitionContext.Provider value={contextValue}>
      {children}
      <canvas
        ref={canvasRef}
        data-testid="snap-transition-canvas"
        data-snap-ignore="true"
        data-snap-active="false"
        aria-hidden="true"
        className="snap-overlay pointer-events-none fixed inset-0 z-[9998] h-full w-full"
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

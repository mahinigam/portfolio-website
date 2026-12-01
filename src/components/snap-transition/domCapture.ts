import { domToCanvas } from 'modern-screenshot';

export interface ViewportCaptureResult {
  canvas: HTMLCanvasElement | null;
  fallbackBgHex: string;
  timedOut: boolean;
}

function rgbStringToHex(cssColor: string): string {
  const match = cssColor.match(/\d+/g);
  if (!match || match.length < 3) return '#0f172a';
  const [r, g, b] = match.slice(0, 3).map((v) =>
    Math.max(0, Math.min(255, Number(v)))
      .toString(16)
      .padStart(2, '0')
  );
  return `#${r}${g}${b}`;
}

function readViewportBackgroundColor(): string {
  if (typeof window === 'undefined') return '#0f172a';
  const bodyBg = getComputedStyle(document.body).backgroundColor;
  if (bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' && bodyBg !== 'transparent') {
    return bodyBg;
  }
  const rootBg = getComputedStyle(document.documentElement).backgroundColor;
  if (rootBg && rootBg !== 'rgba(0, 0, 0, 0)' && rootBg !== 'transparent') {
    return rootBg;
  }
  return '#0f172a';
}

export async function captureViewportSnapshot(
  timeoutMs: number
): Promise<ViewportCaptureResult> {
  const computedBg = readViewportBackgroundColor();
  const fallbackBgHex = rgbStringToHex(computedBg);

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { canvas: null, fallbackBgHex, timedOut: false };
  }

  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const scrollX = window.scrollX || 0;
  const scrollY = window.scrollY || 0;

  let timedOut = false;
  let timerId = 0;

  const capturePromise = domToCanvas(document.body, {
    width: vw,
    height: vh,
    scale: 1,
    backgroundColor: computedBg,
    style:
      scrollX !== 0 || scrollY !== 0
        ? {
            marginLeft: `${-scrollX}px`,
            marginTop: `${-scrollY}px`,
          }
        : undefined,
    filter: (node) => {
      if (node instanceof Element && node.hasAttribute('data-snap-ignore')) {
        return false;
      }
      return true;
    },
  }).catch(() => null);

  const timeoutPromise = new Promise<null>((resolve) => {
    timerId = window.setTimeout(() => {
      timedOut = true;
      resolve(null);
    }, Math.max(25, timeoutMs));
  });

  const canvas = await Promise.race([capturePromise, timeoutPromise]);
  window.clearTimeout(timerId);

  return { canvas, fallbackBgHex, timedOut };
}

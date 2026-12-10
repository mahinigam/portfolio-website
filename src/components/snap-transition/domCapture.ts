import { SNAP_STYLE_PROPERTIES } from './snapStyleProperties';

export interface ViewportCaptureResult {
  canvas: HTMLCanvasElement | null;
  fallbackBgHex: string;
  timedOut: boolean;
}

const OFFSCREEN_ATTR = 'data-snap-offscreen';
const COLLAPSE_ATTR = 'data-snap-collapse';
const PIN_ATTR = 'data-snap-pin';
const CULL_SELECTOR = '[data-snap-chunk], main > section, footer';
const PIN_SELECTOR = 'header';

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

/**
 * The screenshot library walks every node and copies its computed style.
 * That is fine for a small page, but this portfolio carries twelve dense
 * vector plates. Mark whole chunks that sit completely below the viewport so
 * the capture only styles what can actually be seen. Removing content below
 * the viewport is safe: it cannot change the layout of the visible slice.
 */
function markBelowViewportChunks(): () => void {
  if (typeof window === 'undefined') return () => {};

  const viewportHeight = window.innerHeight;
  const marked: HTMLElement[] = [];

  for (const element of document.querySelectorAll<HTMLElement>(CULL_SELECTOR)) {
    if (element.hasAttribute('data-snap-ignore')) continue;
    if (element.closest(`[${OFFSCREEN_ATTR}]`)) continue;

    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    if (rect.top < viewportHeight) continue;

    element.setAttribute(OFFSCREEN_ATTR, '');
    marked.push(element);
  }

  return () => {
    for (const element of marked) {
      element.removeAttribute(OFFSCREEN_ATTR);
    }
  };
}

/**
 * Content above the viewport is invisible, but it still decides where the
 * visible slice starts. Deleting it would shift every later section upwards
 * and misalign the snapshot, so instead the clone keeps an empty box of the
 * same size. The box costs nothing to style and preserves the layout exactly.
 *
 * The size is carried on the attribute so the clone callback can rebuild the
 * box without touching the live DOM during the capture.
 */
function markAboveViewportBoxes(): () => void {
  if (typeof window === 'undefined') return () => {};

  const marked: HTMLElement[] = [];
  const candidates = document.querySelectorAll<HTMLElement>(CULL_SELECTOR);

  for (const element of candidates) {
    if (element.hasAttribute('data-snap-ignore')) continue;
    if (element.closest(`[${COLLAPSE_ATTR}]`)) continue;

    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    if (rect.bottom > 0) continue;

    // An absolutely positioned or transformed descendant can paint outside
    // the element's own box. Only collapse when the whole subtree really is
    // offscreen, otherwise the snapshot would lose visible pixels.
    let escapesViewport = false;
    for (const descendant of element.querySelectorAll('*')) {
      const descendantRect = descendant.getBoundingClientRect();
      if (descendantRect.width === 0 && descendantRect.height === 0) continue;
      if (descendantRect.bottom > 0) {
        escapesViewport = true;
        break;
      }
    }
    if (escapesViewport) continue;

    element.setAttribute(
      COLLAPSE_ATTR,
      `${Math.ceil(rect.width)}x${Math.ceil(rect.height)}`
    );
    marked.push(element);
  }

  return () => {
    for (const element of marked) {
      element.removeAttribute(COLLAPSE_ATTR);
    }
  };
}

/**
 * A sticky header lives at the top of the document, not the top of the
 * scrolled viewport. In the static clone it would be shifted out of frame.
 * Tag it so the clone callback can pin the copied header to the viewport top.
 */
function markStickyHeaders(): () => void {
  if (typeof window === 'undefined') return () => {};

  const pinned: HTMLElement[] = [];
  const headers = document.querySelectorAll<HTMLElement>(PIN_SELECTOR);

  for (const header of headers) {
    if (getComputedStyle(header).position !== 'sticky') continue;
    header.setAttribute(PIN_ATTR, '');
    pinned.push(header);
  }

  return () => {
    for (const header of pinned) {
      header.removeAttribute(PIN_ATTR);
    }
  };
}

function makeClonePreparer(scrollY: number): (cloned: Node) => void {
  return (cloned: Node) => {
    if (!(cloned instanceof HTMLElement)) return;

    if (cloned.hasAttribute(PIN_ATTR)) {
      // Keep the header in the flow so it still reserves its height, but move
      // it visually back to the top of the scrolled viewport. A transform does
      // not affect layout, unlike `position: fixed`, which would pull every
      // following section upwards by the header's height.
      cloned.style.zIndex = '50';
      cloned.style.transform = `translateY(${scrollY}px)`;
      return;
    }

    const box = cloned.getAttribute(COLLAPSE_ATTR);
    if (!box) return;

    const [width, height] = box.split('x');
    cloned.style.boxSizing = 'border-box';
    cloned.style.width = `${width}px`;
    cloned.style.height = `${height}px`;
    cloned.style.background = 'transparent';
  };
}

function shouldCloneNode(node: Node): boolean {
  if (node instanceof Element) {
    if (node.hasAttribute('data-snap-ignore')) return false;
    if (node.hasAttribute(OFFSCREEN_ATTR)) return false;
    if (node.hasAttribute(COLLAPSE_ATTR)) return true;
    return !node.closest(`[${COLLAPSE_ATTR}]`);
  }

  // Text inside a collapsed box is invisible and must not be cloned either.
  return !node.parentElement?.closest(`[${COLLAPSE_ATTR}]`);
}

export async function captureViewportSnapshot(): Promise<ViewportCaptureResult> {
  const computedBg = readViewportBackgroundColor();
  const fallbackBgHex = rgbStringToHex(computedBg);

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { canvas: null, fallbackBgHex, timedOut: false };
  }

  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const scrollX = window.scrollX || 0;
  const scrollY = window.scrollY || 0;

  const below = markBelowViewportChunks();
  const above = markAboveViewportBoxes();
  const unpin = markStickyHeaders();

  try {
    // Loaded on first use: the rasteriser is only needed after the page is
    // interactive, so it should not sit in the entry chunk.
    const { domToCanvas } = await import('modern-screenshot');
    const full = await domToCanvas(document.body, {
      width: vw,
      // The clone is shifted up by the scroll offset so the visible slice
      // starts at y = 0, so it has to be tall enough to hold that slice.
      height: vh + scrollY,
      scale: 1,
      backgroundColor: computedBg,
      style:
        scrollX !== 0 || scrollY !== 0
          ? {
              marginLeft: `${-scrollX}px`,
              marginTop: `${-scrollY}px`,
            }
          : undefined,
      filter: shouldCloneNode,
      onCloneEachNode: makeClonePreparer(scrollY),
      includeStyleProperties: SNAP_STYLE_PROPERTIES as string[],
    });

    if (scrollY === 0 && scrollX === 0) {
      return { canvas: full, fallbackBgHex, timedOut: false };
    }

    // The visible slice is the first `vh` pixels of the shifted capture.
    const cropped = document.createElement('canvas');
    cropped.width = vw;
    cropped.height = vh;
    const ctx = cropped.getContext('2d');
    if (!ctx) {
      return { canvas: full, fallbackBgHex, timedOut: false };
    }
    ctx.drawImage(full, 0, 0, vw, vh, 0, 0, vw, vh);

    return { canvas: cropped, fallbackBgHex, timedOut: false };
  } catch {
    return { canvas: null, fallbackBgHex, timedOut: false };
  } finally {
    unpin();
    above();
    below();
  }
}

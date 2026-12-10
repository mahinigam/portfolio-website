/**
 * Lightweight phase instrumentation for the snap transition.
 *
 * Disabled entirely unless `?perf=1` is present, so production pays one
 * `URLSearchParams` read and nothing else. When enabled it records marks with
 * `performance.mark` (readable from Playwright) and paints a small readout that
 * turns a "feels slow" report into numbers.
 */

const PERF_QUERY_FLAG = 'perf';

const isBrowser = typeof window !== 'undefined';

export const SNAP_PERF_ENABLED: boolean = (() => {
  if (!isBrowser) return false;
  try {
    return new URLSearchParams(window.location.search).has(PERF_QUERY_FLAG);
  } catch {
    return false;
  }
})();

const MARK_NAMES = [
  'snap:press',
  'snap:visible',
  'snap:capture-start',
  'snap:captured',
  'snap:committed',
  'snap:sweep-start',
  'snap:sweep-end',
  'snap:instant',
  'snap:cancel',
] as const;

export type SnapMarkName = (typeof MARK_NAMES)[number];

export function snapMark(name: SnapMarkName): void {
  if (!SNAP_PERF_ENABLED) return;
  try {
    performance.mark(name);
  } catch {
    // Older engines: timing is a diagnostic, never let it break the effect.
  }
}

export function resetSnapMarks(): void {
  if (!SNAP_PERF_ENABLED) return;
  for (const name of MARK_NAMES) {
    try {
      performance.clearMarks(name);
    } catch {
      // ignore
    }
  }
  try {
    performance.clearMeasures();
  } catch {
    // ignore
  }
}

const MEASURES: ReadonlyArray<readonly [string, SnapMarkName, SnapMarkName]> = [
  ['press→visible', 'snap:press', 'snap:visible'],
  ['press→captured', 'snap:press', 'snap:captured'],
  ['press→committed', 'snap:press', 'snap:committed'],
  ['press→sweep-start', 'snap:press', 'snap:sweep-start'],
  ['press→done', 'snap:press', 'snap:sweep-end'],
];

let overlay: HTMLElement | null = null;

function renderOverlay(): void {
  if (!SNAP_PERF_ENABLED || !isBrowser) return;
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.setAttribute('data-snap-perf', '');
    overlay.setAttribute('data-snap-ignore', 'true');
    overlay.setAttribute('aria-hidden', 'true');
    Object.assign(overlay.style, {
      position: 'fixed',
      left: '8px',
      bottom: '8px',
      zIndex: '10000',
      padding: '8px 10px',
      background: 'rgba(3, 8, 9, 0.88)',
      color: '#7ef0e6',
      font: '11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace',
      whiteSpace: 'pre',
      pointerEvents: 'none',
      border: '1px solid rgba(126, 240, 230, 0.25)',
      borderRadius: '4px',
    });
    document.body.appendChild(overlay);
  }
  overlay.textContent = getSnapPerfReport().join('\n');
}

export function getSnapPerfReport(): string[] {
  if (!SNAP_PERF_ENABLED) return [];
  const lines: string[] = [];
  for (const [label, from, to] of MEASURES) {
    const start = performance.getEntriesByName(from, 'mark')[0];
    const end = performance.getEntriesByName(to, 'mark')[0];
    if (!start || !end) continue;
    lines.push(`${label.padEnd(16)} ${Math.round(end.startTime - start.startTime)}ms`);
  }
  return lines;
}

export function snapMeasure(): void {
  if (!SNAP_PERF_ENABLED) return;
  for (const [label, from, to] of MEASURES) {
    try {
      performance.measure(label, from, to);
    } catch {
      // A missing mark just means that phase did not run.
    }
  }
  renderOverlay();
}

/** Test hook: expose the raw mark offsets on the window. */
export function snapReportToWindow(): void {
  if (!SNAP_PERF_ENABLED || !isBrowser) return;
  const marks: Record<string, number> = {};
  for (const name of MARK_NAMES) {
    const entry = performance.getEntriesByName(name, 'mark')[0];
    if (entry) marks[name] = entry.startTime;
  }
  (window as unknown as { __snapPerf?: unknown }).__snapPerf = marks;
}

/**
 * Test hook: whether a fresh viewport snapshot is cached, and at which scroll
 * position. The perf specs wait on this instead of sleeping, so "warm" is a
 * real precondition and not a guess about how fast the machine is.
 */
export function snapReportCacheReady(ready: boolean, scrollY = 0): void {
  if (!SNAP_PERF_ENABLED || !isBrowser) return;
  const target = window as unknown as {
    __snapSnapshotReady?: boolean;
    __snapSnapshotScrollY?: number;
  };
  target.__snapSnapshotReady = ready;
  target.__snapSnapshotScrollY = ready ? scrollY : 0;
}

export const MAGNETIC_DEFAULTS = {
  maxOuterPx: 7,
  maxInnerPx: 2.5,
  enterLerp: 0.16,
  leaveLerp: 0.12,
  settleEpsilon: 0.05,
} as const

export interface MagneticOffset {
  x: number
  y: number
}

interface MagneticRect {
  left: number
  top: number
  width: number
  height: number
}

interface MagneticItem {
  el: HTMLElement
  rect: MagneticRect | null
  active: boolean
  ox: number
  oy: number
  ix: number
  iy: number
  tox: number
  toy: number
  tix: number
  tiy: number
  onEnter: () => void
  onMove: (event: PointerEvent) => void
  onReset: () => void
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

export function computeMagneticTarget(
  pointerX: number,
  pointerY: number,
  rect: MagneticRect,
  maxOffset: number,
): MagneticOffset {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 }
  }
  const halfW = rect.width / 2
  const halfH = rect.height / 2
  return {
    x: clamp((pointerX - (rect.left + halfW)) / halfW, -1, 1) * maxOffset,
    y: clamp((pointerY - (rect.top + halfH)) / halfH, -1, 1) * maxOffset,
  }
}

export function stepMagneticValue(
  current: number,
  target: number,
  alpha: number,
  epsilon = MAGNETIC_DEFAULTS.settleEpsilon,
): number {
  const next = current + (target - current) * alpha
  return Math.abs(target - next) <= epsilon ? target : next
}

const fmtPx = (value: number): string => (value === 0 ? '0px' : `${value.toFixed(2)}px`)

const writeVars = (el: HTMLElement, ox: number, oy: number, ix: number, iy: number): void => {
  el.style.setProperty('--mx', fmtPx(ox))
  el.style.setProperty('--my', fmtPx(oy))
  el.style.setProperty('--mix', fmtPx(ix))
  el.style.setProperty('--miy', fmtPx(iy))
}

export function initMagneticButtons(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const elements = document.querySelectorAll<HTMLElement>('[data-magnetic]')
  if (elements.length === 0) {
    return () => {}
  }

  const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

  let rafId = 0
  let attached = false

  const stopLoop = (): void => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  const items: MagneticItem[] = Array.from(elements, (el) => {
    const item: MagneticItem = {
      el,
      rect: null,
      active: false,
      ox: 0,
      oy: 0,
      ix: 0,
      iy: 0,
      tox: 0,
      toy: 0,
      tix: 0,
      tiy: 0,
      onEnter: () => {
        item.active = true
        item.rect = el.getBoundingClientRect()
      },
      onMove: (event: PointerEvent) => {
        if (!item.rect) {
          item.rect = el.getBoundingClientRect()
        }
        const outer = computeMagneticTarget(event.clientX, event.clientY, item.rect, MAGNETIC_DEFAULTS.maxOuterPx)
        const inner = computeMagneticTarget(event.clientX, event.clientY, item.rect, MAGNETIC_DEFAULTS.maxInnerPx)
        item.active = true
        item.tox = outer.x
        item.toy = outer.y
        item.tix = inner.x
        item.tiy = inner.y
        startLoop()
      },
      onReset: () => {
        item.active = false
        item.rect = null
        item.tox = 0
        item.toy = 0
        item.tix = 0
        item.tiy = 0
        startLoop()
      },
    }
    return item
  })

  const tick = (): void => {
    let moving = false
    for (const item of items) {
      const alpha = item.active ? MAGNETIC_DEFAULTS.enterLerp : MAGNETIC_DEFAULTS.leaveLerp
      item.ox = stepMagneticValue(item.ox, item.tox, alpha)
      item.oy = stepMagneticValue(item.oy, item.toy, alpha)
      item.ix = stepMagneticValue(item.ix, item.tix, alpha)
      item.iy = stepMagneticValue(item.iy, item.tiy, alpha)
      writeVars(item.el, item.ox, item.oy, item.ix, item.iy)
      if (item.ox !== item.tox || item.oy !== item.toy || item.ix !== item.tix || item.iy !== item.tiy) {
        moving = true
      }
    }
    rafId = moving ? requestAnimationFrame(tick) : 0
  }

  const startLoop = (): void => {
    if (rafId === 0) {
      rafId = requestAnimationFrame(tick)
    }
  }

  const attachListeners = (): void => {
    if (attached) return
    attached = true
    for (const item of items) {
      item.el.addEventListener('pointerenter', item.onEnter)
      item.el.addEventListener('pointermove', item.onMove)
      item.el.addEventListener('pointerleave', item.onReset)
      item.el.addEventListener('pointercancel', item.onReset)
      item.el.addEventListener('blur', item.onReset)
    }
  }

  const detachListeners = (): void => {
    if (!attached) return
    attached = false
    for (const item of items) {
      item.el.removeEventListener('pointerenter', item.onEnter)
      item.el.removeEventListener('pointermove', item.onMove)
      item.el.removeEventListener('pointerleave', item.onReset)
      item.el.removeEventListener('pointercancel', item.onReset)
      item.el.removeEventListener('blur', item.onReset)
    }
  }

  const resetAllImmediate = (): void => {
    stopLoop()
    for (const item of items) {
      item.active = false
      item.rect = null
      item.ox = 0
      item.oy = 0
      item.ix = 0
      item.iy = 0
      item.tox = 0
      item.toy = 0
      item.tix = 0
      item.tiy = 0
      writeVars(item.el, 0, 0, 0, 0)
    }
  }

  const sync = (): void => {
    if (pointerQuery.matches && !motionQuery.matches) {
      attachListeners()
    } else {
      detachListeners()
      resetAllImmediate()
    }
  }

  pointerQuery.addEventListener('change', sync)
  motionQuery.addEventListener('change', sync)
  sync()

  return () => {
    pointerQuery.removeEventListener('change', sync)
    motionQuery.removeEventListener('change', sync)
    detachListeners()
    resetAllImmediate()
  }
}

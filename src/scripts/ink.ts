export interface SoakRect {
  left: number
  top: number
  width: number
  height: number
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

export function computeSoakOrigin(
  clientX: number,
  clientY: number,
  rect: SoakRect,
): { x: number; y: number } {
  if (clientX === 0 && clientY === 0) {
    return { x: rect.width / 2, y: rect.height / 2 }
  }

  return {
    x: clamp(clientX - rect.left, 0, rect.width),
    y: clamp(clientY - rect.top, 0, rect.height),
  }
}

export function initInkSystem(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return
  }

  const stampElements = document.querySelectorAll<HTMLElement>('[data-ink-stamp]')
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

  if (stampElements.length > 0) {
    if (motionQuery.matches || typeof IntersectionObserver === 'undefined') {
      stampElements.forEach((el) => {
        el.classList.add('is-stamped')
      })
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            entry.target.classList.add('is-stamped')
            io.unobserve(entry.target)
          })
        },
        { threshold: 0.15, rootMargin: '0px 0px -2% 0px' },
      )

      stampElements.forEach((el) => {
        io.observe(el)
      })
    }
  }

  const soakTimers = new WeakMap<HTMLElement, number>()

  document.addEventListener('click', (event: MouseEvent) => {
    if (motionQuery.matches) return

    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ink-soak]') : null
    if (!target) return

    const existingTimer = soakTimers.get(target)
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer)
    }

    const origin = computeSoakOrigin(event.clientX, event.clientY, target.getBoundingClientRect())
    target.style.setProperty('--soak-x', `${origin.x.toFixed(1)}px`)
    target.style.setProperty('--soak-y', `${origin.y.toFixed(1)}px`)

    target.classList.remove('is-soaking')
    void target.offsetWidth
    target.classList.add('is-soaking')

    const cleanup = (): void => {
      const timerId = soakTimers.get(target)
      if (timerId !== undefined) {
        window.clearTimeout(timerId)
        soakTimers.delete(target)
      }
      target.classList.remove('is-soaking')
    }

    target.addEventListener('animationend', cleanup, { once: true })

    const timerId = window.setTimeout(() => {
      target.removeEventListener('animationend', cleanup)
      soakTimers.delete(target)
      target.classList.remove('is-soaking')
    }, 650)

    soakTimers.set(target, timerId)
  })
}

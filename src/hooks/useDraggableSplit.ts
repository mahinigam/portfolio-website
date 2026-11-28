import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { SplitMode } from '../types/portfolio'

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)
const NASH_WIDTH = 38

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useDraggableSplit() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const animationRef = useRef<number | null>(null)
  const [leftWidth, setLeftWidth] = useState(NASH_WIDTH)
  const [isDragging, setIsDragging] = useState(false)

  const mode = useMemo<SplitMode>(() => {
    if (leftWidth > 50) return 'aggressive-index'
    if (leftWidth < 25) return 'aggressive-canvas'
    return 'balanced'
  }, [leftWidth])

  const cancelSnap = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }
  }, [])

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const next = ((clientX - rect.left) / rect.width) * 100
    setLeftWidth(clamp(next, 14, 68))
  }, [])

  const nudgeSplit = useCallback((delta: number) => {
    cancelSnap()
    setLeftWidth((current) => clamp(current + delta, 14, 68))
  }, [cancelSnap])

  const resetSplit = useCallback(() => {
    cancelSnap()
    setLeftWidth(NASH_WIDTH)
  }, [cancelSnap])

  const snapToEquilibrium = useCallback(() => {
    cancelSnap()
    if (prefersReducedMotion()) {
      setLeftWidth(NASH_WIDTH)
      return
    }

    const startedAt = performance.now()
    const startWidth = leftWidth
    const duration = 1500

    const animate = (now: number) => {
      const elapsed = clamp((now - startedAt) / duration, 0, 1)
      const eased = easeOutCubic(elapsed)
      setLeftWidth(startWidth + (NASH_WIDTH - startWidth) * eased)

      if (elapsed < 1) {
        animationRef.current = requestAnimationFrame(animate)
      }
    }

    animationRef.current = requestAnimationFrame(animate)
  }, [cancelSnap, leftWidth])

  const beginDrag = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    cancelSnap()
    setIsDragging(true)
    updateFromClientX(event.clientX)
  }, [cancelSnap, updateFromClientX])

  useEffect(() => {
    if (!isDragging) return undefined

    const handleMove = (event: PointerEvent) => updateFromClientX(event.clientX)
    const handleUp = () => {
      setIsDragging(false)
      snapToEquilibrium()
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp, { once: true })
    window.addEventListener('pointercancel', handleUp, { once: true })

    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
    }
  }, [isDragging, snapToEquilibrium, updateFromClientX])

  useEffect(() => () => cancelSnap(), [cancelSnap])

  return {
    containerRef,
    leftWidth,
    mode,
    isDragging,
    beginDrag,
    nudgeSplit,
    resetSplit,
  }
}

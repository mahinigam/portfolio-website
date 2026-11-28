import { useEffect, useRef, useState, type RefObject } from 'react'

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

export function useScrollVelocity(lineRef: RefObject<HTMLDivElement | null>): boolean {
  const previousY = useRef(typeof window === 'undefined' ? 0 : window.scrollY)
  const previousTime = useRef(typeof performance === 'undefined' ? 0 : performance.now())
  const targetVelocity = useRef(0)
  const velocityRef = useRef(0)
  const intensityRef = useRef(0)
  const [isAccelerating, setIsAccelerating] = useState(false)

  useEffect(() => {
    let frameId: number | null = null
    let running = false

    const applyLineStyle = (progress: number, intensity: number) => {
      const node = lineRef.current
      if (!node) return
      const glow = 0.2 + intensity * 0.6
      node.style.height = `${progress * 100}%`
      node.style.opacity = String(0.5 + intensity * 0.5)
      node.style.boxShadow = `0 0 ${20 + intensity * 40}px rgba(0, 168, 168, ${glow})`
    }

    const step = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
      const progress = clamp(window.scrollY / maxScroll, 0, 1)

      const velocity = velocityRef.current + (targetVelocity.current - velocityRef.current) * 0.18
      const intensity = intensityRef.current + (clamp(Math.abs(velocity) / 2.4, 0, 1) - intensityRef.current) * 0.14

      velocityRef.current = velocity
      intensityRef.current = intensity
      targetVelocity.current *= 0.86

      applyLineStyle(progress, intensity)

      const nextAccelerating = intensity > 0.18
      setIsAccelerating((prev) => (prev === nextAccelerating ? prev : nextAccelerating))

      if (Math.abs(velocity) > 0.001 || intensity > 0.002 || Math.abs(targetVelocity.current) > 0.001) {
        frameId = requestAnimationFrame(step)
      } else {
        velocityRef.current = 0
        intensityRef.current = 0
        targetVelocity.current = 0
        applyLineStyle(progress, 0)
        setIsAccelerating((prev) => (prev ? false : prev))
        running = false
      }
    }

    const startLoop = () => {
      if (!running) {
        running = true
        frameId = requestAnimationFrame(step)
      }
    }

    const readScroll = () => {
      const now = performance.now()
      const currentY = window.scrollY
      const deltaY = currentY - previousY.current
      const deltaTime = Math.max(now - previousTime.current, 16)
      targetVelocity.current = deltaY / deltaTime
      previousY.current = currentY
      previousTime.current = now
      startLoop()
    }

    window.addEventListener('scroll', readScroll, { passive: true })
    window.addEventListener('resize', readScroll, { passive: true })
    readScroll()

    return () => {
      window.removeEventListener('scroll', readScroll)
      window.removeEventListener('resize', readScroll)
      if (frameId !== null) cancelAnimationFrame(frameId)
    }
  }, [lineRef])

  return isAccelerating
}

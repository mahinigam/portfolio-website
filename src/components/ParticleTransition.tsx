import { useEffect, useRef } from 'react'
import { useMode } from '../hooks/useMode'
import type { Mode } from '../types/portfolio'

interface Particle {
  angle: number
  speed: number
  drift: number
  radius: number
  size: number
  life: number
  delay: number
  color: string
  shape: 'dot' | 'square'
}

const PALETTE: Record<Mode, readonly string[]> = {
  atlas: ['#171717', '#3A3833', '#5C5B56', '#C93D1F', '#C93D1F'],
  instrument: ['#E8A33D', '#F5D2A0', '#FFFFFF', '#E8A33D', '#B87A24'],
}

const DURATION = 1150

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3)
}

export default function ParticleTransition() {
  const { transition } = useMode()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    if (!transition || prefersReducedMotion()) return

    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    const width = window.innerWidth
    const height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    context.setTransform(dpr, 0, 0, dpr, 0, 0)

    const originX = transition.x
    const originY = transition.y
    const maxRadius = Math.hypot(
      Math.max(originX, width - originX),
      Math.max(originY, height - originY),
    )
    const palette = PALETTE[transition.to]
    const shapes: Particle['shape'] =
      transition.to === 'instrument' ? 'square' : 'dot'
    const count = Math.min(
      900,
      Math.max(360, Math.round((width * height) / 2200)),
    )
    const particles: Particle[] = []

    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2
      const startRadius = Math.pow(Math.random(), 2) * maxRadius * 0.12

      particles.push({
        angle,
        speed: (0.85 + Math.random() * 1.15) * (maxRadius / 900),
        drift: (Math.random() - 0.5) * 0.0016,
        radius: startRadius,
        size: 0.8 + Math.random() * 2.1,
        life: 620 + Math.random() * 460,
        delay: Math.random() * 120,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: shapes,
      })
    }

    const startedAt = performance.now()
    let previous = startedAt

    const draw = (now: number) => {
      const elapsed = Math.max(0, now - startedAt)
      const delta = Math.max(0, Math.min(now - previous, 40))
      previous = now

      context.clearRect(0, 0, width, height)

      // The illumination front: a soft radial flash that expands with the wave.
      const flashT = Math.min(elapsed / 620, 1)
      if (flashT < 1) {
        const radius = maxRadius * easeOutCubic(flashT) * 0.9
        const gradient = context.createRadialGradient(
          originX,
          originY,
          0,
          originX,
          originY,
          Math.max(radius, 1),
        )
        const strength = 0.16 * Math.pow(1 - flashT, 2)
        if (transition.to === 'instrument') {
          gradient.addColorStop(0, `rgba(255, 244, 226, ${strength})`)
          gradient.addColorStop(0.55, `rgba(232, 163, 61, ${strength * 0.35})`)
          gradient.addColorStop(1, 'rgba(232, 163, 61, 0)')
        } else {
          gradient.addColorStop(0, `rgba(201, 61, 31, ${strength * 0.5})`)
          gradient.addColorStop(0.6, `rgba(23, 23, 23, ${strength * 0.22})`)
          gradient.addColorStop(1, 'rgba(23, 23, 23, 0)')
        }
        context.fillStyle = gradient
        context.fillRect(0, 0, width, height)
      }

      // The leading edge of the wave.
      const ringT = Math.min(elapsed / 780, 1)
      if (ringT < 1) {
        context.beginPath()
        context.arc(originX, originY, Math.max(0.01, maxRadius * easeOutCubic(ringT)), 0, Math.PI * 2)
        context.strokeStyle = transition.to === 'instrument' ? '#E8A33D' : '#C93D1F'
        context.globalAlpha = 0.42 * (1 - ringT)
        context.lineWidth = 1.4
        context.stroke()
        context.globalAlpha = 1
      }

      let alive = false

      for (const particle of particles) {
        const local = elapsed - particle.delay
        if (local < 0) {
          alive = true
          continue
        }

        const progress = local / particle.life
        if (progress >= 1) continue

        alive = true
        particle.angle += particle.drift * delta
        particle.radius += particle.speed * delta

        const x = originX + Math.cos(particle.angle) * particle.radius
        const y = originY + Math.sin(particle.angle) * particle.radius

        if (x < -40 || x > width + 40 || y < -40 || y > height + 40) continue

        const fadeIn = Math.min(1, progress * 7)
        const alpha = Math.pow(1 - progress, 1.35) * fadeIn * 0.92
        const tailLength = Math.min(26, particle.speed * delta * 5)

        context.globalAlpha = alpha
        context.fillStyle = particle.color
        context.strokeStyle = particle.color
        context.lineCap = 'round'

        if (tailLength > 1.5) {
          context.globalAlpha = alpha * 0.4
          context.lineWidth = particle.size * 0.75
          context.beginPath()
          context.moveTo(
            originX + Math.cos(particle.angle) * (particle.radius - tailLength),
            originY + Math.sin(particle.angle) * (particle.radius - tailLength),
          )
          context.lineTo(x, y)
          context.stroke()
          context.globalAlpha = alpha
        }

        if (particle.shape === 'square') {
          const size = particle.size * (1 - progress * 0.35)
          context.fillRect(x - size / 2, y - size / 2, size, size)
        } else {
          context.beginPath()
          context.arc(x, y, Math.max(0.01, particle.size * (1 - progress * 0.4)), 0, Math.PI * 2)
          context.fill()
        }
      }

      context.globalAlpha = 1

      if (alive && elapsed < DURATION) {
        frameRef.current = window.requestAnimationFrame(draw)
      } else {
        context.clearRect(0, 0, width, height)
      }
    }

    if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
    frameRef.current = window.requestAnimationFrame(draw)

    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
      context.clearRect(0, 0, width, height)
    }
  }, [transition])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90]"
    />
  )
}

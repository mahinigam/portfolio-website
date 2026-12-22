/**
 * Living ultra-fine stipple particle field (2D canvas, zero WebGL, zero deps).
 * Every visible dot obeys ambient Brownian entropy, pointer repulsion + swirl
 * vorticity, viscous space-fluid inertia, and gentle spring relaxation.
 */

interface Particle {
  hx: number
  hy: number
  x: number
  y: number
  vx: number
  vy: number
  r: number
  a: number
  phase: number
  orbitSpeed: number
  orbitAmp: number
  accent: boolean
}

function mulberry32(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function initStippleField(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-stipple-field]')
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  let width = 0
  let height = 0
  let dpr = 1
  let particles: Particle[] = []
  let rafId = 0
  let lastTime = 0
  let running = false

  // Pointer state (viewport coordinates)
  let px = -9999
  let py = -9999
  let pvx = 0
  let pvy = 0
  let pointerActive = false

  const buildParticles = () => {
    const rand = mulberry32(2026)
    const area = width * height
    // Airy, readable density — every dot has room to breathe and visibly move.
    const count = Math.max(95, Math.min(240, Math.round(area / 6200)))
    particles = new Array<Particle>(count)
    for (let i = 0; i < count; i += 1) {
      const x = rand() * width
      const y = rand() * height
      const accent = rand() < 0.2
      particles[i] = {
        hx: x,
        hy: y,
        x,
        y,
        vx: (rand() - 0.5) * 0.45,
        vy: (rand() - 0.5) * 0.45,
        r: accent ? 1.05 + rand() * 0.95 : 0.85 + rand() * 0.9,
        a: accent ? 0.48 + rand() * 0.28 : 0.28 + rand() * 0.28,
        phase: rand() * Math.PI * 2,
        orbitSpeed: 0.45 + rand() * 0.85,
        orbitAmp: 12 + rand() * 20,
        accent,
      }
    }
  }

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = window.innerWidth
    height = window.innerHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    buildParticles()
    drawFrame()
  }

  const drawFrame = () => {
    ctx.clearRect(0, 0, width, height)
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i]
      ctx.globalAlpha = p.a
      ctx.fillStyle = p.accent ? '#C93D1F' : '#171717'
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  const RADIUS = 180
  const RADIUS_SQ = RADIUS * RADIUS

  const step = (now: number) => {
    rafId = 0
    if (!running || document.hidden) return

    const dt = Math.min(2.2, lastTime ? (now - lastTime) / 16.6667 : 1)
    lastTime = now
    const t = now * 0.001

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i]

      // Continuous space-orbital + Brownian entropy target around home.
      const tx = p.hx + Math.cos(t * p.orbitSpeed + p.phase) * p.orbitAmp
      const ty = p.hy + Math.sin(t * p.orbitSpeed * 0.83 + p.phase * 1.4) * p.orbitAmp

      // Soft spring pull toward the drifting orbital equilibrium.
      p.vx += (tx - p.x) * 0.011 * dt
      p.vy += (ty - p.y) * 0.011 * dt

      // Inverse-falloff pointer repulsion + tangential swirl vorticity wake.
      if (pointerActive) {
        const dx = p.x - px
        const dy = p.y - py
        const d2 = dx * dx + dy * dy
        if (d2 < RADIUS_SQ && d2 > 0.25) {
          const dist = Math.sqrt(d2)
          const falloff = 1 - dist / RADIUS
          const nx = dx / dist
          const ny = dy / dist
          const push = falloff * falloff * 3.1 * dt
          const swirl = falloff * 0.95 * dt
          p.vx += nx * push - ny * swirl + pvx * falloff * 0.07
          p.vy += ny * push + nx * swirl + pvy * falloff * 0.07
        }
      }

      // Viscous damping for smooth, weightless space momentum.
      const drag = Math.pow(0.92, dt)
      p.vx *= drag
      p.vy *= drag
      p.x += p.vx * dt
      p.y += p.vy * dt
    }

    pvx *= 0.82
    pvy *= 0.82

    drawFrame()
    rafId = window.requestAnimationFrame(step)
  }

  const start = () => {
    if (reduce.matches || running) return
    running = true
    lastTime = 0
    if (!rafId) rafId = window.requestAnimationFrame(step)
  }

  const stop = () => {
    running = false
    if (rafId) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (pointerActive) {
      pvx = Math.max(-28, Math.min(28, event.clientX - px))
      pvy = Math.max(-28, Math.min(28, event.clientY - py))
    }
    px = event.clientX
    py = event.clientY
    pointerActive = true
  }

  const onPointerLeave = () => {
    pointerActive = false
    px = -9999
    py = -9999
    pvx = 0
    pvy = 0
  }

  const onVisibility = () => {
    if (document.hidden) stop()
    else if (!reduce.matches) start()
  }

  const onMotionChange = () => {
    if (reduce.matches) {
      stop()
      for (let i = 0; i < particles.length; i += 1) {
        particles[i].x = particles[i].hx
        particles[i].y = particles[i].hy
      }
      drawFrame()
    } else {
      start()
    }
  }

  resize()
  window.addEventListener('resize', resize, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerleave', onPointerLeave, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  reduce.addEventListener?.('change', onMotionChange)

  if (!reduce.matches) start()
}

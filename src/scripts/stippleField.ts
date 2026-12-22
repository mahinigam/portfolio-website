/**
 * Living stipple particle field (2D canvas, zero WebGL, zero deps).
 *
 * Math & physics:
 *  - Halton (base 2, 3) low-discrepancy quasi-random seeding with subtle jitter
 *    for organic, clump-free placement across the viewport.
 *  - Analytic divergence-free 2D curl-noise flow field (u = dψ/dy, v = -dψ/dx)
 *    so ambient drift moves like incompressible cosmic/ink currents.
 *  - Per-particle mass (inertia = 1/m) and charge polarity (vermilion vs carbon
 *    part into subtle counter-rotating eddies under pointer wakes).
 *  - Scroll-velocity coupling so scrolling imparts a soft vertical drift wave.
 *  - Zero per-frame heap allocations; batched alpha/color draw passes.
 */

interface Particle {
  hx: number
  hy: number
  x: number
  y: number
  vx: number
  vy: number
  r: number
  invMass: number
  phase: number
  polarity: number // +1 carbon, -1 vermilion
  accent: boolean
  alphaBucket: number // 0..2 for batched drawing
}

function halton(index: number, base: number): number {
  let result = 0
  let f = 1 / base
  let i = index
  while (i > 0) {
    result += f * (i % base)
    i = Math.floor(i / base)
    f /= base
  }
  return result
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

  // Pointer kinematics
  let px = -9999
  let py = -9999
  let pvx = 0
  let pvy = 0
  let pointerActive = false

  // Scroll momentum coupling
  let lastScrollY = window.scrollY
  let scrollImpulse = 0

  const buildParticles = () => {
    const rand = mulberry32(90210)
    const area = width * height
    const count = Math.max(96, Math.min(230, Math.round(area / 6200)))
    particles = new Array<Particle>(count)

    const jitterX = width / Math.sqrt(count) * 0.34
    const jitterY = height / Math.sqrt(count) * 0.34

    for (let i = 0; i < count; i += 1) {
      // Quasi-random Halton(2, 3) + gentle Gaussian-like dual-rand jitter
      const u = halton(i + 1, 2)
      const v = halton(i + 1, 3)
      const jx = (rand() + rand() - 1) * jitterX
      const jy = (rand() + rand() - 1) * jitterY
      const x = ((u * width + jx) % width + width) % width
      const y = ((v * height + jy) % height + height) % height

      const accent = rand() < 0.21
      const sizeNorm = Math.pow(rand(), 1.35) // skewed toward ultra-fine motes
      const r = accent ? 0.95 + sizeNorm * 1.15 : 0.78 + sizeNorm * 1.05
      const mass = 0.65 + sizeNorm * 1.15 // tiny dots dart, larger glide

      particles[i] = {
        hx: x,
        hy: y,
        x,
        y,
        vx: (rand() - 0.5) * 0.4,
        vy: (rand() - 0.5) * 0.4,
        r,
        invMass: 1 / mass,
        phase: rand() * Math.PI * 2,
        polarity: accent ? -1 : 1,
        accent,
        alphaBucket: rand() < 0.33 ? 0 : rand() < 0.72 ? 1 : 2,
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

  const CARBON_ALPHAS = [0.24, 0.38, 0.56]
  const ACCENT_ALPHAS = [0.42, 0.58, 0.74]

  const drawFrame = () => {
    ctx.clearRect(0, 0, width, height)

    // Batched draw passes by color + alpha bucket to minimize state changes.
    for (let accentPass = 0; accentPass < 2; accentPass += 1) {
      const isAccent = accentPass === 1
      ctx.fillStyle = isAccent ? '#C93D1F' : '#171717'
      const alphas = isAccent ? ACCENT_ALPHAS : CARBON_ALPHAS

      for (let bucket = 0; bucket < 3; bucket += 1) {
        ctx.globalAlpha = alphas[bucket]
        ctx.beginPath()
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i]
          if (p.accent !== isAccent || p.alphaBucket !== bucket) continue
          ctx.moveTo(p.x + p.r, p.y)
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        }
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  const RADIUS = 195
  const RADIUS_SQ = RADIUS * RADIUS
  const INV_SCALE = 0.0028 // curl-noise spatial frequency

  const step = (now: number) => {
    rafId = 0
    if (!running || document.hidden) return

    const dt = Math.min(2.2, lastTime ? (now - lastTime) / 16.6667 : 1)
    lastTime = now
    const t = now * 0.00072

    // Slowly wandering thermal gust epicenter (subtle intelligent entropy).
    const gustX = width * (0.5 + 0.38 * Math.sin(t * 0.37))
    const gustY = height * (0.5 + 0.36 * Math.cos(t * 0.29 + 1.1))

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i]

      // 1. Divergence-free analytic curl-noise velocity from stream function ψ:
      //    ψ(x,y,t) = sin(kx + 0.9t) * cos(ky - 0.7t) + 0.5 * sin(1.7kx - 1.3ky + 0.6t)
      const sx = p.x * INV_SCALE
      const sy = p.y * INV_SCALE
      const dPsiDx =
        Math.cos(sx + t * 0.9) * Math.cos(sy - t * 0.7) +
        0.85 * Math.cos(1.7 * sx - 1.3 * sy + t * 0.6)
      const dPsiDy =
        -Math.sin(sx + t * 0.9) * Math.sin(sy - t * 0.7) -
        0.65 * Math.cos(1.7 * sx - 1.3 * sy + t * 0.6)

      // Curl velocity (u, v) = (dψ/dy, -dψ/dx)
      const flowForce = 0.14 * p.invMass * dt
      p.vx += dPsiDy * flowForce
      p.vy += -dPsiDx * flowForce

      // 2. Micro-entropy wandering gust when particle sits near thermal eddy
      const gx = p.x - gustX
      const gy = p.y - gustY
      const gd2 = gx * gx + gy * gy
      if (gd2 < 260 * 260 && gd2 > 1) {
        const gf = (1 - Math.sqrt(gd2) / 260) * 0.08 * p.invMass * dt
        p.vx += (-gy * 0.004 + Math.sin(t * 1.9 + p.phase) * 0.4) * gf
        p.vy += (gx * 0.004 + Math.cos(t * 1.7 + p.phase) * 0.4) * gf
      }

      // 3. Soft restoring spring toward home (prevents permanent voids/clumping)
      p.vx += (p.hx - p.x) * 0.0068 * dt
      p.vy += (p.hy - p.y) * 0.0068 * dt

      // 4. Scroll inertia wave
      if (scrollImpulse !== 0) {
        p.vy += scrollImpulse * 0.045 * p.invMass * dt
      }

      // 5. Pointer repulsion + polarity-aware counter-rotating swirl wake
      if (pointerActive) {
        const dx = p.x - px
        const dy = p.y - py
        const d2 = dx * dx + dy * dy
        if (d2 < RADIUS_SQ && d2 > 0.25) {
          const dist = Math.sqrt(d2)
          const falloff = 1 - dist / RADIUS
          const smooth = falloff * falloff * (3 - 2 * falloff) // Hermite smoothstep
          const nx = dx / dist
          const ny = dy / dist
          const push = smooth * 3.4 * p.invMass * dt
          const swirl = smooth * 1.15 * p.polarity * p.invMass * dt
          p.vx += nx * push - ny * swirl + pvx * smooth * 0.075 * p.invMass
          p.vy += ny * push + nx * swirl + pvy * smooth * 0.075 * p.invMass
        }
      }

      // 6. Viscous drag (heavier particles preserve momentum slightly longer)
      const drag = Math.pow(0.915 + (1 - Math.min(1.5, p.invMass)) * 0.015, dt)
      p.vx *= drag
      p.vy *= drag
      p.x += p.vx * dt
      p.y += p.vy * dt
    }

    pvx *= 0.8
    pvy *= 0.8
    scrollImpulse *= 0.84
    if (Math.abs(scrollImpulse) < 0.02) scrollImpulse = 0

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
      pvx = Math.max(-32, Math.min(32, event.clientX - px))
      pvy = Math.max(-32, Math.min(32, event.clientY - py))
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

  const onScroll = () => {
    const y = window.scrollY
    const dy = y - lastScrollY
    lastScrollY = y
    scrollImpulse = Math.max(-18, Math.min(18, scrollImpulse - dy * 0.14))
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
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  reduce.addEventListener?.('change', onMotionChange)

  if (!reduce.matches) start()
}

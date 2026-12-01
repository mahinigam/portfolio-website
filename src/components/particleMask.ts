const DEFAULT_PARTICLE_COUNT = 420

export function createParticleMask(
  width: number,
  height: number,
  count = DEFAULT_PARTICLE_COUNT,
  seed = 1,
): string {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    !Number.isFinite(count) ||
    !Number.isFinite(seed) ||
    width <= 0 ||
    height <= 0 ||
    Math.floor(count) <= 0 ||
    count > 1_000
  ) {
    throw new RangeError('Particle mask dimensions/count must be positive finite numbers and seed must be finite.')
  }

  let state = seed >>> 0 || 1
  const random = () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 0x1_0000_0000
  }

  const particles = Array.from({ length: Math.floor(count) }, () => {
    const x = (random() * width).toFixed(1)
    const y = (random() * height).toFixed(1)
    const radius = (1.5 + random() * 2.5).toFixed(1)
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="black"/>`
  }).join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><mask id="m" maskUnits="userSpaceOnUse"><rect width="${width}" height="${height}" fill="white"/><g>${particles}</g></mask></defs><rect width="${width}" height="${height}" fill="white" mask="url(#m)"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

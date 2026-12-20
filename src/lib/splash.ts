/** Shapes for the dark mode switch: water landing on the title, then spreading over the screen. */
const POINTS = 36
const DROPLETS = 9
const FRAMES = 48

const n = (v: number) => v.toFixed(1)

/**
 * Keyframes for clip-path, growing from (x, y) until everything within `reach` is covered.
 * Every frame has the same commands, so the browser can blend between them.
 */
export function splashFrames(x: number, y: number, reach: number): string[] {
  const seed = Math.random() * 6
  const spread = Math.min(reach / 900, 1.6)
  // Thrown into the page (right and down from the title), then swallowed by the wave.
  const droplets = Array.from({ length: DROPLETS }, (_, i) => ({
    angle: 0.05 + i * 0.17 + Math.random() * 0.08,
    distance: (110 + Math.random() * 200) * spread,
    size: (4 + Math.random() * 9) * spread,
    start: 0.04 + Math.random() * 0.16,
  }))

  return Array.from({ length: FRAMES + 1 }, (_, f) => {
    const t = f / FRAMES
    // A quick small splat, then a wave that speeds up.
    const grown = t < 0.22 ? 0.1 * Math.sin((t / 0.22) * (Math.PI / 2)) : 0.1 + 0.9 * ((t - 0.22) / 0.78) ** 1.7
    // The wave's edge wobbles by up to `wave`, so overshoot by that much to cover the corners.
    const radius = (reach + 60) * grown
    const wave = Math.min(radius * 0.2, 34 * spread) * (1 - t * 0.3)
    const edge = Array.from({ length: POINTS }, (_, i) => {
      const a = (i / POINTS) * Math.PI * 2
      const wobble =
        Math.sin(a * 3 + seed + t * 5) * 0.5 + Math.sin(a * 5 - seed * 2 - t * 7) * 0.3 + Math.sin(a * 8 + seed * 3 + t * 4) * 0.2
      const r = Math.max(0, radius + wave * wobble)
      return [x + Math.cos(a) * r, y + Math.sin(a) * r]
    })
    const middle = (i: number) => {
      const a = edge[i % POINTS]
      const b = edge[(i + 1) % POINTS]
      return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`
    }
    let d = `M${middle(POINTS - 1)}`
    edge.forEach((p, i) => (d += `Q${n(p[0])} ${n(p[1])} ${middle(i)}`))
    d += 'Z'
    for (const { angle, distance, size, start } of droplets) {
      const u = Math.min(1, Math.max(0, (t - start) / 0.5))
      const r = Math.max(0.1, size * Math.sin(Math.min(1, u * 1.6) * (Math.PI / 2)))
      const out = distance * (1 - (1 - u) ** 3)
      d += `M${n(x + Math.cos(angle) * out - r)} ${n(y + Math.sin(angle) * out)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`
    }
    return `path("${d}")`
  })
}

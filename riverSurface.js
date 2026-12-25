// One surface for the visible stream, floating debris, splashes and their
// tests. Sample it on the same metre grid and diagonal as the land mesh.
import { riverMargin, roadMargin } from './collision.js'

export function streamVertex(x, z, y, out) {
  const edge = riverMargin(x, z, out)
  if (edge <= -1.52) return false
  // A narrow unexcavated rim beneath every deck hides the lattice seam.
  const span = roadMargin(x, z, true)
  const dry = span > 0.075 ? Infinity : -roadMargin(x, z) - 0.218
  const d = (out.depth = Math.min(dry, edge))
  if (d <= -1.46) return false
  out.level = Math.min(out.level, y - 0.36 + Math.max(0, d) * 0.39)
  out.vx = out.dx * out.speed
  out.vz = out.dz * out.speed
  return true
}

// Sparse 16 x 16 pages. Only about 1% of the DEM is covered by streams.
// The depth in an unpopulated cell is zero. Landward vertices with a
// negative margin are still needed to interpolate the first wet triangle.
const pages = new Map()
const key = (x, z) => (x >> 4) * 1000 + (z >> 4)
const offset = (x, z) => 4 * ((x & 15) + 16 * (z & 15))
export function recordStream(x, z, v) {
  const k = key(x, z)
  if (!pages.has(k)) pages.set(k, new Float32Array(1024))
  const p = pages.get(k),
    i = offset(x, z)
  p[i] = v.level
  p[i + 1] = v.vx
  p[i + 2] = v.vz
  p[i + 3] = v.depth
}

export function readStream(x, z, out) {
  let a = Math.floor(x),
    b = Math.floor(z),
    u = x - a,
    v = z - b,
    d = 1
  if (u + v > 1) {
    a++
    b++
    u = 1 - u
    v = 1 - v
    d = -1
  }
  const p = pages.get(key(a, b)),
    q = pages.get(key(a + d, b)),
    r = pages.get(key(a, b + d))
  if (!p || !q || !r) return false
  const i = offset(a, b),
    j = offset(a + d, b),
    k = offset(a, b + d)
  if (!p[i] || !q[j] || !r[k]) return false
  const t = 1 - u - v
  out.depth = t * p[i + 3] + u * q[j + 3] + v * r[k + 3]
  out.level = t * p[i] + u * q[j] + v * r[k]
  out.vx = t * p[i + 1] + u * q[j + 1] + v * r[k + 1]
  out.vz = t * p[i + 2] + u * q[j + 2] + v * r[k + 2]
  out.gradX = (q[j] - p[i]) * d
  out.gradZ = (r[k] - p[i]) * d
  return true
}

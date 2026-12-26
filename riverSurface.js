// One surface for the visible stream, floating debris, splashes and their
// tests. Use the same spacing and triangle diagonal as the land mesh.
import {
  creekGrid,
  riverMargin,
  roadMargin,
  approachMargin,
} from './collision.js'
import { ground } from './terrain.js'
import {
  falls,
  fallsAcross,
  fallsDistance,
  fallsBlend,
  fallsPool,
} from './fallsProfile.js'

// The two short drops need four samples per metre. Keep all triangles
// along their outer boundary on the existing integer lattice.
export function streamStep(x, z) {
  // The tributary runs diagonally under the approach to the southern
  // bridge. Keep the concrete cheeks and the waterline on the same grid.
  if (x >= -164 && x < -148 && z >= 516 && z < 528) return 0.5
  if (Math.abs(x - falls.x) < 16 && Math.abs(z - falls.z) < 14) {
    const u = Math.floor(x / 4) * 4 + 2,
      v = Math.floor(z / 4) * 4 + 2
    if (
      Math.abs(fallsDistance(u, v)) < 10.5 &&
      Math.abs(fallsAcross(u, v)) < 5.3
    )
      return 0.25
  }
  return creekGrid(x, z) ? 0.5 : 1
}

function sample(x, z, y, out) {
  const edge = riverMargin(x, z, out)
  if (edge <= -1.52) return false
  // A strip of solid land on ordinary roads covers a culvert. On an actual
  // bridge keep the narrow bed open all the way under the fascia: a single
  // unexcavated half-metre vertex could dam the whole stream.
  const creek = out.r < 1
  const span = roadMargin(x, z, true)
  const open =
    span > 0.075 ||
    (span > -1.16 && approachMargin(x, z) < (creek ? -0.71 : -1.07))
  const dry = open
    ? Infinity
    : creek
      ? 1.75 * (-roadMargin(x, z) - 0.435)
      : -roadMargin(x, z) - 0.218
  const d = (out.depth = Math.min(dry, edge))
  if (d <= -1.46 && !creek) return false
  out.level = Math.min(out.level, y - 0.36 + Math.max(0, d) * 0.39)
  out.shade = Math.min(1, Math.max(0, (span + 0.94) / 1.25))
  out.vx = out.dx * out.speed
  out.vz = out.dz * out.speed
  const cut = Math.min(1, Math.max(0, (d + 0.03) / (creek ? 0.54 : 0.68)))
  out.bed = y + (out.level - (creek ? 0.34 : 0.51) - y) * cut
  // A high bank on a hairpin bend can stand several metres above the
  // water. Limit its inner slope so interpolation across the diagonal
  // leaves a continuous channel even there. Retain the original road rim.
  if (creek && d > 0.01) {
    const toe = out.level - 0.34 + Math.max(0, 0.51 - d) * 1.76
    out.bed += Math.min(0, toe - out.bed) * Math.min(1, d * 5)
  }
  out.bank = Math.min(1, cut * 1.7)
  if (Math.abs(out.falls) < 7.6 && d > 0) {
    // On the tall sides of a plunge pool a proportional cut would leave
    // the waterline far inside its intended footprint. Fix the toe of the
    // bank relative to the actual water height, then grade both halves.
    const pool = fallsPool(out.falls)
    const floor =
      out.level -
      (0.46 + 0.24 * pool) * Math.min(1, Math.max(0, d - 0.39) / 0.44)
    const bed = floor + (y - floor) * Math.max(0, 1 - d / 0.39)
    out.bed += (bed - out.bed) * fallsBlend(out.falls)
    // On the northern side a crescent of gravel continues below water.
    // Use the very same bed for the feet, the waterline and the gravel.
    if (out.falls > 4.44 && out.falls < 7.42 && fallsAcross(x, z) > 0) {
      const fade = Math.min(
        1,
        (out.falls - 4.44) / 0.82,
        (7.42 - out.falls) / 0.85,
      )
      const beach = out.level + 0.42 - 0.674 * d
      out.bed +=
        (Math.max(out.level - 0.674, Math.min(out.bed, beach)) - out.bed) *
        fade *
        fade *
        (3 - 2 * fade)
    }
  }
  if (Math.abs(out.falls - 5.93) < 1.49 && fallsAcross(x, z) > 0 && d < 0.68) {
    const t = Math.max(
      0,
      Math.min(
        1,
        (1.49 - Math.abs(out.falls - 5.93)) / 0.731,
        (1.39 + d) / 1.11,
      ),
    )
    out.bed +=
      (Math.min(out.bed, out.level + 0.397 - 0.85 * d) - out.bed) *
      t *
      t *
      (3 - 2 * t)
    out.bank = Math.max(out.bank, Math.max(0, Math.min(1, 1.37 + d)) * t)
  }
  return true
}

// Where a tributary meets a larger river, match the refined edge to the
// metre grid, both on land and on the water. Only the interior vertices
// use the more detailed channel profile.
const first = {},
  last = {}
const edgeFields = ['level', 'depth', 'vx', 'vz', 'bed', 'bank', 'shade', 'r']
export function streamVertex(x, z, y, out) {
  const alongX =
    x % 1 && z % 4 === 0 && streamStep(x, z) !== streamStep(x, z - 1)
  const alongZ =
    z % 1 && x % 4 === 0 && streamStep(x, z) !== streamStep(x - 1, z)
  if (!alongX && !alongZ) return sample(x, z, y, out)
  const a = Math.floor(x),
    b = Math.floor(z),
    c = Math.ceil(x),
    d = Math.ceil(z)
  if (!sample(a, b, ground(a, b), first) || !sample(c, d, ground(c, d), last))
    return false
  const t = alongX ? x - a : z - b
  for (const k of edgeFields) out[k] = first[k] + (last[k] - first[k]) * t
  return true
}

// Address a 16x16 page and slot. Allocate the extra half- and quarter-step
// samples separately; corners shared with a coarser grid stay in one place.
const pages = new Map()
const stride = 5
function address(x, z) {
  const scale = (x * 2) % 1 || (z * 2) % 1 ? 4 : x % 1 || z % 1 ? 2 : 1
  x *= scale
  z *= scale
  const page = scale * 1000000 + (x >> 4) * 1000 + (z >> 4)
  return (page << 8) + ((z & 15) << 4) + (x & 15)
}
export function recordStream(x, z, v) {
  const slot = address(x, z)
  const k = slot >> 8
  if (!pages.has(k)) pages.set(k, new Float32Array(stride * 256))
  const p = pages.get(k),
    i = stride * (slot & 255)
  p[i] = v.level
  p[i + 1] = v.vx
  p[i + 2] = v.vz
  p[i + 3] = v.depth
  p[i + 4] = v.bed
}

// depth is the interpolated horizontal bank margin used by foam and
// floating debris. Vertical water depth for wading is level minus bed.
export function readStream(x, z, out) {
  const step = streamStep(x, z)
  let a = Math.floor(x / step) * step,
    b = Math.floor(z / step) * step,
    u = (x - a) / step,
    v = (z - b) / step,
    d = step
  if (u + v > 1) {
    a += step
    b += step
    u = 1 - u
    v = 1 - v
    d = -step
  }
  const A = address(a, b),
    B = address(a + d, b),
    C = address(a, b + d)
  const p = pages.get(A >> 8),
    q = pages.get(B >> 8),
    r = pages.get(C >> 8)
  if (!p || !q || !r) return false
  const i = stride * (A & 255),
    j = stride * (B & 255),
    k = stride * (C & 255)
  if (!p[i] || !q[j] || !r[k]) return false
  const t = 1 - u - v
  out.depth = t * p[i + 3] + u * q[j + 3] + v * r[k + 3]
  out.level = t * p[i] + u * q[j] + v * r[k]
  out.vx = t * p[i + 1] + u * q[j + 1] + v * r[k + 1]
  out.vz = t * p[i + 2] + u * q[j + 2] + v * r[k + 2]
  out.bed = t * p[i + 4] + u * q[j + 4] + v * r[k + 4]
  out.gradX = (q[j] - p[i]) / d
  out.gradZ = (r[k] - p[i]) / d
  return true
}

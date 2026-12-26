// The GSI DEM describes the hillside, not the section through the cut on
// either side of each street. Retain its height *along* the OSM centreline.
// A narrow strip to either side is benched into the slope, retaining a little
// crossfall for drainage. This is an approximation, not a surveyed profile.
import { farmCut } from './farmLanes.js'
const stride = 1401,
  cellsPerRow = Math.ceil(stride / 16)
const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a))
const smooth = (t) => t * t * (3 - 2 * t)
export function gradeStreets(roads, dem) {
  // Collect contributions on a sparse one-metre lattice. Weight near the
  // centre and blend overlaps before committing, so bends meet smoothly.
  const sums = new Map()
  for (const [, path, kind, width, , , bridge] of roads) {
    if (kind === 'steps') continue
    const narrow = width < 2.5
    const shoulder = narrow ? 1.85 : width > 5 ? 3.15 : 2.87
    const radius = width * 0.5 + shoulder
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i]
      const dx = X - x,
        dz = Z - z,
        denom = dx * dx + dz * dz
      if (denom < 0.01) continue
      const x0 = Math.max(-799, Math.ceil(Math.min(x, X) - radius)),
        x1 = Math.min(599, Math.max(x, X) + radius)
      const z0 = Math.max(-1399, Math.ceil(Math.min(z, Z) - radius)),
        z1 = Math.min(599, Math.max(z, Z) + radius)
      for (let b = z0; b <= z1; b++)
        for (let a = x0; a <= x1; a++) {
          const t = clamp(((a - x) * dx + (b - z) * dz) / denom, 0, 1)
          const u = x + dx * t,
            v = z + dz * t
          const d2 = (u - a) ** 2 + (v - b) ** 2
          if (d2 >= radius * radius) continue
          const d = Math.sqrt(d2)
          const amount = smooth(Math.min(1, (radius - d) / shoulder))
          const rise = dem(u, v) - dem(a, b)
          const camber = (narrow ? 0.046 : 0.026) * d
          const correction = clamp(
            rise - clamp(rise, -camber, camber),
            -1.7,
            1.7,
          )
          const importance =
            ((amount * Math.min(width, 5)) / (d2 + 0.265)) * (bridge ? 1.5 : 1)
          // Allocate only the 16 m squares touched by a road. Two packed
          // doubles per point avoid hundreds of thousands of transient objects.
          const A = a + 800,
            B = b + 1400,
            cell = (A >> 4) + (B >> 4) * cellsPerRow
          let samples = sums.get(cell)
          if (!samples) {
            samples = new Float64Array(512)
            sums.set(cell, samples)
          }
          const k = ((A & 15) + 16 * (B & 15)) * 2
          samples[k] += importance * correction * amount
          samples[k + 1] += importance
        }
    }
  }
  // Signed millimetres. Only cells touching a visible correction are refined.
  const heights = new Int16Array(stride * 2001)
  const adapted = new Uint8Array(350 * 500)
  // Road and house earthworks share the same lattice and triangle diagonal.
  // A change on the boundary also refines the cell on the other side.
  function adjustGround(x, z, delta) {
    const i = x + 800,
      j = z + 1400
    if (i <= 0 || i >= 1400 || j <= 0 || j >= 2000) return
    heights[i + j * stride] += Math.round(delta * 1000)
    for (let a = (i - 1) >> 2; a <= i >> 2; a++)
      for (let b = (j - 1) >> 2; b <= j >> 2; b++) adapted[a + b * 350] = 1
  }
  for (const [cell, samples] of sums) {
    const x = (cell % cellsPerRow) * 16,
      z = Math.floor(cell / cellsPerRow) * 16
    for (let k = 0; k < 512; k += 2) {
      if (!samples[k + 1]) continue
      const change = samples[k] / samples[k + 1]
      if (Math.abs(change) < 0.018) continue
      const i = x + ((k >> 1) & 15),
        j = z + (k >> 5)
      adjustGround(i - 800, j - 1400, change)
    }
  }
  function graded(x, z) {
    return adapted[((x + 800) >> 2) + ((z + 1400) >> 2) * 350] === 1
  }
  function roadBase(x, z) {
    const base = dem(x, z)
    if (x <= -800 || z <= -1400 || x >= 600 || z >= 600 || !graded(x, z))
      return base
    const i = Math.floor(x),
      j = Math.floor(z),
      u = x - i,
      v = z - j
    const k = i + 800 + (j + 1400) * stride
    // Same triangle diagonal as both the DEM and the rendered mesh.
    return (
      base +
      0.001 *
        (u + v <= 1
          ? heights[k] * (1 - u - v) +
            heights[k + 1] * u +
            heights[k + stride] * v
          : heights[k + stride + 1] * (u + v - 1) +
            heights[k + stride] * (1 - u) +
            heights[k + 1] * (1 - v))
    )
  }
  const cut = farmCut(roads, dem, roadBase)
  const gradeStep = cut?.step ?? (() => 1)
  const ground = cut ? (x, z) => roadBase(x, z) + cut.offset(x, z) : roadBase
  return { ground, graded, adjustGround, gradeStep }
}

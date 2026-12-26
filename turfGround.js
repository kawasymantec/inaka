// Retain only an index into the rendered terrain. The same 4 m DEM cell can
// hold one hillside quad or 256 along a stream. Following its triangles keeps
// even a short blade rooted on a cut, cambered verge or bank after grading.
const tiles = new Map()
const address = (x, z) => Math.floor(x / 100) * 100 + Math.floor(z / 100)
const square = (u, v) => Math.floor(u / 4) * 25 + Math.floor(v / 4)
export function turfTile(x, z) {
  const table = new Uint32Array(625)
  return {
    record(u, v, offset, n) {
      table[square(u - x, v - z)] = (n << 24) + offset
    },
    attach(geometry) {
      tiles.set(address(x, z), {
        x,
        z,
        table,
        index: geometry.index.array,
        heights: geometry.attributes.position.array,
        masks: geometry.attributes.road.array,
      })
    },
  }
}

export function turfSample(x, z, out) {
  const t = tiles.get(address(x, z))
  if (!t) return false
  const id = t.table[square(x - t.x, z - t.z)],
    n = id >>> 24
  if (!n) return false
  const u = (x - 4 * Math.floor(x * 0.25)) * (n * 0.25),
    v = (z - 4 * Math.floor(z * 0.25)) * (n * 0.25)
  const a = Math.floor(u),
    b = Math.floor(v),
    r = u - a,
    s = v - b
  const lower = r + s <= 1
  let i = (id & 0xffffff) + 6 * (n * a + b)
  // Indices run TL, BL, TR, TR, BL, BR. Use the opposite corner
  // for the second half, with the same BL and TR on the shared edge.
  const A = t.index[i + (lower ? 0 : 5)] * 3
  const B = t.index[i + 1] * 3,
    C = t.index[i + 2] * 3
  const p = lower ? s : 1 - r,
    q = lower ? r : 1 - s
  const h = t.heights,
    m = t.masks
  const y = h[A + 1],
    da = h[B + 1] - y,
    db = h[C + 1] - y
  const slope = ((da * da + db * db) * n * n) / 16
  if (slope > 1.44) return false
  const material = m[A + 2] * (1 - p - q) + m[B + 2] * p + m[C + 2] * q
  if (material < -0.32 || material > 0.245) return false
  out.y = y + p * da + q * db
  out.grade = slope
  return true
}

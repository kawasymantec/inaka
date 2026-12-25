// An open workshop has a walkable floor. It still needs the same protection
// from wild plants as a solid house. Store the actual rotated footprints,
// including the empty volume between the doorway and the display shelves.
const cells = new Map()
const walls = new Map()
const tile = (x) => Math.floor(x / 16)
const span = 5

function indexLot(index, lot, margin) {
  const { x, z, c, s, w, d } = lot
  const dx = Math.abs(c) * w + Math.abs(s) * d + margin
  const dz = Math.abs(s) * w + Math.abs(c) * d + margin
  for (let i = tile(x - dx); i <= tile(x + dx); i++)
    for (let j = tile(z - dz); j <= tile(z + dz); j++) {
      const key = i * 1000 + j
      if (!index.has(key)) index.set(key, [])
      index.get(key).push(lot)
    }
}

export function reserveGround(x, z, r, width, depth, surface = '') {
  const lot = {
    x,
    z,
    c: Math.cos(r),
    s: Math.sin(r),
    w: width * 0.5,
    d: depth * 0.5,
    surface,
  }
  indexLot(cells, lot, span)
  return lot
}

// A tall tree can reach a window from well beyond the five-metre apron.
// Only buildings constrain branches. Paths still get their usual shade.
export function reserveHouse(x, z, r, w, d) {
  indexLot(walls, reserveGround(x, z, r, w, d), 21)
}

// The dot product with each vector is the fraction of the gap spanned
// by a branch. Two directions cover a tree growing between neighbouring
// houses. Leave room for glazing proud of the wall and for wind.
export function branchLimits(attribute, i, x, z, h) {
  const lots = walls.get(tile(x) * 1000 + tile(z))
  let a = 0,
    b = 0,
    c = 0,
    d = 0,
    first = 0,
    next = 0,
    third = 0
  if (lots)
    for (const lot of lots) {
      const dx = lot.x - x,
        dz = lot.z - z
      let u = dx * lot.c - dz * lot.s,
        v = dx * lot.s + dz * lot.c
      u -= Math.max(-lot.w, Math.min(lot.w, u))
      v -= Math.max(-lot.d, Math.min(lot.d, v))
      const dist = Math.sqrt(u * u + v * v)
      if (!dist || dist > 0.66 * h + 0.38) continue
      const weight = 1 / Math.max(0.12, dist - 0.38)
      third = Math.max(third, Math.min(next, weight))
      if (weight <= next) continue
      const f = weight / dist
      const U = (u * lot.c + v * lot.s) * f,
        V = (v * lot.c - u * lot.s) * f
      if (weight > first) {
        next = first
        c = a
        d = b
        first = weight
        a = U
        b = V
      } else {
        next = weight
        c = U
        d = V
      }
    }
  attribute.setXYZW(i, a, b, c, d)
  // A third surrounding wall can limit both sides of the same tree.
  return third ? 1 / third : Infinity
}

// Test the whole wind-swept leaf or planter, even when its centre lies
// outside the building. The clearance is exact within five metres.
export function plantRoom(x, z) {
  const lots = cells.get(tile(x) * 1000 + tile(z))
  if (!lots) return Infinity
  let d2 = Infinity
  for (const lot of lots) {
    const u = x - lot.x,
      v = z - lot.z
    const a = Math.max(0, Math.abs(u * lot.c - v * lot.s) - lot.w)
    const b = Math.max(0, Math.abs(u * lot.s + v * lot.c) - lot.d)
    d2 = Math.min(d2, a * a + b * b)
    if (!d2) break
  }
  return Math.sqrt(d2)
}

// A clear area can still be a lawn. Only surfaces laid by a builder
// override the sound of the land at the point where the shoe comes down.
export function surfaceAt(x, z) {
  const lots = cells.get(tile(x) * 1000 + tile(z))
  if (!lots) return
  for (let i = lots.length - 1; i >= 0; i--) {
    const p = lots[i]
    if (!p.surface) continue
    const u = x - p.x,
      v = z - p.z
    if (
      Math.abs(u * p.c - v * p.s) <= p.w &&
      Math.abs(u * p.s + v * p.c) <= p.d
    )
      return p.surface
  }
}

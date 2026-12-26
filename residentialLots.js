// The GSI height samples run through the dwellings. Cut a bench for each
// house at its existing entrance level, then slope back to the original hill.
// Work in metres on the same lattice as the street profiles. The renderer,
// collision queries and plants all see the resulting ground surface.
import { adjustGround, ground, mainRoad, nearest, osm } from './terrain.js'
import { riverMargin, roadMargin } from './collision.js'
import { reserveHouse } from './planting.js'

const stride = 1401
const key = (x, z) => x + 800 + stride * (z + 1400)
const smooth = (t) => {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}
export function isPottery(id, sx, sz, w, z) {
  // The rear of this lot is a separate dwelling in the OSM footprint data.
  return (
    id !== 1219537974 &&
    z > 28 &&
    z < 385 &&
    w > 6 &&
    nearest(sx, sz, mainRoad) < 10.7
  )
}

// Insets in the local axes of the extracted rectangle. An OSM footprint
// can step back at a junction. Keep the opposite wall in place, especially
// the doorway and display area of the large gallery on the service lane.
const roadsideInsets = new Map([
  [1219538025, { front: 2.09 }], // Tenjin bridge, recessed front on the south bank.
  [1219538026, { front: 1.53 }], // Across the road, the end bay stops short.
  [1219538114, { right: 2.79, front: 1.3 }], // Corner of the white storehouse.
  [777419301, { back: 2.13 }], // Narrower rear of the gallery.
  [1219538042, { right: 7.46, wing: true }], // Tapered riverside row.
])
function inset(lot, { right = 0, front = 0, back = 0, wing = false }) {
  const [id, x, z, r, w, d, dist] = lot
  const c = Math.cos(r),
    s = Math.sin(r)
  const v = (back - front) * 0.5
  const main = [
    id,
    x - c * right * 0.5 + s * v,
    z + s * right * 0.5 + c * v,
    r,
    w - right,
    d - front - back,
    dist,
  ]
  if (wing) {
    // The last seven metres narrow to a shed along the river. Its back
    // wall follows the same line, but the front steps away from the bend.
    const depth = 1.84,
      u = (w - right) * 0.5,
      v = (depth - d) * 0.5
    main.push({
      x: x + c * u + s * v,
      z: z - s * u + c * v,
      w: right,
      d: depth,
    })
  }
  return main
}

// Two other rectangular envelopes in the extract reach into their neighbours.
// Use the same corrected extents for terrain, walls, roofs and collision.
export function fitDwellings(layout) {
  const houses = layout.houses.map((lot) => {
    const [id, x, z, r, w, d, dist] = lot
    if (roadsideInsets.has(id)) return inset(lot, roadsideInsets.get(id))
    if (id === 1219537968) {
      // This L-shaped gallery is much wider at its back than at the door.
      // Use its mean mapped width in the facade frame, with the extractor's
      // 3% allowance. The doorway centre, orientation and setback stay put.
      const ring = osm.buildings.find(([key]) => key === id)?.[1]
      if (!ring?.length) return lot
      let area2 = 0,
        near = Infinity,
        far = -Infinity
      for (let i = 0; i < ring.length; i++) {
        const [a, b] = ring[i],
          [c, e] = ring[(i + 1) % ring.length]
        const along = a * Math.sin(r) + b * Math.cos(r)
        near = Math.min(near, along)
        far = Math.max(far, along)
        area2 += a * e - b * c
      }
      const span = (0.97 * Math.abs(area2)) / (2 * (far - near))
      if (span > 6 && span < w) return [id, x, z, r, span, d, dist]
    }
    if (id === 1219537974 && Math.round((w - 0.2) / 2.92) === 3) {
      // Remove only the end bay against the rear of shop 1219537989.
      // The two surviving bays, including the entry, keep their world XZ.
      const bay = (w - 0.2) / 3
      return [
        id,
        x - Math.cos(r) * bay * 0.5,
        z + Math.sin(r) * bay * 0.5,
        r,
        w - bay,
        d,
        dist,
      ]
    }
    return lot
  })
  return { ...layout, houses }
}

// One generated cedar lay inside footprint 1219537951. The dry shoulder
// just beyond its eastern retaining wall is outside the rice parcel. Keep
// its height, grove, iteration order and seeded orientation unchanged.
export function treeSite(tree) {
  return tree[0] === 321 && tree[1] === 150 ? [330, 153, tree[2]] : tree
}

export function gradeDwellings({ houses, trees }) {
  // Reuse the byte storing distance priority for the final material blend.
  // Compact site indices keep all subsequent passes local to built-up lots.
  const sites = []
  const delta = new Float32Array(stride * 2001)
  const mask = new Uint8Array(delta.length)
  const protectedSites = []
  for (const [id, x, z, r, width, depth, , wing] of houses) {
    reserveHouse(x, z, r, width, depth)
    if (wing) reserveHouse(wing.x, wing.z, r, wing.w, wing.d)
    const c = Math.cos(r),
      s = Math.sin(r)
    const w = width * 0.5,
      d = depth * 0.5,
      sx = x + s * d,
      sz = z + c * d
    const shop = isPottery(id, sx, sz, width, z)
    const floor = ground(sx, sz)
    const radius = shop ? 3 : 6
    const a = Math.abs(c) * w + Math.abs(s) * d + radius
    const b = Math.abs(s) * w + Math.abs(c) * d + radius
    for (
      let j = Math.max(-1399, Math.ceil(z - b));
      j <= Math.min(599, z + b);
      j++
    )
      for (
        let i = Math.max(-799, Math.ceil(x - a));
        i <= Math.min(599, x + a);
        i++
      ) {
        const u = (i - x) * c - (j - z) * s,
          v = (i - x) * s + (j - z) * c
        const dx = Math.abs(u) - w,
          dz = Math.abs(v) - d
        const edge = dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)
        if (edge >= radius) continue
        const k = key(i, j)
        if (shop) {
          protectedSites.push(k)
          continue
        }
        const priority = Math.min(255, Math.round((6 - edge) * 28) + 1)
        if (mask[k] >= priority) continue
        const y = ground(i, j)
        const offset = Math.max(0, edge)
        const cut = y - floor + 0.024 + 0.028 * offset
        // Retain the masonry plinth on the downhill side. Give the entrance
        // more fill to avoid a step hanging in the air on a cross slope.
        const fill = v > d - 1.8 ? 1.42 : 0.63
        const span = Math.min(4.7, 1.75 + 0.49 * Math.max(0, cut))
        if (offset >= 1.28 + span) continue
        // Keep every road triangle, the verge, and both stream banks intact.
        const clearance = Math.min(
          -roadMargin(i, j) - 1.58,
          -riverMargin(i, j) - 3.5,
        )
        if (clearance <= 0) continue
        const amount =
          smooth((1.28 + span - offset) / span) * smooth(clearance / 1.95)
        const change = -Math.max(-fill, cut) * amount
        if (Math.abs(change) < 0.014 && offset > 1.52) continue
        if (!mask[k]) sites.push(k)
        delta[k] = change
        mask[k] = priority
      }
  }

  // Conserve the exact height of existing entrance centres and tree roots,
  // including the four lattice points that enclose a fractional coordinate.
  for (const k of protectedSites) mask[k] = delta[k] = 0
  for (const [, x, z, r, , depth] of houses) {
    const k = key(
      Math.floor(x + Math.sin(r) * depth * 0.5),
      Math.floor(z + Math.cos(r) * depth * 0.5),
    )
    delta[k] = delta[k + 1] = delta[k + stride] = delta[k + stride + 1] = 0
  }
  // The tree generator samples whole-metre coordinates.
  for (const tree of trees) {
    const [x, z] = treeSite(tree)
    delta[key(x, z)] = 0
  }

  // Adjacent properties can face opposite sides of the hill. Limit the
  // change in cut depth between lattice points where their banks meet.
  const limit = 1.18
  for (let pass = 0; pass < 6; pass++) {
    let changed = false
    for (const k of sites) {
      const value = delta[k]
      if (value === 0 || (pass && Math.abs(value) <= limit)) continue
      const s = Math.sign(value)
      // A fill in front of one dwelling can abut the cut behind another.
      // Their two contributions must share one slope allowance.
      const allowed = Math.max(
        0,
        limit +
          Math.min(
            s * delta[k - 1],
            s * delta[k + 1],
            s * delta[k - stride],
            s * delta[k + stride],
          ),
      )
      if (Math.abs(value) > allowed + 0.0001) {
        delta[k] = s * allowed
        changed = true
      }
    }
    if (!changed) break
  }
  for (const k of sites) {
    const change = delta[k]
    if (Math.abs(change) >= 0.014)
      adjustGround((k % stride) - 800, Math.floor(k / stride) - 1400, change)
    // A little gravel at the foot. Continue the mask up steep banks so
    // the terrain shader can project the local stone in level courses.
    const edge = (169 - mask[k]) / 28
    mask[k] = Math.round(
      255 *
        Math.max(smooth((2.13 - edge) / 1.11), smooth(Math.abs(change) * 2.6)),
    )
  }
  return mask
}

export function lotAt(mask, x, z) {
  return mask ? mask[key(x, z)] / 255 : 0
}

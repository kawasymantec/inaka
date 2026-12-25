// OSM maps the agricultural parcels, not the individual flooded terraces.
// Bench the inside of each plot on the same lattice used by ground(), never
// the road edge, stream, woodland trunks, thresholds or the festival square.
import { osm, ground, adjustGround, shopAt } from './terrain.js'
import { riverMargin, roadMargin } from './collision.js'
import { lotAt, treeSite } from './residentialLots.js'

const stride = 1401
const index = (x, z) => x + 800 + (z + 1400) * stride
const east = 1,
  south = stride
let levels
// At range the coarser terrain must not pierce the thin water layer.
// The flags follow the same four-metre blocks as the elevation model.
const wetBlocks = new Uint8Array(350 * 500)
const block = (x, z) => ((x + 800) >> 2) + 350 * ((z + 1400) >> 2)
export const floodedBlock = (x, z) => wetBlocks[block(x, z)] === 1
// Keep the bed and surface together until the far reflection has vanished.
// The following margin covers 4 m between culling updates, up to 6.42 m
// of chase camera offset and the diagonal from tile centre to corner.
export const paddyHorizon = 272
export const paddyRadius = (size) =>
  Math.ceil(paddyHorizon + 12 + size * Math.SQRT1_2)
export const rowSpacing = 0.332
export const rowInset = 0.71
// All representations, including subpixel gaps in distant fields, follow
// the same transplanting direction and origin on each individual parcel.
export function paddyRows(polygon) {
  let bearing = 0,
    longest = 0
  for (let i = 1; i < polygon.length; i++) {
    const [x, z] = polygon[i - 1],
      [X, Z] = polygon[i]
    const d = (x - X) ** 2 + (z - Z) ** 2
    if (d > longest) {
      bearing = Math.atan2(z - Z, X - x)
      longest = d
    }
  }
  const c = Math.cos(bearing),
    s = Math.sin(bearing)
  const field = polygon.map(([x, z]) => [x * c - z * s, x * s + z * c])
  const low = Math.min(...field.map((v) => v[1])),
    high = Math.max(...field.map((v) => v[1]))
  return { bearing, c, s, field, low, high }
}

const { max, min, floor, ceil, abs, round } = Math
export const waterDepth = 0.046
export function paddyLevel(x, z) {
  if (!levels || x <= -799 || x >= 599 || z <= -1399 || z >= 599) return
  const k = index(floor(x), floor(z))
  const h = levels[k]
  if (
    !h ||
    h !== levels[k + east] ||
    h !== levels[k + south] ||
    h !== levels[k + south + east]
  )
    return
  return h * 0.01
}

// A vertex sits below water only if all four surrounding squares belong
// to this pool. A different diagonal alone opens a corner of the sheet.
// Keep that inside corner barely buried; round the exposed outer noses up.
function bedOffset(k, h, x, z) {
  const sides =
    Number(levels[k - east] !== h) +
    Number(levels[k + east] !== h) +
    Number(levels[k - south] !== h) +
    Number(levels[k + south] !== h)
  const corners =
    Number(levels[k - south - east] !== h) +
    Number(levels[k - south + east] !== h) +
    Number(levels[k + south - east] !== h) +
    Number(levels[k + south + east] !== h)
  if (!sides && !corners) return -waterDepth
  // Meandering contours on long, level banks. Leave a dry margin even
  // after the walking mesh rounds each vertex correction to a millimetre.
  const roll =
    Math.sin(0.473 * x + 0.322 * z) +
    0.64 * Math.sin(1.29 * z - 0.782 * x) +
    0.41 * Math.sin(2.11 * x + 1.89 * z)
  const lip = 0.007 + 0.0006 * roll
  if (!sides) return lip
  return max(lip, 0.002 + 0.004 * (sides + corners) + 0.007 * roll)
}

// Fill polygon interiors one horizontal scan line at a time. A steep side
// bank retains its original relief. Gentle fields keep the valley's overall
// fall, with level beds and a narrow grassy lip holding each pool of water.
export function irrigate(lots, trees = []) {
  if (levels) throw Error('The rice terraces are already graded')
  levels = new Uint16Array(stride * 2001)
  const blocked = new Uint8Array(levels.length)
  for (const tree of trees) {
    const [x, z] = treeSite(tree)
    for (let i = floor(x) - 1; i <= ceil(x) + 1; i++)
      for (let j = floor(z) - 1; j <= ceil(z) + 1; j++) blocked[index(i, j)] = 1
  }
  const sites = [],
    bands = []
  let count = 0
  for (const [, polygon, kind] of osm.fields) {
    if (kind !== 'farmland') continue
    let lo = 599,
      hi = -1399,
      sx = 0,
      sz = 0
    for (const [x, z] of polygon) {
      lo = min(lo, z)
      hi = max(hi, z)
      sx += x
      sz += z
    }
    const mid = round(ground(sx / polygon.length, sz / polygon.length) * 100)
    const first = sites.length
    for (let z = max(-1392, ceil(lo)); z <= min(592, hi); z++) {
      const cuts = []
      for (let i = 1; i < polygon.length; i++) {
        const [x, a] = polygon[i - 1],
          [X, b] = polygon[i]
        if (a > z !== b > z) cuts.push(x + ((X - x) * (z - a)) / (b - a))
      }
      cuts.sort((a, b) => a - b)
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const left = max(-792, ceil(cuts[i] + 0.31)),
          right = min(592, cuts[i + 1] - 0.31)
        // Narrow parcels share a straight cross-bank. In broad parcels
        // let the earthwork follow contours so cuts stay small.
        const span = right - left
        const straight =
          span < 15 && abs(ground(left, z) - ground(right, z)) < 0.524
        const centre = straight ? ground((left + right) * 0.5, z) : 0
        for (let x = left; x <= right; x++) {
          const k = index(x, z)
          if (levels[k] || blocked[k] || lotAt(lots, x, z) > 0.01) continue
          if (x > 31 && x < 73 && z > -22 && z < 5) continue
          if (
            roadMargin(x, z) > -1.415 ||
            riverMargin(x, z) > -2.11 ||
            shopAt(x, z, 1.24)
          )
            continue
          const y = ground(x, z)
          const dx = ground(x + 1, z) - ground(x - 1, z)
          const dz = ground(x, z + 1) - ground(x, z - 1)
          if (dx * dx + dz * dz > 0.32 * 0.32) continue
          // A centimetre value is an exact horizontal identity, even after
          // the millimetre offsets have been baked into the walking mesh.
          const bed = straight && abs(y - centre) < 0.264 ? centre : y
          levels[k] = mid + round((bed * 100 - mid) / 54) * 54
          sites.push(k)
        }
      }
    }
    if (sites.length > first) {
      count++
      const { s, c, low } = paddyRows(polygon)
      bands.push({ end: sites.length, s, c, origin: low + rowInset })
    }
  }
  let ponds = 0,
    area = 0
  // Batch adjacent squares on one level into strips. Because the bed at
  // the rim rises above the surface, the soil occludes the water naturally.
  const tiles = new Map()
  let band = 0
  for (let i = 0; i < sites.length; i++) {
    if (i >= bands[band].end) band++
    const k = sites[i]
    const h = levels[k],
      x = (k % stride) - 800,
      z = floor(k / stride) - 1400
    const target = h * 0.01 + bedOffset(k, h, x, z)
    adjustGround(x, z, target - ground(x, z))
    if (
      h !== levels[k + east] ||
      h !== levels[k + south] ||
      h !== levels[k + south + east]
    )
      continue
    wetBlocks[block(x, z)] = 1
    const tx = floor(x / 32),
      tz = floor(z / 32)
    if (x > 32 * tx && levels[k - east] === h && levels[k + south - east] === h)
      continue
    let j = k + 1
    while (
      j - k + x < (tx + 1) * 32 &&
      levels[j + east] === h &&
      levels[j + south + east] === h
    )
      j++
    const key = tx * 1000 + tz
    let tile = tiles.get(key)
    if (!tile) {
      tile = {
        x: tx * 32 + 16,
        z: tz * 32 + 16,
        points: [],
        faces: [],
        axes: [],
      }
      tiles.set(key, tile)
    }
    const n = tile.points.length / 3,
      y = 0.01 * h,
      X = x + j - k
    tile.points.push(x, y, z, x, y, z + 1, X, y, z, X, y, z + 1)
    const { s, c, origin } = bands[band]
    for (let i = 0; i < 4; i++) tile.axes.push(s, c, origin)
    tile.faces.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
    area += j - k
    ponds++
  }
  return { tiles, count, area, squares: sites.length, strips: ponds }
}

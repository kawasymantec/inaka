import heights from './data/height.json'
import osm from './data/osm.json'
import { gradeStreets } from './grading.js'
import { shrineFooting } from './shrineSteps.js'
import { reserveGround } from './planting.js'
export { osm }
// The full way stays intact for lookups and bearings. Only its physical
// cross-section changes at a shared OSM junction.
export const streetSections = osm.roads.flatMap((way) => {
  const [id, path, kind, , name, surface, bridge, tags] = way
  return (
    tags?.sections?.map(([first, last, width]) => [
      id,
      path.slice(first, last + 1),
      kind,
      width,
      name,
      surface,
      bridge,
      tags,
    ]) || [way]
  )
})
// A footbridge visible on GSI mapping at the potters' memorial is absent
// from this OSM extract. A negative local ID keeps it out of OSM counts.
export const tosoBridge = [
  -1,
  [
    [116.4, 11.7],
    [125.3, 5.8],
  ],
  'footway',
  2.1,
  '陶祖橋',
  '',
  true,
  {},
]
export const memorialApproaches = [
  [
    -2,
    [
      [83.7, 26.8],
      [83.64, 28.36],
      [84.03, 28.93],
      [84.76, 28.93],
      [86.8, 26.35],
      [95.3, 20.8],
      [98.6, 19.3],
      [102.8, 19.3],
      [109, 16.4],
      [116.4, 11.7],
    ],
    'footway',
    1.52,
    '',
    '',
    false,
    {},
  ],
  [
    -3,
    [
      [125.3, 5.8],
      [129.84, 2.79],
      [133.1, -7.5],
    ],
    'footway',
    1.62,
    '',
    '',
    false,
    {},
  ],
]
streetSections.push(tosoBridge, ...memorialApproaches)
export const { ground, graded, adjustGround, gradeStep } = gradeStreets(
  streetSections,
  dem,
)
function dem(x, z) {
  const i = Math.min(349.9999, Math.max(0, (x + 800) * 0.25)),
    j = Math.min(499.9999, Math.max(0, (z + 1400) * 0.25))
  const a = Math.floor(i),
    b = Math.floor(j),
    u = i - a,
    v = j - b,
    k = a + b * 351
  // The height query uses the same diagonal as the terrain triangles.
  return (
    (u + v <= 1
      ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + 351] * v
      : heights[k + 352] * (u + v - 1) +
        heights[k + 351] * (1 - u) +
        heights[k + 1] * (1 - v)) * 0.1
  )
}
export function nearest(x, z, points) {
  let best = Infinity
  for (let i = 1; i < points.length; i++) {
    let [ax, az] = points[i - 1],
      [bx, bz] = points[i],
      dx = bx - ax,
      dz = bz - az
    let t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)),
    )
    best = Math.min(best, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2)
  }
  return Math.sqrt(best)
}
export const mainRoad = [
  ...osm.roads
    .find((r) => r[0] === 420909935)[1]
    .slice()
    .reverse(),
  ...osm.roads
    .find((r) => r[0] === 425640691)[1]
    .slice()
    .reverse(),
  ...osm.roads
    .find((r) => r[0] === 161835508)[1]
    .slice()
    .reverse(),
]

// Align the threshold, floor and avatar with each other even on steep lots.
// Limits are in local facade coordinates; z=0 is the front wall.
const thresholds = new Map()
const tile = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8)
export function registerFloor(x, z, r, w, d, y) {
  const f = { x, z, c: Math.cos(r), s: Math.sin(r), w: w / 2, d, y }
  reserveGround(x - f.s * d * 0.5, z - f.c * d * 0.5, r, w, d, 'wood')
  const R = w * 0.5 + d + 2
  for (let i = Math.floor((x - R) / 8); i <= Math.floor((x + R) / 8); i++)
    for (let j = Math.floor((z - R) / 8); j <= Math.floor((z + R) / 8); j++) {
      const k = i * 1000 + j
      if (!thresholds.has(k)) thresholds.set(k, [])
      thresholds.get(k).push(f)
    }
  return f
}
export function shopAt(x, z, pad = 0) {
  const nearby = thresholds.get(tile(x, z))
  if (!nearby) return
  for (const f of nearby) {
    const dx = x - f.x,
      dz = z - f.z,
      u = Math.abs(dx * f.c - dz * f.s),
      v = dx * f.s + dz * f.c
    if (u < f.w + pad && v < pad && v > -f.d - pad) return f
  }
}
export function footing(x, z) {
  if (x > 425 && x < 458 && z > 312 && z < 390) {
    const h = shrineFooting(x, z)
    if (h !== undefined) return h
  }
  const f = shopAt(x, z, 0.78)
  if (!f) return ground(x, z)
  const dx = x - f.x,
    dz = z - f.z,
    u = Math.abs(dx * f.c - dz * f.s),
    v = dx * f.s + dz * f.c
  if (u > f.w || v < -f.d || (v > 0 && u > 1.47)) return ground(x, z)
  if (v < 0.25) return f.y
  return f.y + (ground(x, z) - f.y) * Math.min(1, (v - 0.25) / 0.5)
}

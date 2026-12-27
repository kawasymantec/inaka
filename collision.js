// Metres east and south. All fixed obstacles, including rotated facades, share
// an index with navigation and the third-person camera. A vehicle is dynamic.
import { osm, ground } from './terrain.js'
import { crossingSections } from './crossingWorks.js'
import { watercourses, channelAt, channelRadius } from './channel.js'

const key = (x, z) => Math.floor(x / 16) * 1000 + Math.floor(z / 16)
const solids = new Map(),
  streets = new Map(),
  streams = new Map()
export const blocks = [],
  houses = []
function insert(index, item, x, z, X, Z, border) {
  for (
    let i = Math.floor((Math.min(x, X) - border) / 16);
    i <= Math.floor((Math.max(x, X) + border) / 16);
    i++
  )
    for (
      let j = Math.floor((Math.min(z, Z) - border) / 16);
      j <= Math.floor((Math.max(z, Z) + border) / 16);
      j++
    ) {
      const k = i * 1000 + j
      if (!index.has(k)) index.set(k, [])
      index.get(k).push(item)
    }
}
function segments(index, path, width, bridge = false) {
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i]
    const dx = X - x,
      dz = Z - z,
      inv = 1 / (dx * dx + dz * dz || 1)
    insert(
      index,
      { x, z, dx, dz, inv, r: width / 2, bridge },
      x,
      z,
      X,
      Z,
      width / 2 + 6,
    )
  }
}
for (const [id, path, , width, , , bridge] of crossingSections)
  segments(streets, path, id === 161838073 ? 12.19 : width, bridge)
// Refine only the DEM blocks crossed by little streams and their neighbours.
// Both drawing and surface queries must choose the same triangle spacing.
const creekBlocks = new Set()
export function creekGrid(x, z) {
  return creekBlocks.has(Math.floor(x / 4) * 1000 + Math.floor(z / 4))
}
for (const e of watercourses(osm.water, ground, (x, z) =>
  roadMargin(x, z, true),
)) {
  insert(streams, e, e.x, e.z, e.b.x, e.b.z, e.r + 12)
  if (e.r >= 1) continue
  for (let i = 0; i <= e.n; i++) {
    const x = e.x + (e.dx * i) / e.n,
      z = e.z + (e.dz * i) / e.n
    const a = Math.floor(x / 4),
      b = Math.floor(z / 4)
    for (let j = a - 1; j <= a + 1; j++)
      for (let k = b - 1; k <= b + 1; k++)
        if ((j * 4 + 2 - x) ** 2 + (k * 4 + 2 - z) ** 2 < 16)
          creekBlocks.add(j * 1000 + k)
  }
}
function projection(x, z, s) {
  return Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) * s.inv))
}
// Signed distance from the nearest edge, positive inside the mapped width.
function streetMargin(x, z, bridge) {
  let edge = -Infinity
  const list = streets.get(key(x, z))
  if (list)
    for (const s of list) {
      if (bridge !== undefined && bridge !== s.bridge) continue
      let u = projection(x, z, s),
        a = x - s.x - u * s.dx,
        b = z - s.z - u * s.dz
      edge = Math.max(edge, s.r - Math.sqrt(a * a + b * b))
    }
  return edge
}
export function roadMargin(x, z, bridgeOnly = false) {
  return streetMargin(x, z, bridgeOnly ? true : undefined)
}
export function approachMargin(x, z) {
  return streetMargin(x, z, false)
}
export function riverMargin(x, z, center, mainOnly = false) {
  let edge = -Infinity,
    nearest,
    t
  const list = streams.get(key(x, z))
  if (list)
    for (const s of list) {
      if (mainOnly && s.r < 1) continue
      const u = projection(x, z, s),
        cx = s.x + u * s.dx,
        cz = s.z + u * s.dz
      const f = channelRadius(s, u) - Math.sqrt((x - cx) ** 2 + (z - cz) ** 2)
      if (f <= edge) continue
      edge = f
      nearest = s
      t = u
    }
  if (center && nearest) channelAt(center, nearest, t, x, z, edge)
  return edge
}
export function crossing(x, z) {
  // The OSM bridge endpoints need not extend all the way across both banks.
  return roadMargin(x, z, true) > -0.15 || roadMargin(x, z) > 0
}
export function inRiver(x, z, r = 0) {
  return riverMargin(x, z) > 0.08 - r && !crossing(x, z)
}
export function block(
  x,
  z,
  w,
  d,
  house = false,
  r = 0,
  height = house ? 10 : 0,
) {
  const b = {
    x,
    z,
    w: w / 2,
    d: d / 2,
    c: Math.cos(r),
    s: Math.sin(r),
    house,
    height,
  }
  blocks.push(b)
  if (house) houses.push(b)
  insert(solids, b, x, z, x, z, Math.hypot(w, d) * 0.5 + 3)
  return b
}
// A camera ray can hit a roof while a pedestrian walks under it.
export function overhang(x, z, w, d, r, minY, maxY) {
  const b = block(x, z, w, d, false, r)
  b.underside = minY
  b.top = maxY
}
export function overlaps(x, z, b, r) {
  const dx = x - b.x,
    dz = z - b.z
  const u = Math.abs(dx * b.c - dz * b.s) - b.w,
    v = Math.abs(dx * b.s + dz * b.c) - b.d
  return u < r && v < r && (u <= 0 || v <= 0 || u * u + v * v < r * r)
}
export function vehicleBody(x, z, rotation) {
  return {
    x,
    z,
    w: 0.773,
    d: 1.695,
    c: Math.cos(rotation),
    s: Math.sin(rotation),
  }
}
export function intersects(a, b) {
  const x = b.x - a.x,
    z = b.z - a.z,
    c = Math.abs(a.c * b.c + a.s * b.s),
    s = Math.abs(a.c * b.s - a.s * b.c)
  return (
    Math.abs(x * a.c - z * a.s) < a.w + b.w * c + b.d * s &&
    Math.abs(x * a.s + z * a.c) < a.d + b.d * c + b.w * s &&
    Math.abs(x * b.c - z * b.s) < b.w + a.w * c + a.d * s &&
    Math.abs(x * b.s + z * b.c) < b.d + a.d * c + a.w * s
  )
}
const outside = (x, z) => x < -790 || x > 590 || z < -1390 || z > 590
export function carBlocked(body) {
  const { x, z, w, d, c, s } = body
  const list = solids.get(key(x, z))
  if (list)
    for (const b of list)
      if (b.top === undefined && !b.breakable && intersects(body, b))
        return true
  for (const i of [-d, 0, d])
    for (const j of [-w, w]) {
      const u = x + c * j + s * i,
        v = z - s * j + c * i
      if (outside(u, v) || inRiver(u, v)) return true
    }
  return false
}
export function collides(
  x,
  z,
  r = 0.3,
  cam = false,
  eyeY = null,
  wading = false,
) {
  if (!cam && (outside(x, z) || (!wading && inRiver(x, z, r)))) return true
  return !!obstacleAt(x, z, r, cam, eyeY)
}

// The projectile needs to distinguish a shop display from a solid wall.
// Use exactly the same broad phase, overhangs and heights as the camera.
export function obstacleAt(x, z, r, cam, eyeY) {
  const list = solids.get(key(x, z))
  if (list)
    for (const b of list) {
      if ((b.breakable && !b.breakable.visible) || !overlaps(x, z, b, r))
        continue
      if (b.top !== undefined) {
        if (cam && eyeY !== null && eyeY > b.underside - r && eyeY < b.top + r)
          return b
        continue
      }
      if (
        cam &&
        (!b.height || (eyeY !== null && eyeY > ground(b.x, b.z) + b.height + r))
      )
        continue
      return b
    }
}

// Absolute height at which falling drops first meet the roof or the
// ground. Overhangs include the covered entrance outside each shop door.
export function rainStop(x, z, y) {
  const nearby = solids.get(key(x, z))
  let top = y
  if (nearby)
    for (const b of nearby) {
      if ((b.top === undefined && !b.house) || !overlaps(x, z, b, 0)) continue
      top = Math.max(top, b.top ?? y + Math.min(b.height, 4.6))
    }
  return top
}

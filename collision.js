// Metres east and south. All fixed obstacles, including rotated facades, share
// an index with navigation and the third-person camera. A vehicle is dynamic.
import { osm, ground, streetSections } from './terrain.js'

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
      width / 2 + (index === streams ? 12 : 6),
    )
  }
}
for (const [id, path, , width, , , bridge] of streetSections)
  segments(streets, path, id === 161838073 ? 12.19 : width, bridge)
for (const [, path, width] of osm.water)
  if (width >= 2) segments(streams, path, width)
function projection(x, z, s) {
  return Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) * s.inv))
}
// Signed distance from the nearest edge, positive inside the mapped width.
export function roadMargin(x, z, bridgeOnly = false) {
  let edge = -Infinity
  const list = streets.get(key(x, z))
  if (list)
    for (const s of list) {
      if (bridgeOnly && !s.bridge) continue
      let u = projection(x, z, s),
        a = x - s.x - u * s.dx,
        b = z - s.z - u * s.dz
      edge = Math.max(edge, s.r - Math.sqrt(a * a + b * b))
    }
  return edge
}
export function riverMargin(x, z, center) {
  let edge = -Infinity
  const list = streams.get(key(x, z))
  if (list)
    for (const s of list) {
      const u = projection(x, z, s),
        cx = s.x + u * s.dx,
        cz = s.z + u * s.dz
      const f = s.r - Math.sqrt((x - cx) ** 2 + (z - cz) ** 2)
      if (f <= edge) continue
      edge = f
      if (center) {
        center.x = cx
        center.z = cz
        center.level = ground(cx, cz) - 0.83
        center.r = s.r
        const h = Math.sqrt(s.inv)
        center.dx = s.dx * h
        center.dz = s.dz * h
      }
    }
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
export function collides(x, z, r = 0.3, cam = false, eyeY = null) {
  if (!cam && (outside(x, z) || inRiver(x, z, r))) return true
  const list = solids.get(key(x, z))
  if (list)
    for (const b of list) {
      if ((b.breakable && !b.breakable.visible) || !overlaps(x, z, b, r))
        continue
      if (b.top !== undefined) {
        if (cam && eyeY !== null && eyeY > b.underside - r && eyeY < b.top + r)
          return true
        continue
      }
      if (
        cam &&
        (!b.height || (eyeY !== null && eyeY > ground(b.x, b.z) + b.height + r))
      )
        continue
      return true
    }
  return false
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

// Reuse an ordinary residential footprint on the little lane east of the
// kilns. Interior, facade and garden are fictional. Local +Z faces the lane.
import layout from '../data/layout.json'
import { registerFloor, ground } from '../terrain.js'
import { block, overhang } from '../collision.js'
import { reserveGround } from '../planting.js'

export const homeId = 1219538086
const [, x, z, angle, , depth] = layout.houses.find(([id]) => id === homeId)
const c = Math.cos(angle),
  s = Math.sin(angle)
const inset = depth / 2 - 2.56
const X = x + c * 0.44 + s * inset,
  Z = z - s * 0.44 + c * inset
export const width = 8.58,
  length = 7.66

export function spot(u, v, turn = 0, pitch = 0.032) {
  return {
    x: X + u * c + v * s,
    z: Z - u * s + v * c,
    yaw: angle + turn,
    pitch,
  }
}
export const homeSite = { ...spot(0, 1.32), kind: 'home', name: 'ハルの家' }
export const restSite = spot(1.65, -2.31, 0, 0.36)
export const shelfSite = spot(1.65, -5.93, 0, 0.17)
export const ledge = { x: 1.65, y: 1.06, z: -7.295 }
export const tv = { x: 3.87, z: -2.18 }
export const tvSite = spot(tv.x - 1.43, tv.z, -Math.PI / 2, 0.33)
export const table = { x: 1.65, y: 0.355, z: -3.87 }

export function solid(u, v, w, d, h, r = 0) {
  const a = spot(u, v, r)
  block(a.x, a.z, w, d, false, a.yaw, h)
}

export let floor
export function prepareHome() {
  if (floor) return
  const level = ground(X, Z) + 0.225
  floor = registerFloor(X, Z, angle, width, length, level)
  floor.home = true
  const center = spot(0, -length / 2)
  overhang(
    center.x,
    center.z,
    width + 1.04,
    length + 1.48,
    angle,
    level + 2.62,
    level + 4.86,
  )
  for (const k of [-1, 1]) {
    solid((k * width) / 2, -length / 2, 0.14, length, 3.1)
    solid(k * 2.625, 0, 3.33, 0.15, 3.1)
  }
  solid(0, -length, width, 0.15, 3.1)
  overhang(X, Z, 1.93, 0.24, angle, level + 2.08, level + 2.82)
  solid(table.x, table.z, 1.43, 0.81, 0.64)
  solid(ledge.x, ledge.z, 2.82, 0.543, 2.39)
  const path = spot(0, 1.63)
  reserveGround(path.x, path.z, angle, 1.51, 2.95, 'stone')
}

export function near(p) {
  const dx = p.x - X,
    dz = p.z - Z
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  if (Math.abs(u) > width / 2 || v > 0 || v < -length) return null
  if (Math.hypot(u - tv.x, v - tv.z) < 1.81) return 'tv'
  if (Math.hypot(u - ledge.x, v - ledge.z) < 2.03) return 'shelf'
  if (Math.hypot(u - table.x, v - table.z) < 1.96) return 'rest'
  return null
}

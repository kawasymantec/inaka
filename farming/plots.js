// Dry clearings surveyed between the mapped fields, tree trunks and roads.
// Two are level enough to hold a shallow nursery bed. Bench only their
// interior. Use the same walking surface and landscape vertices as the town.
import { ground, adjustGround } from '../terrain.js'
import { reserveGround, plantRoom } from '../planting.js'
import { roadMargin, riverMargin } from '../collision.js'

export const plots = [
  [33, -99, Math.PI / 4, '関所裏'],
  [-32, -436, 1.31, '山ぎわ'],
  [-377, -402, 0.892, '西の段畑'],
  [-447, -991, 0, '北の里'],
].map(([x, z, yaw, name]) => ({
  x,
  z,
  yaw,
  name,
  c: Math.cos(yaw),
  s: Math.sin(yaw),
}))

export function gradePracticePlots() {
  for (const plot of plots) {
    const { x, z, c, s, yaw } = plot
    const h = ground(x, z)
    for (let i = -16; i <= 16; i++) {
      for (let j = -16; j <= 16; j++) {
        const u = Math.abs(i * c - j * s),
          v = Math.abs(i * s + j * c)
        const dist = Math.hypot(Math.max(0, u - 5.52), Math.max(0, v - 8.54))
        const X = x + i,
          Z = z + j
        if (
          dist > 5.8 ||
          roadMargin(X, Z) > -1.42 ||
          riverMargin(X, Z) > -2.2 ||
          plantRoom(X, Z) < 1
        )
          continue
        const t = Math.min(1, dist / 5.8)
        const amount = 1 - t * t * (3 - 2 * t)
        adjustGround(X, Z, (h - ground(X, Z)) * amount)
      }
    }
    reserveGround(x, z, yaw, 7.69, 11.32)
  }
}

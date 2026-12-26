// Small dry gardens, separate from the mapped paddies and the larger
// training fields. Keep the existing road grade and bank profile.
import { ground, adjustGround } from '../terrain.js'
import { reserveGround } from '../planting.js'
import { roadMargin, riverMargin } from '../collision.js'
import { crops, count } from './rules.js'

export const gardens = [
  [11, -143, -Math.PI],
  [-199, -394, Math.PI / 2],
  [-308, -442, -0.388],
  [-291, -1101, Math.PI / 2],
].map(([x, z, yaw], barn) => {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  function at(u, v) {
    return { x: x + c * u + s * v, z: z - s * u + c * v }
  }
  const cells = Array.from({ length: count }, (_, i) => {
    const u = ((i % 3) - 1) * 1.044,
      v = i < 3 ? 0.623 : -0.623
    return { ...at(u, v), i, u, v }
  })
  const site = {
    ...at(0, 1.741),
    yaw,
    pitch: 0.496,
    name: crops[barn] + 'の菜園',
    kind: 'garden',
    barn,
  }
  return { x, z, c, s, barn, yaw, at, cells, site }
})
export const gardenSites = gardens.map((g) => g.site)

export function prepareGardens() {
  for (const { x, z, c, s, yaw } of gardens) {
    // Just enough of a level shelf for two rows. The metre lattice is
    // shared by the landscape and Haru's real-time foot solver.
    const y = ground(x, z)
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const u = Math.abs(i * c - j * s),
          v = Math.abs(i * s + j * c)
        const gap = Math.hypot(Math.max(0, u - 1.83), Math.max(0, v - 1.44))
        if (
          gap >= 2.25 ||
          roadMargin(x + i, z + j) > -1.27 ||
          riverMargin(x + i, z + j) > -2.13
        )
          continue
        const a = gap / 2.25
        adjustGround(
          x + i,
          z + j,
          (y - ground(x + i, z + j)) * (1 - a * a * (3 - 2 * a)),
        )
      }
    reserveGround(x, z, yaw, 4.16, 3.16)
  }
}

// Local coordinates on the straight OSM reach above the southern fork.
// d grows downstream, u to the left when looking downstream.
const x0 = -213,
  z0 = 545.4,
  length = Math.hypot(44.3, 19.5)
const dx = 44.3 / length,
  dz = -19.5 / length
const station = (-178.2 - x0) * dx + (530.1 - z0) * dz
export const falls = {
  x: x0 + station * dx,
  z: z0 + station * dz,
  dx,
  dz,
  nx: dz,
  nz: -dx,
}
export const fallsDistance = (x, z) => (x - falls.x) * dx + (z - falls.z) * dz
export const fallsAcross = (x, z) => (x - falls.x) * dz - (z - falls.z) * dx
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
export const fallsBlend = (d) => smooth((7.6 - Math.abs(d)) / 1.6)

// The two accelerating chutes terminate in stilling pools. Both ends of
// the reach continue down the surveyed grade outside the pools.
export function fallsLevel(d) {
  if (d < -6) return 179.2 - (d + 6) * 0.55
  if (d < -4.3) return 179.2 - (d + 6) * (0.86 / 1.7)
  if (d < -1.6) {
    const t = (d + 4.3) / 2.7
    return 178.34 - 3.02 * t * (0.18 + 0.82 * t)
  }
  if (d < 0.25) return 175.32 - (d + 1.6) * (0.09 / 1.85)
  if (d < 3.85) {
    const t = (d - 0.25) / 3.6
    return 175.23 - 3.55 * t * (0.14 + 0.86 * t)
  }
  if (d < 6) return 171.68 - (d - 3.85) * (0.16 / 2.15)
  return 171.52 - (d - 6) * 0.56
}
export function fallsPool(d) {
  return (
    smooth((d + 2.14) / 0.54) * (1 - smooth((d + 0.68) / 0.96)) +
    smooth((d - 3.17) / 0.68) * (1 - smooth((d - 5.11) / 1.44))
  )
}
export function fallsSpeed(d) {
  const upper = smooth((d + 4.3) / 2.7) * (1 - smooth((d + 1.6) / 0.46))
  const lower = smooth((d - 0.25) / 3.6) * (1 - smooth((d - 3.85) / 0.63))
  return 1.08 + 1.68 * (upper + lower) - 0.63 * fallsPool(d)
}
export function fallsWidth(d) {
  if (d < -4.3) return 2.22 - 0.46 * smooth((d + 6) / 1.7)
  if (d < -1.6) return 1.76 + 0.64 * smooth((d + 4.3) / 2.7)
  if (d < -0.73) return 2.4 + 1.05 * smooth((d + 1.6) / 0.87)
  if (d < 0.25) return 3.45 - 1.61 * smooth((d + 0.73) / 0.98)
  if (d < 3.85) return 1.84 + 0.96 * smooth((d - 0.25) / 3.6)
  if (d < 4.85) return 2.8 + 1.1 * smooth(d - 3.85)
  return 3.9 - 1.68 * smooth((d - 4.85) / 2.75)
}
export function fallsPoint(d, u = 0) {
  return {
    x: falls.x + dx * d + dz * u,
    z: falls.z + dz * d - dx * u,
    y: fallsLevel(d),
  }
}

// Denser woodland on the shaded sides of this reach. Reserve the view up
// the stream and the open gravel shelf on the near, northern bank.
export const fallsTrees = [
  [-13, -4, 24],
  [-9, -7.3, 21],
  [-12, 5, 28],
  [-9, 3.94, 17],
  [-6.47, 7.4, 21],
  [-4.29, -4.12, 18.3],
  [-2.85, 5.68, 13.6],
  [0.45, -7.41, 29],
  [1, 8.26, 24],
  [2.67, -4.73, 16.52],
  [5.96, -7.9, 23],
  [6.41, 7.93, 14],
  [6.81, -4.16, 17],
  [10.411, -7.4, 19],
  [10.77, 9.62, 23],
  [-3.57, -13.7, 27],
  [-4.71, 13.68, 17.14],
  [-0.4, -17.8, 26],
  [5.71, 13.19, 18.33],
  [4.28, -15.79, 19.91],
  [-12.04, 11.31, 24.3],
  [-15.72, -10.53, 22.4],
  [-19, 5.18, 19.68],
  [-20.82, -3.1, 21.19],
  [-24.8, -10.84, 18.65],
  [-23.19, 11.06, 24.12],
].map(([d, u, h]) => {
  const { x, z } = fallsPoint(d, u)
  return [x, z, h]
})

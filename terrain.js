import heights from './data/height.json'
import osm from './data/osm.json'
export { osm }
export function ground(x, z) {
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

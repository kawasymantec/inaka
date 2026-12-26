// The mapped way ends at a junction on the west side of the southern
// bridge. The preceding approach crosses its tributary just before that
// junction. Extend the slab to the dry shoulder, and use the same polyline
// for railings, the opening under the road and the solid walking surface.
// Keep map and navigation ways intact, including their IDs and junctions.
import { streetSections } from './terrain.js'

export const confluenceBridge = 1219538363
export const eastFootpath = 777427604
export const fieldBridge = 1219538330
const approach = 1219538356
const west = streetSections.find(([id]) => id === approach)[1]
const at = (way, path, bridge) => {
  const section = way.slice()
  section[1] = path
  section[6] = bridge
  return section
}
export const crossingSections = streetSections.flatMap((way) => {
  const [id, path] = way
  if (id === approach) return [at(way, west.slice(0, -1), false)]
  if (id === confluenceBridge) return [at(way, [west.at(-2), ...path], true)]
  if (id !== eastFootpath) return [way]
  // The narrow path reaches the village from the far side of a nine-metre
  // river. Its dry ends leave room for the turn at the next road bridge.
  const [x, z] = path.at(-2),
    [X, Z] = path.at(-1)
  const len = Math.hypot(X - x, Z - z)
  const point = (d) => [x + ((X - x) * d) / len, z + ((Z - z) * d) / len]
  const a = point(1.36),
    b = point(len - 4.59)
  return [
    at(way, [...path.slice(0, -1), a], false),
    at(way, [a, b], true),
    at(way, [b, path.at(-1)], false),
  ]
})

// A short farm crossing at the edge of the rice plots has no mapped
// watercourse. Leave a gravel drain running downhill beneath its deck.
// Only six 4 m cells need the fine lattice. Feet follow the same diagonal.
const [, [[x0, z0], [x1, z1]]] = streetSections.find(
  ([id]) => id === fieldBridge,
)
const length = Math.hypot(x1 - x0, z1 - z0)
const dx = (x1 - x0) / length,
  dz = (z1 - z0) / length
export const drain = {
  x: (x1 + x0) * 0.5,
  z: (z1 + z0) * 0.5,
  r: Math.atan2(dx, dz),
}
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const left = Math.floor((drain.x - 4) / 4) * 4,
  north = Math.floor((drain.z - 2) / 4) * 4
const cuts = new Float32Array(49 * 33)
for (let j = 0; j <= 32; j++)
  for (let i = 0; i <= 48; i++) {
    const x = left + i * 0.25 - drain.x,
      z = north + j * 0.25 - drain.z
    const lane = Math.abs(x * dx + z * dz),
      along = Math.abs(x * dz - z * dx)
    cuts[i + j * 49] =
      0.806 * smooth((1.35 - lane) / 1.044) * smooth((3.63 - along) / 1.942)
  }
export function drainStep(x, z) {
  return x >= left && x < left + 12 && z >= north && z < north + 8 ? 0.25 : 1
}
export function drainDepth(x, z) {
  if (x <= left || x >= left + 12 || z <= north || z >= north + 8) return 0
  const a = (x - left) * 4,
    b = (z - north) * 4
  const i = a | 0,
    j = b | 0,
    u = a - i,
    v = b - j,
    k = i + j * 49
  return u + v <= 1
    ? cuts[k] * (1 - u - v) + cuts[k + 1] * u + cuts[k + 49] * v
    : cuts[k + 50] * (u + v - 1) +
        cuts[k + 49] * (1 - u) +
        cuts[k + 1] * (1 - v)
}

// Viewed from a bridge the tops of the clumps matter more than their
// profile. Narrow curved ribbons stay legible from above as well as at
// ground level. All the clumps share this one small indexed mesh.
import { T } from './engine.js'

export function sedges() {
  const points = [],
    index = [],
    colors = []
  const color = new T.Color()
  const base = new T.Color()
  let seed = 25919
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function point(x, y, z, value) {
    points.push(x, y, z)
    color.copy(base).multiplyScalar(value)
    colors.push(color.r, color.g, color.b)
  }
  const grass = [0x8c9548, 0x596827, 0x73843a, 0x697937, 0x899638, 0xb7aa4e]
  for (let i = 0; i < 32; i++) {
    const bloom = i < 3,
      broad = i >= 20
    const angle = i * 2.3999 + rand() * 0.52
    const x = Math.sin(angle),
      z = Math.cos(angle)
    const lean = rand()
    const rise = bloom
      ? 0.93 + 0.26 * rand()
      : broad
        ? 0.31 + 0.31 * rand()
        : 0.58 + 0.48 * rand()
    const reach = bloom ? 0.11 + 0.05 * rand() : 0.13 + 0.324 * lean
    const curl = rand() * (bloom ? 0.016 : 0.118) - 0.031
    const low = bloom ? 0 : broad ? 0.36 + 0.44 * rand() : lean * 0.617
    const half = bloom
      ? 0.006
      : broad
        ? 0.032 + 0.017 * rand()
        : 0.011 + 0.017 * rand()
    const root = 0.02 + 0.057 * rand(),
      shade = 0.61 + 0.46 * rand()
    base.setHex(grass[Math.floor(rand() * grass.length)])
    for (let j = 0; j <= 3; j++) {
      const t = j / 3
      const radial = root + reach * (0.28 * t + 0.72 * t * t)
      const h = rise * t * (1.23 - 0.23 * t - low * t * t) - (1 - t) * 0.159
      const drift = curl * t * t
      const w = half * (broad ? [0.204, 0.89, 1, 0][j] : [0.59, 1, 0.67, 0][j])
      const light = shade * (0.27 + 1.16 * t)
      const k = points.length / 3
      point(
        x * radial + z * (drift - w),
        h,
        z * radial - x * (drift - w),
        light,
      )
      if (j) index.push(k - 2, k, k - 1)
      if (j < 3) {
        point(
          x * radial + z * (drift + w),
          h + 0.23 * w,
          z * radial - x * (drift + w),
          light * 0.78,
        )
        if (j) index.push(k - 1, k, k + 1)
      } else if (bloom) {
        // A few spent spikelets stand above the mass of leaves.
        base.setHex(i === 1 ? 0x9d8a4a : 0xaf9954)
        const X = x * radial + z * drift,
          Z = z * radial - x * drift
        for (const side of [-1, 1])
          point(
            X + 0.016 * z * side + 0.022 * x,
            h + 0.057,
            Z - 0.016 * x * side + 0.022 * z,
            0.81,
          )
        point(X + 0.043 * x, h + 0.104, Z + 0.043 * z, 1.32)
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setIndex(index)
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  return { shape, material }
}

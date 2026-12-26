import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { group, line, box, mesh, bake, ball } from './engine.js'

function casework(parent, color, y, z, w, h, d, radius) {
  const body = new RoundedBoxGeometry(w, h, d, 1, radius)
  mesh(parent, body, color, 0, y, z)
}

// The uniform has its own raised collar, duty belt and shoulder radio. The
// leather covers both hips. Keep the belt catch and badge facing forward.
export function uniform(trunk, cloth) {
  cloth.section(
    [
      [168.15, 39.2, 25.46, 0, 0, 349, 0.52],
      [169.74, 42.27, 28.71, 0, 0, 353, 0.82],
      [170.9, 43.02, 29, 0, 0, 359, 1],
      [174, 42.98, 28.97, 0, 0, 364, 1],
      [181.24, 42.62, 28.54, 0, 0, 378, 1],
      [183.4, 42.2, 28.22, 0, 0, 381, 0.89],
      [184, 40.9, 26.21, 0, 0, 382, 0.63],
      [183, 37.2, 23.16, 0, 0, 381, 0.46],
    ],
    (p, [, , , , , v, l], s, c, back) => {
      p[0] *= 1 + 0.085 * c * c
      p[2] -= 2.56 * c * s * s
      p[1] -= c * 1.52
      return [back ? 758 + 12 * s : 722 - 78 * s, v, l]
    },
    16,
  )
  const kit = group(trunk, 0, 208, 0),
    leather = 0x27252a,
    trim = 0x18191d
  // The speaker grille has to remain readable from a side view.
  const mic = group(kit, -29.38, -76.04, -16.86, 0.46)
  mic.rotation.x = -0.44
  mic.rotation.z = 0.129
  casework(mic, 0x25262c, 0, 0, 10.1, 13.84, 4.83, 1.84)
  box(mic, 0x141419, 0, -6.64, 0.53, 8.16, 2.21, 4.07)
  casework(mic, 0x515258, 0.54, -2.19, 8.64, 10.57, 1.24, 0.58)
  for (let i = 0; i < 6; i++)
    box(mic, 0x15171c, 0, 4.21 - i * 1.46, -2.813, 7.24, 0.61, 0.33)
  let prev = [-30, -78, -18.22]
  for (const point of [
    [-31.68, -83.16, -21.14],
    [-36.12, -92.31, -20.46],
    [-38.02, -101, -18.18],
    [-36.01, -122.13, -17.93],
    [-35.82, -146, -16.01],
    [-36.48, -166, -15.96],
    [-37.82, -179, -16.3],
  ]) {
    line(kit, trim, prev, point, 0.92)
    if (prev[1] <= -101 && prev[1] > -146) {
      for (let i = 0; i < 9; i++) {
        const center = prev.map((v, k) => v + ((point[k] - v) * (i + 0.5)) / 9)
        ball(kit, 0x292930, ...center, 1.24, 0.75, 1.24)
      }
    }
    prev = point
  }
  for (const k of [-1, 1]) {
    const carrier = group(kit, 39.88 * k, -181.2, -9.22, -k * 0.745)
    const h = k < 0 ? 22.13 : 25.54
    casework(carrier, trim, 2, -0.27, 12.8, h, 8.9, 1.68)
    casework(carrier, leather, 1.63, -2.21, 12.66, h - 1.14, 6.78, 1.98)
    casework(carrier, 0x37363b, 5.9, -5.23, 12.37, 9.86, 2.08, 1.02)
    casework(carrier, 0x14151b, 11.16, -2.22, 11.14, 2.45, 5.47, 1.14)
    ball(carrier, 0x8c8171, 0, 4.44, -6.24, 1.03, 0.91, 0.37)
    if (k < 0) {
      casework(carrier, trim, 15.12, -0.21, 10.74, 8.06, 6.1, 1.21)
      line(carrier, 0x2b292e, [-3.55, 18, -2.01], [-3.89, 32.16, -2.4], 0.71)
    }
    for (const a of [0.46, 1.23, 2.06, 2.74]) {
      const x = 44.3 * Math.sin(a) * k,
        z = -29.82 * Math.cos(a)
      const loop = group(kit, x, -176.3 - 1.33 * Math.cos(a), z, -a * k)
      box(loop, 0x1d1b20, 0, 0, 0, 3.79, 15.34, 1.91)
      box(loop, 0x302e32, 0, 0.34, -0.89, 3.23, 14.33, 0.614)
    }
    const board = group(kit, k * 30.71, -70.64, 1.12)
    board.rotation.z = -k * 0.235
    box(board, 0x34405f, 0, 0, 0, 19.1, 1.31, 8.67)
    box(board, 0x49587d, 0, 0.74, 0, 18.53, 0.46, 7.68)
    ball(board, 0xa99e8a, -6.63 * k, 1.14, 0, 1.16, 0.47, 1.16)
  }
  bake(kit)
  const buckle = (x, v) => [
    x,
    -177.1 + (371 - v) * 0.484,
    -29.65 + Math.abs(x) * 0.045,
    724 - x * 2.13,
    v,
  ]
  cloth.surface(
    [358, 361, 379, 383].map((v) => [-7.71, 0, 7.71].map((x) => buckle(x, v))),
  )
}

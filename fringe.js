import { T } from './engine.js'

// Lay the locks on the actual portrait rings, avoiding a second, nearly
// coincident scalp. The root stays below the skin, the tip moves freely.
// Each guide runs from the hair part down to a fringe or a wisp. Angles
// around the head are in radians, drop in hundredths of a head height.
const { sin, cos, PI, abs, max, min, floor } = Math
const { smoothstep, lerp } = T.MathUtils
const tau = 2 * PI
const vector = () => new T.Vector3()

function surfaceOf(portrait) {
  const pos = portrait.getAttribute('position')
  const n = portrait.userData.sides
  const read = (i, j) =>
    vector().fromBufferAttribute(pos, i * n + (((j % n) + n) % n))
  const across = (i, q) =>
    read(i, floor(q)).lerp(read(i, floor(q) + 1), q - floor(q))
  return (angle, drop, offset) => {
    let i = 0
    while (-pos.getY((i + 1) * n) * 100 < drop) i++
    const q = (n * angle) / tau
    const a = across(i, q),
      b = across(i + 1, q)
    const w = (-drop * 0.01 - a.y) / (b.y - a.y)
    const point = a.lerp(b, w).multiplyScalar(100)
    point.y += 112
    point.z -= 2
    point.x += sin(angle) * offset
    point.z -= cos(angle) * offset
    return point
  }
}
// Angles at the part, mid-section and tip, root and end heights, half
// spread, offset from the forehead at the arch and thickness of a lock.
// prettier-ignore
const banks=[
 [.15,.158,.046,9.2,44.9,.073,4.67,.391],
 [.027,-.077,-.302,9.3,44,.081,4.96,.443],
 [-.025,-.228,-.552,10.9,44.6,.146,5.39,.72],
 [-.25,-.443,-.768,10.4,49.7,.131,4.29,.68],
 [.234,.43,.606,9.3,43.3,.155,5.24,.72],
 [.376,.605,.793,11.1,46,.163,4.01,.68],
 [.442,.686,.925,14.1,50.2,.09,3.22,.43],
 [-.482,-.705,-.933,15.5,52.2,.074,3.07,.41],
 [.852,1.008,1.061,25.3,59.1,.057,1.47,.321],
 [-.793,-.96,-1.092,23.5,56.9,.069,1.63,.291],
 [.953,1.18,1.279,32,73.6,.049,1.19,.255],
 [-.953,-1.198,-1.268,31.7,71.8,.046,1.21,.259],
]
let cached
export function fringe(portrait) {
  if (cached) return cached
  const surface = surfaceOf(portrait)
  const pos = [],
    uv = [],
    color = [],
    ix = [],
    drift = [],
    rise = []
  let seed = 196608
  function rnd() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const jitter = () => 2 * rnd() - 1
  // One indexed mesh for all the tapered, elliptical locks and flyaways.
  function strand(points, thick, kind, motion, phase) {
    const first = pos.length / 3,
      n = points.length - 1
    const sides = thick > 0.24 ? 6 : 3
    const shade = 0.92 + 0.28 * jitter()
    const atlas = 1814 + jitter() * 38
    const grain = 261 + 35 * rnd()
    const guide = vector().subVectors(points[n], points[0]).normalize()
    const tangent = vector(),
      normal = vector(),
      wide = vector(),
      vertex = vector()
    const axis = vector().set(0, 0, 1)
    if (abs(guide.z) > 0.8) axis.set(1, 0, 0)
    for (let j = 0; j <= n; j++) {
      const f = j / n
      tangent
        .subVectors(points[min(n, j + 1)], points[max(0, j - 1)])
        .normalize()
      wide.crossVectors(tangent, axis).normalize()
      normal.crossVectors(wide, tangent).normalize()
      const fade = 1 - smoothstep(f, kind === 0 ? 0.49 : 0.28, 1)
      const span = max(0.142, thick) * (0.24 + 0.76 * fade)
      const bend = smoothstep(f, 0.12, 1) * f * motion
      for (let k = 0; k < sides; k++) {
        const c = cos((tau * k) / sides),
          s = sin((tau * k) / sides)
        vertex
          .copy(points[j])
          .addScaledVector(wide, c * span)
          .addScaledVector(normal, s * span * 0.59)
        pos.push(vertex.x, vertex.y, vertex.z)
        const value = shade * (0.67 + 0.33 * smoothstep(f, 0, 0.41))
        const density = min(1, thick / 0.115) * (0.91 * fade + 0.09)
        color.push(value, value, value, density)
        uv.push((atlas + c * 7.3) / 2172, 1 - (grain + 312 * f) / 724)
        drift.push(
          bend * (3.26 + 0.37 * sin(phase)),
          0.48 * bend * cos(phase),
          0.41 * bend,
        )
        rise.push(
          1.12 * bend * sin(phase),
          1.62 * bend,
          (kind === 0 ? -2.45 : 1.19) * bend,
        )
        if (j) {
          const a = first + (j - 1) * sides + k,
            b = first + (j - 1) * sides + ((k + 1) % sides)
          ix.push(a, b, a + sides, b, b + sides, a + sides)
        }
      }
    }
  }
  for (const [
    i,
    [start, mid, end, top, bottom, spread, arch, size],
  ] of banks.entries()) {
    const temple = i >= 8,
      loose = i >= 10
    const count = loose ? 11 : temple ? 7 : 13
    for (let j = 0; j < count; j++) {
      const core = j === 0,
        index = core ? 0 : jitter()
      const r = core
        ? size
        : size * ((j % 4 === 1 ? 0.44 : 0.148) + 0.14 * rnd())
      const sweep = index * spread
      const height = top + 2.65 * jitter()
      const tip =
        bottom + (core ? -2.14 : 2.4 * jitter()) + (loose ? 6 : 2) * jitter()
      const lift =
        arch * 0.79 +
        (core ? 0 : 0.592 * jitter()) +
        (temple ? 0.1 : 0.3) * index
      const phase = tau * rnd()
      const pts = []
      const steps = core ? 17 : 12
      for (let k = 0; k <= steps; k++) {
        const f = k / steps
        const a =
          lerp(start, end, f) + 4 * f * (1 - f) * (mid - (start + end) * 0.5)
        const offset =
          sweep * (0.61 + f * 0.49) + f * 0.016 * sin(7 * f + phase)
        const drop = lerp(height, tip, f)
        const bow = sin(PI * f * 0.91)
        const dist =
          -1.27 * (1 - smoothstep(f, 0, 0.25)) +
          lift * bow +
          (0.86 + index * 0.4) * f
        const p = surface(a + offset, drop, dist)
        if (loose) {
          const hang = smoothstep(f, 0.38, 1)
          p.x += Math.sign(end) * hang * (5.5 + index)
          p.z += hang * (3.9 - 0.8 * index)
        }
        pts.push(p)
      }
      strand(pts, r, temple ? 1 : 0, loose ? 0.62 : temple ? 0.42 : 1, phase)
    }
  }
  // Fine downy hair along the edge of the neck. Part of each strand
  // rounds the back of the skull before it leaves the hairline.
  for (const sign of [-1, 1])
    for (let i = 0; i < 51; i++) {
      const u = (i + rnd()) / 51
      const a = u * 1.07
      const y = 62 + 5 * jitter(),
        reach = 82 - 5 * u + 3.1 * jitter()
      const phase = tau * rnd()
      const points = []
      const out = 0.48 + 0.36 * jitter()
      for (let j = 0; j <= 10; j++) {
        const f = j / 10
        const theta =
          PI +
          sign * (a + 0.135 * sin(2.61 * f) + f * 0.027 * sin(6 * f + phase))
        const p = surface(
          theta,
          lerp(y, reach, f),
          -0.89 + smoothstep(f, 0, 0.43) * (1 + out),
        )
        const fall = smoothstep(f, 0.64, 1)
        p.y -= fall * (5.62 + 4.1 * sin(13 * a + phase))
        p.z +=
          fall *
          (max(0, 26 - p.z) * 0.97 + 1.2 + 0.73 * cos(phase)) *
          (1 - u * u)
        p.x -= sign * fall * (1.42 + 0.8 * sin(phase))
        points.push(p)
      }
      strand(points, i % 6 ? 0.069 : 0.179, 2, 0.087, phase)
    }
  const geo = new T.BufferGeometry()
  for (const [name, values, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', color, 4],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, n))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [drift, rise].map(
    (a) => new T.Float32BufferAttribute(a, 3),
  )
  cached = geo
  return geo
}

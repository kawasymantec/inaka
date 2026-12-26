// 26-inch step-through city bicycle. Metres, forward along -Z. The ground
// point halfway between the tyres is the origin for the route controller.
import {
  T,
  scene,
  group,
  line,
  box,
  cyl,
  mesh,
  ball,
  bake,
  shadow,
} from './engine.js'
import { person } from './people.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const { sin, cos, min, max, PI, sqrt } = Math
const tau = 2 * PI,
  sides = [-1, 1]
const radius = 0.333,
  axle = 0.54,
  crankY = 0.279,
  crankZ = 0.082,
  arm = 0.165
const headset = -0.422,
  grip = 0.231,
  gripY = 1.051,
  gripZ = -0.304
const paint = 0x25534f,
  highlight = 0x3c716b,
  black = 0x25272a,
  gum = 0x41332e
const steel = 0x989b98,
  chrome = 0xc3c3b8,
  wire = 0x65696a,
  brass = 0xbc9954
const lacquer = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: 0x454647,
  shininess: 48,
})
const trim = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: 0x292927,
  shininess: 29,
})
const axisX = new T.Vector3(1, 0, 0),
  down = new T.Vector3(0, -1, 0)
const V = (x, y, z) => new T.Vector3(x, y, z)

function pack(g, material = trim, cast = true) {
  const part = bake(g, cast)
  part.material = material
  return part
}
function spoke(g, c, x, y, z, r, l, n = 12) {
  const p = cyl(g, c, x, y, z, r, l, r, n)
  p.rotation.z = PI / 2
  return p
}
function loop(g, c, x, y, z, r, w, n = 48, t = 7) {
  const p = mesh(g, new T.TorusGeometry(r, w, t, n), c, x, y, z)
  p.rotation.y = PI / 2
  return p
}
function pipe(g, c, r, points, n = 14) {
  const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
  mesh(g, new T.TubeGeometry(path, n, r, r > 0.01 ? 9 : 5), c, 0, 0, 0)
}
// Keep the fine wires out of the shadow map and the environment probes.
function detail(parent, draw) {
  const close = group(parent)
  draw(close)
  const m = pack(close, trim, false)
  m.layers.set(1)
}
function wheel(parent, z, front) {
  const g = group(parent, 0, radius, z)
  g.name = front ? 'front wheel' : 'rear wheel'
  loop(g, 0x232425, 0, 0, 0, 0.312, 0.021, 56, 10)
  loop(g, steel, 0, 0, 0, 0.2915, 0.0096)
  spoke(g, wire, 0, 0, 0, front ? 0.021 : 0.032, 0.099)
  for (const s of sides) {
    loop(g, 0xb2aca0, s * 0.0181, 0, 0, 0.302, 0.0018, 48, 4)
    spoke(g, chrome, s * 0.032, 0, 0, 0.037, 0.008)
  }
  pack(g)
  detail(g, (p) => {
    // Alternate the flange and crossing direction of each laced spoke.
    for (let i = 0; i < 36; i++) {
      const a = (tau * i) / 36,
        b = a + (i % 4 < 2 ? 0.82 : -0.82)
      line(
        p,
        i % 3 ? steel : wire,
        [i % 2 ? 0.034 : -0.034, 0.031 * cos(b), 0.031 * sin(b)],
        [0, 0.286 * cos(a), 0.286 * sin(a)],
        0.00103,
        4,
      )
    }
    line(p, black, [0, 0.277, 0], [0, 0.251, 0], 0.0035)
    const k = front ? 1 : -1
    box(p, 0x463d2e, 0, -0.043, k * 0.216, 0.009, 0.071, 0.021).rotation.x =
      k * 0.19
    box(p, 0xe5941d, 0, -0.043, k * 0.216, 0.011, 0.065, 0.017).rotation.x =
      k * 0.19
  })
  return g
}
// Rolled edges and a concave underside on the mudguards.
function fender(g, z, a, b) {
  const section = [
    [-0.029, 0.342],
    [-0.03, 0.35],
    [-0.023, 0.357],
    [-0.009, 0.361],
    [0.009, 0.361],
    [0.023, 0.357],
    [0.03, 0.35],
    [0.029, 0.342],
    [0.026, 0.342],
    [0.024, 0.352],
    [0, 0.357],
    [-0.024, 0.352],
    [-0.026, 0.342],
  ]
  const pos = [],
    indices = [],
    n = section.length
  for (let j = 0; j <= 31; j++) {
    const t = a + ((b - a) * j) / 31
    for (let i = 0; i < n; i++) {
      const [x, r] = section[i]
      const k = j * n + i,
        l = j * n + ((i + 1) % n)
      pos.push(x, radius + r * cos(t), z + r * sin(t))
      if (j) indices.push(k - n, k, l - n, k, l, l - n)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g, geo, steel, 0, 0, 0)
  for (const s of sides) {
    for (const t of [b - 0.19, b - 0.74])
      line(
        g,
        steel,
        [s * 0.054, radius, z],
        [s * 0.027, radius + 0.352 * cos(t), z + 0.352 * sin(t)],
        0.0031,
      )
    spoke(g, wire, s * 0.057, radius, z, 0.016, 0.026, 6)
    spoke(g, chrome, s * 0.069, radius, z, 0.011, 0.006, 6)
  }
}
function saddle(g) {
  line(g, chrome, [0, 0.642, 0.184], [0, 0.736, 0.213], 0.014)
  for (const k of sides) {
    line(g, wire, [k * 0.018, 0.715, 0.204], [k * 0.044, 0.751, 0.268], 0.006)
    line(g, wire, [k * 0.018, 0.715, 0.204], [k * 0.023, 0.748, 0.111], 0.005)
    cyl(g, black, k * 0.046, 0.731, 0.279, 0.017, 0.034)
    for (let j = 0; j < 4; j++)
      cyl(g, steel, k * 0.046, 0.716 + j * 0.008, 0.278, 0.018, 0.003)
  }
  ball(g, 0x211e1c, 0, 0.748, 0.236, 0.106, 0.037, 0.106, true)
  ball(g, 0x473731, 0, 0.761, 0.232, 0.107, 0.028, 0.11, true)
  ball(g, 0x392c27, 0, 0.758, 0.138, 0.048, 0.024, 0.112, true)
}
function frame(g) {
  const bb = [0, crankY, crankZ]
  spoke(g, wire, ...bb, 0.037, 0.128)
  line(g, paint, bb, [0, 0.672, 0.193], 0.017, 11)
  pipe(g, paint, 0.024, [
    bb,
    [0, 0.294, -0.086],
    [0, 0.339, -0.179],
    [0, 0.514, -0.31],
    [0, 0.662, -0.43],
  ])
  pipe(g, highlight, 0.013, [
    [0, 0.433, 0.126],
    [0, 0.397, -0.117],
    [0, 0.426, -0.193],
    [0, 0.621, -0.329],
    [0, 0.751, -0.406],
  ])
  line(g, paint, [0, 0.613, -0.444], [0, 0.822, -0.384], 0.022, 12)
  for (const y of [0.625, 0.738, 0.804]) {
    const z = -0.444 + 0.287 * (y - 0.613)
    line(
      g,
      y === 0.738 ? brass : chrome,
      [0, y, z],
      [0, y + 0.013, z + 0.0037],
      0.0233,
      10,
    )
  }
  for (const k of sides) {
    line(
      g,
      paint,
      [k * 0.024, crankY, crankZ],
      [k * 0.051, radius, axle],
      0.011,
    )
    line(g, paint, [k * 0.012, 0.634, 0.181], [k * 0.051, radius, axle], 0.009)
    // Luggage platform, lower braces and sprung retaining clip.
    line(g, steel, [k * 0.058, radius, axle], [k * 0.063, 0.731, 0.685], 0.005)
    line(g, steel, [k * 0.057, radius, axle], [k * 0.063, 0.731, 0.482], 0.005)
    line(g, steel, [k * 0.024, 0.632, 0.19], [k * 0.056, 0.731, 0.355], 0.0045)
    for (const x of [0.024, 0.063])
      line(g, chrome, [k * x, 0.731, 0.355], [k * x, 0.731, 0.742], 0.0046)
    pipe(
      g,
      wire,
      0.0038,
      [
        [k * 0.048, 0.735, 0.655],
        [k * 0.045, 0.743, 0.514],
        [k * 0.046, 0.759, 0.45],
      ],
      5,
    )
  }
  for (const Z of [0.355, 0.503, 0.656, 0.742])
    spoke(g, steel, 0, 0.731, Z, 0.0046, 0.13, 6)
  spoke(g, wire, 0, 0.759, 0.45, 0.004, 0.093, 6)
  // Enclosed chaincase on the rider's right, with a thin contrasting edge.
  spoke(g, paint, 0.067, crankY, crankZ, 0.092, 0.027, 30)
  loop(g, steel, 0.082, crankY, crankZ, 0.082, 0.0023, 32, 4)
  spoke(g, paint, 0.067, radius, axle, 0.052, 0.026, 20)
  box(g, paint, 0.067, 0.324, 0.309, 0.025, 0.102, 0.46).rotation.x = -0.077
  line(g, brass, [0.081, 0.356, 0.121], [0.081, 0.375, 0.529], 0.0021)
  fender(g, axle, -1.33, 1.943)
  saddle(g)
  box(g, black, 0, 0.722, 0.747, 0.116, 0.059, 0.021)
  box(g, 0x9c1d16, 0, 0.724, 0.76, 0.103, 0.044, 0.009)
  for (let j = -4; j <= 4; j++)
    box(g, 0xc74325, j * 0.01, 0.723, 0.765, 0.003, 0.035, 0.002)
  ball(g, black, 0, 0.295, 0.897, 0.033, 0.035, 0.012, true)
  ball(g, 0xbd271f, 0, 0.295, 0.905, 0.026, 0.027, 0.01, true)
  pack(g, lacquer)
}
function basket(g) {
  // The wire carrier tapers towards its bolted floor. Keep its two heavy
  // rails and the canvas grocery bag visible when the finer wire drops out.
  const z = -0.659
  function point(x, t, u) {
    return [
      x * (0.164 + 0.04 * t),
      0.741 + 0.235 * t,
      z + u * (0.115 + 0.033 * t),
    ]
  }
  const ring = (p, t, w) => {
    for (const k of sides) {
      line(p, wire, point(-1, t, k), point(1, t, k), w, 5)
      line(p, wire, point(k, t, -1), point(k, t, 1), w, 5)
    }
  }
  ring(g, 0, 0.005)
  ring(g, 1, 0.005)
  box(g, 0x505658, 0, 0.737, z, 0.326, 0.009, 0.23)
  for (const s of sides) {
    for (const k of sides) line(g, wire, point(s, 0, k), point(s, 1, k), 0.0038)
    line(
      g,
      steel,
      [s * 0.061, radius, -axle],
      [s * 0.122, 0.735, -0.709],
      0.0057,
    )
    line(
      g,
      wire,
      [s * 0.053, 0.736, -0.553],
      [s * 0.042, 0.881, -0.524],
      0.0052,
    )
    line(g, wire, [s * 0.042, 0.881, -0.524], [0, 0.881, -0.383], 0.0052)
  }
  // A folded cotton bag with a summer leek and a bottle of barley tea.
  const bag = group(g, -0.02, 0.741, z)
  bag.rotation.y = -0.086
  cyl(bag, 0xb09f80, 0, 0.101, 0, 0.152, 0.199, 0.132, 13).scale.z *= 0.66
  cyl(bag, 0xd4c5a3, 0, 0.199, 0, 0.156, 0.025, 0.153, 13).scale.z *= 0.66
  cyl(bag, 0x675940, 0, 0.212, 0, 0.147, 0.003, 0.147, 13).scale.z *= 0.63
  for (const s of sides) {
    pipe(
      bag,
      0xbaa987,
      0.009,
      [
        [-0.064, 0.185, s * 0.092],
        [-0.069, 0.272, s * 0.058],
        [0.006, 0.293, s * 0.021],
        [0.06, 0.254, s * 0.076],
        [0.068, 0.186, s * 0.092],
      ],
      10,
    )
    line(
      bag,
      0x7a664a,
      [s * 0.071, 0.012, -0.078],
      [s * 0.064, 0.2, -0.09],
      0.006,
    )
  }
  cyl(bag, 0x774920, -0.074, 0.222, -0.031, 0.034, 0.07)
  cyl(bag, 0x986c2a, -0.074, 0.263, -0.031, 0.017, 0.022, 0.034)
  cyl(bag, 0x4d613d, -0.074, 0.281, -0.031, 0.017, 0.016)
  for (let i = 0; i < 4; i++) {
    const top = [
      0.15 + 0.018 * i,
      0.337 + 0.032 * sin(i * 2),
      0.035 * i - 0.054,
    ]
    const p = [0.08, 0.201, 0.034 * i - 0.047],
      q = p.map((a, j) => 0.55 * a + 0.45 * top[j])
    line(bag, 0x99a360, p, q, 0.012)
    line(bag, i % 2 ? 0x496431 : 0x58713a, q, top, 0.011)
  }
  detail(g, (p) => {
    for (let j = 1; j < 10; j++) ring(p, j / 10, 0.00128)
    for (const s of sides) {
      for (let i = 1; i < 18; i++) {
        const t = (2 * i) / 18 - 1
        line(p, wire, point(t, 0, s), point(t, 1, s), 0.00133, 4)
      }
      for (let i = 1; i < 13; i++) {
        const t = (2 * i) / 13 - 1
        line(p, wire, point(s, 0, t), point(s, 1, t), 0.00133, 4)
      }
    }
  })
}
function front(g) {
  fender(g, -axle, -0.753, 1.788)
  for (const s of sides) {
    pipe(g, paint, 0.012, [
      [s * 0.049, radius, -axle],
      [s * 0.045, 0.421, -0.49],
      [s * 0.04, 0.587, -0.455],
      [s * 0.027, 0.618, -0.446],
      [0, 0.63, -0.44],
    ])
    box(g, black, s * 0.019, 0.602, -0.559, 0.012, 0.025, 0.043)
    pipe(
      g,
      steel,
      0.005,
      [
        [s * 0.021, 0.602, -0.559],
        [s * 0.043, 0.652, -0.551],
        [s * 0.019, 0.708, -0.498],
        [0, 0.703, -0.445],
      ],
      8,
    )
  }
  line(g, chrome, [0, 0.812, -0.387], [0, 0.951, -0.345], 0.0125, 12)
  line(g, wire, [0, 0.944, -0.349], [0, 0.964, -0.431], 0.014, 10)
  spoke(g, steel, 0, 0.966, -0.431, 0.021, 0.057)
  for (const s of sides) {
    pipe(
      g,
      chrome,
      0.011,
      [
        [0, 0.966, -0.431],
        [s * 0.098, 0.966, -0.431],
        [s * 0.146, 1.032, -0.399],
        [s * 0.173, gripY, -0.318],
        [s * 0.281, gripY, gripZ],
      ],
      13,
    )
    spoke(g, gum, s * grip, gripY, gripZ, 0.0158, 0.121)
    for (const d of [-0.059, 0.059])
      spoke(g, steel, s * (grip + d), gripY, gripZ, 0.0168, 0.005)
    box(g, black, s * 0.169, gripY - 0.014, gripZ, 0.02, 0.021, 0.036)
    line(g, steel, [s * 0.17, 1.036, -0.311], [s * 0.171, 1.029, -0.361], 0.006)
    line(g, steel, [s * 0.17, 1.029, -0.361], [s * 0.258, 1.018, -0.36], 0.005)
    pipe(g, black, 0.0024, [
      [s * 0.164, 1.034, -0.35],
      [s * 0.114, 0.994, -0.477],
      [s * 0.043, 0.881, -0.464],
      [s * 0.035, 0.741, -0.413],
      [s * 0.029, 0.695, -0.493],
    ])
    // Fingers curl around the grip. Their bases tuck into the textured
    // palms of the two-bone arms, in the same moving steering coordinates.
    const hand = group(g, s * grip, gripY, gripZ)
    ball(hand, 0xbf9379, 0, 0.016, 0.006, 0.039, 0.021, 0.035, true)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.016
      ball(
        hand,
        0xbf8d70,
        x,
        0.004,
        -0.017,
        0.009,
        0.023,
        0.012,
        true,
      ).rotation.x = 0.23
    }
    ball(
      hand,
      0xac7558,
      -s * 0.032,
      -0.002,
      0.014,
      0.012,
      0.022,
      0.015,
      true,
    ).rotation.z = -0.45 * s
  }
  cyl(g, black, -0.141, 1.058, -0.363, 0.021, 0.014)
  ball(g, chrome, -0.141, 1.069, -0.363, 0.023, 0.017, 0.023, true)
  // Axle dynamo and front lamp below the basket.
  line(g, wire, [-0.051, 0.422, -0.49], [-0.053, 0.58, -0.638], 0.0033)
  ball(g, wire, -0.055, 0.581, -0.674, 0.048, 0.044, 0.064, true)
  ball(g, chrome, -0.055, 0.581, -0.715, 0.044, 0.042, 0.033, true)
  ball(g, 0xd9dacb, -0.055, 0.581, -0.724, 0.038, 0.036, 0.029, true)
  basket(g)
  pack(g, lacquer)
}
function crank(g) {
  for (const s of sides) {
    line(g, chrome, [s * 0.097, 0, 0], [s * 0.099, s * arm, 0], 0.012)
    spoke(g, steel, s * 0.102, s * arm, 0, 0.008, 0.051)
    spoke(g, black, s * 0.103, 0, 0, 0.016, 0.023)
    spoke(g, chrome, s * 0.114, 0, 0, 0.012, 0.007, 6)
  }
  spoke(g, wire, 0, 0, 0, 0.014, 0.198)
  pack(g, lacquer)
}
function pedal(g) {
  box(g, black, 0, 0, 0, 0.098, 0.018, 0.077)
  for (const s of sides) {
    box(g, 0xcc811b, 0, 0, s * 0.039, 0.072, 0.011, 0.003)
    for (let j = -2; j <= 2; j++)
      box(g, wire, 0, s * 0.009, j * 0.016, 0.092, 0.005, 0.003)
  }
  pack(g)
}
// Beyond thirty metres a spoke is only a few hundredths of a pixel. Use
// one draw per half of the bike, retaining both steering and the full pose.
function distant() {
  const g = new T.Group()
  const bb = [0, crankY, crankZ]
  line(g, paint, bb, [0, 0.747, 0.215], 0.023, 5)
  line(g, paint, bb, [0, 0.691, -0.422], 0.026, 5)
  line(g, paint, bb, [0, radius, axle], 0.027, 5)
  line(g, paint, [0, 0.652, 0.181], [0, radius, axle], 0.014, 5)
  ball(g, black, 0, 0.753, 0.206, 0.104, 0.032, 0.136)
  box(g, wire, 0, 0.733, 0.543, 0.126, 0.012, 0.39)
  box(g, 0xaf2521, 0, 0.721, 0.753, 0.109, 0.052, 0.01)
  line(g, wire, [0, radius, axle], [0, 0.73, 0.658], 0.008, 4)
  const fork = group(g, 0, 0, headset),
    bars = group(fork, 0, 0, -headset)
  line(bars, paint, [0, radius, -axle], [0, 0.842, -0.382], 0.021, 5)
  line(bars, steel, [0, 0.842, -0.382], [0, gripY, gripZ], 0.016, 5)
  spoke(bars, wire, 0, gripY, gripZ, 0.016, 0.577, 5)
  box(bars, 0x96866d, 0, 0.845, -0.652, 0.367, 0.221, 0.26)
  box(bars, wire, 0, 0.953, -0.652, 0.387, 0.022, 0.275)
  line(bars, wire, [0, 0.841, -0.388], [0, 0.85, -0.562], 0.008, 4)
  line(bars, 0x4e6a35, [0.069, 0.913, -0.652], [0.153, 1.084, -0.648], 0.021, 4)
  line(bars, 0x4b6232, [0.088, 0.913, -0.702], [0.169, 1.061, -0.716], 0.014, 4)
  line(bars, wire, [0, radius, -axle], [0, 0.737, -0.701], 0.009, 4)
  for (const [parent, z] of [
    [bars, -axle],
    [g, axle],
  ]) {
    loop(parent, black, 0, radius, z, 0.312, 0.021, 24, 5)
    spoke(parent, wire, 0, radius, z, 0.036, 0.13, 6)
    for (let i = 0; i < 6; i++) {
      const x = 0.298 * cos((i * PI) / 6),
        y = 0.298 * sin((i * PI) / 6)
      line(
        parent,
        steel,
        [0, radius + x, z + y],
        [0, radius - x, z - y],
        0.0016,
        3,
      )
    }
    pack(parent, trim, false)
  }
  return { g, fork }
}
// The vents are real gaps between curved shell sections. Each groove opens at
// the brow, closes over a cross-piece and opens again over the crown and nape.
function helmetShell(head) {
  const ribs = [-PI / 2, -0.947, -0.538, -0.174, 0.174, 0.538, 0.947, PI / 2]
  const openings = [
    [0, 0],
    [0.14, 0],
    [0.24, 0.54],
    [0.39, 0.91],
    [0.57, 1],
    [0.796, 0.46],
    [0.907, 0],
    [1.106, 0],
    [1.264, 0.84],
    [1.58, 1],
    [1.867, 0.82],
    [2.036, 0],
    [2.207, 0],
    [2.388, 0.93],
    [2.618, 1],
    [2.857, 0.75],
    [2.98, 0],
    [PI, 0],
  ]
  const edge = [
    [0, -1.98],
    [0.086, -0.14],
    [0.31, 0.29],
    [0.64, 0.38],
    [0.92, -0.14],
    [1, -1.98],
  ]
  for (let i = 0; i < ribs.length - 1; i++) {
    const position = [],
      index = [],
      n = edge.length
    for (const [t, gap] of openings) {
      const s = sin(t),
        c = cos(t)
      function boundary(a, sign) {
        if (Math.abs(a) > 1.5) return a
        const width = 0.049 + 0.008 * Math.abs(a)
        return a + 0.067 * sin(3 * a) * s + sign * gap * width
      }
      const l = boundary(ribs[i], 1),
        r = boundary(ribs[i + 1], -1)
      for (const [u, depth] of edge) {
        const raise = depth < 0 ? depth * (0.217 + 0.783 * gap) : depth
        const angle = l + (r - l) * u,
          v = cos(angle)
        const k = position.length / 3
        position.push(
          (25.47 + raise) * sin(angle),
          35.76 + v * ((22.9 + raise) * s + 0.813 * c),
          1.34 - (31.1 + raise) * v * c,
        )
        if (k >= n && u > 0)
          index.push(k - n - 1, k - 1, k - n, k - 1, k, k - n)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    mesh(head, geo, Math.abs(i - 3) === 3 ? 0xaba18e : 0xbeb4a0, 0, 0, 0)
  }
}
function chinstrap(head) {
  // A flat length of webbing, curving down the cheek and under the jaw.
  // Flatten along the local outward normal so the bend keeps its width.
  function strap(points, segments) {
    const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    const geo = new T.TubeGeometry(path, segments, 1.34, 8)
    const { position: p, normal: n } = geo.attributes
    const out = V(),
      dir = V()
    for (let i = 0; i < p.count; i++) {
      const t = geo.tangents[Math.floor(i / 9)]
      out.set(t.y, -t.x, 0).normalize()
      const d = -0.94 * dir.fromBufferAttribute(n, i).dot(out)
      p.setXYZ(i, p.getX(i) + d * out.x, p.getY(i) + d * out.y, p.getZ(i))
    }
    geo.computeVertexNormals()
    mesh(head, geo, 0x34302c, 0, 0, 0)
  }
  const jaw = []
  for (const s of sides) {
    const clasp = [s * 15.8, 12.5, -2.9]
    strap(
      [
        [s * 23.3, 34, -7.4],
        [s * 20.9, 25.2, -6.8],
        [s * 18, 17.5, -5.6],
        clasp,
      ],
      10,
    )
    strap(
      [[s * 22.2, 34, 12.3], [s * 20.2, 23, 9.8], [s * 18.6, 16.7, 5.7], clasp],
      12,
    )
    box(head, 0x292625, ...clasp, 1.8, 3.1, 4.1).rotation.z = -s * 0.45
    spoke(head, 0x8b8073, s * 16.73, 12.2, -2.9, 0.46, 0.43, 8)
    const half = [
      clasp,
      [s * 14.3, 9.8, -6.5],
      [s * 11.9, 7.1, -10.5],
      [s * 8.7, 4, -13.9],
      [s * 5.1, 2.49, -16.1],
    ]
    if (s < 0) jaw.push(...half, [0, 1.62, -17.4])
    else jaw.push(...half.reverse())
  }
  strap(jaw, 30)
}
function helmet(pivot) {
  // Seat the head just ahead of the shoulders. The pivot sits inside
  // the neck, so nodding and glancing to the side keep the nape joined.
  pivot.position.set(0, 133, -7.6)
  pivot.scale.setScalar(1.028)
  const level = new T.LOD(),
    head = new T.Group(),
    small = new T.Group()
  pivot.add(level)
  level.addLevel(head, 0)
  level.addLevel(small, 18, 0.085)
  mesh(
    small,
    new T.SphereGeometry(1, 12, 6, 0, tau, 0, 1.71),
    0xb2a791,
    0,
    36,
    1,
    25,
    23,
    31,
  )
  mesh(small, new T.SphereGeometry(1, 10, 7), 0x231f1d, 0, 15, 22, 10, 9, 9)
  ball(small, 0x80705b, 0, 34, -24, 22, 1.7, 14)
  pack(small)
  const bun = pivot.children.find((o) => o.isMesh && o.material.map)
  if (bun) {
    bun.position.set(0, 15.4, 21.6)
    bun.rotation.x = -0.32
    head.add(bun)
  }
  mesh(
    head,
    new T.SphereGeometry(1, 24, 10, 0, tau, 0, 1.76),
    0x332f2a,
    0,
    36,
    1,
    24.4,
    21.4,
    29.4,
  )
  helmetShell(head)
  cyl(head, black, 0, 34.2, 1, 25.13, 3.14, 24.3, 28).scale.z *= 1.19
  cyl(head, 0x97866d, 0, 35.83, 1, 25.42, 1.97, 25.18, 28).scale.z *= 1.214
  mesh(
    head,
    new T.TorusGeometry(1, 0.026, 5, 32),
    0x51493d,
    0,
    34.73,
    1,
    25.24,
    30.57,
    24,
  ).rotation.x = -PI / 2
  const visor = new T.SphereGeometry(1, 32, 10)
  mesh(head, visor, 0x4b4438, 0, 33.4, -23.7, 22.2, 1.23, 14.3).rotation.x =
    -0.108
  mesh(head, visor, 0xb09a76, 0, 34.59, -24.2, 21.9, 1.61, 13.8).rotation.x =
    -0.115
  box(head, 0xe3d8b6, 0, 36.03, -29.74, 6, 1.29, 1.05)
  for (const s of sides) {
    ball(head, 0x746451, s * 25.16, 35.75, 1, 0.68, 1.44, 1.44)
  }
  chinstrap(head)
  mesh(head, visor, 0x985734, 0, 36, 32.28, 6, 1.88, 1.03)
  pack(head)
}

// A seated rider exposes the undersides of the sleeves and the knees, which
// normally overlap when standing. Refit only this actor's own joint meshes.
function tailor({ trunk, arms, elbows, legs, knees }) {
  function part(g) {
    return g.children.find((o) => o.isMesh && o.material.map)
  }
  function project(g, base, fit) {
    const geo = part(g).geometry,
      { position: p, uv } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        y = base - p.getY(i)
      const back = i >= p.count / 2
      const [u, v, dy = y, w = 1, d = z * w] = fit(
        y,
        x,
        z,
        back,
        uv.getX(i) * 920 - 575,
      )
      uv.setXY(i, (575 + u) / 920, 1 - v / 400)
      p.setXYZ(i, x * w, base - dy, d)
    }
  }
  // Under the bent fabric, a rounded end covers the join even when the
  // pedal is at the top of its travel. Share the neighbouring denim or skin.
  function joint(g, y, w, h, d, u, v) {
    const m = part(g),
      cap = new T.SphereGeometry(1, 12, 8)
    const { position: p, uv } = cap.attributes
    for (let j = 0; j < p.count; j++)
      uv.setXY(
        j,
        (575 + u + min(17, w * 0.54) * p.getX(j)) / 920,
        1 - (v - h * 0.45 * p.getY(j)) / 400,
      )
    cap.scale(w, h, d).translate(0, y, 0)
    m.geometry = mergeGeometries([m.geometry, cap])
  }
  project(trunk, 208, (y, x, z, back, u) => {
    if (y <= 78) return [u * 0.78, 67 + 0.52 * max(0, y - 60)]
    if (y <= 89) {
      const nape = back ? T.MathUtils.smoothstep(z, -1.5, 10) : 0
      return [u * 0.84, y + nape * (4 - 0.25 * (y - 81))]
    }
    if (y > 181) return [u * 0.842, 193, 190 + (y - 203) * 0.18, 1.085]
    return [u * 0.847, y]
  })
  joint(trunk, 4, 42, 24, 26.7, 21, 225)
  // The world shadow map resolves centimetres. Retain soft occlusion
  // under the jaw on the rider alone, including in open shade.
  const body = part(trunk)
  const { position: p } = body.geometry.attributes
  const shade = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const falloff = T.MathUtils.smoothstep(p.getY(i), 122, 142)
    const occlusion = 0.54 * falloff
    shade.setXYZ(i, 1 - occlusion * 0.9, 1 - occlusion, 1 - occlusion)
  }
  body.geometry.setAttribute('color', shade)
  body.material = body.material.clone()
  body.material.vertexColors = true
  for (let i = 0; i < 2; i++) {
    const s = sides[i]
    project(arms[i], 106, (y, x, z) => {
      const sleeve = y <= 130
      const v = sleeve ? 93 + (y - 90) * 0.655 : y === 134 ? 129 : 148
      const u = sleeve ? 34 + 0.36 * (v - 93) : 43 + 0.406 * (v - 129)
      return [s * u - 1 + x * (sleeve ? 0.48 : 0.62), v, y === 157 ? 163 : y]
    })
    project(elbows[i], 163, (y, x, z) => {
      const v = 147 + 0.632 * (y - 147)
      const u = 51 + 0.552 * (v - 147)
      const t = max(0, y - 163),
        f = T.MathUtils.smoothstep(t, 39, 65)
      return [
        s * u - 1 + x * 0.46,
        v,
        y === 147 ? 156 : y + 0.27 * min(t, 39) * (1 - f),
        y === 147 ? 0.48 : 1 - 0.46 * f,
      ]
    })
    joint(arms[i], -57, 9.33, 10.25, 10.4, 51 * s - 1, 147)
    project(legs[i], 206, (y, x) => {
      const v = max(209, y)
      return [
        s * (20 + 0.086 * (v - 209)) + x * 0.655,
        v,
        y,
        y === 188 ? 0.61 : y === 302 ? 0.72 : 1,
      ]
    })
    joint(legs[i], -87, 17.7, 19.7, 20.2, 27 * s, 296)
    joint(legs[i], 0, 21.7, 23.4, 25, 21 * s, 224)
    project(knees[i], 293, (y, x) => [
      s * 29 + x * 0.58,
      min(365, y),
      y,
      y === 282 ? 0.535 : 1,
    ])
  }
}

function footwear(shoe) {
  const m = shoe.children.find((o) => o.isMesh)
  const { position: p, color } = m.geometry.attributes
  const sole = new T.Color(0x514a43),
    upper = new T.Color(0x37383b)
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const c = y < -1 ? sole : upper
    color.setXYZ(i, c.r, c.g, c.b)
    if (y < -8) p.setY(i, -8)
  }
  const laces = new T.Group()
  for (let i = 0; i < 3; i++) {
    const y = 29 - i * 4,
      z = -19 - i * 6
    line(laces, 0x918574, [-11, y, z], [11, y, z], 1.29, 5)
  }
  m.geometry = mergeGeometries([m.geometry, bake(laces).geometry])
}

// The actor's joints are in character-sheet units. Solve in bicycle-local
// metres, then undo the parent's absolute rotation at each joint. The pole
// selects the human bend (knee forward, elbow down and slightly out).
function limb(top, bottom, length, reach, pole) {
  const ray = V(),
    bend = V(),
    second = V()
  const upper = new T.Quaternion(),
    lower = new T.Quaternion(),
    inverse = new T.Quaternion()
  return (root, target, orientation, end, endOrientation) => {
    ray.subVectors(target, root)
    const span = ray.length()
    ray.multiplyScalar(1 / max(0.0001, span))
    const along = min(
      length,
      (length * length - reach * reach + span * span) / (2 * span),
    )
    const offset = sqrt(max(0, length * length - along * along))
    bend
      .copy(pole)
      .addScaledVector(ray, -ray.dot(pole))
      .normalize()
      .multiplyScalar(offset)
      .addScaledVector(ray, along)
    second.subVectors(target, root).sub(bend).normalize()
    upper.setFromUnitVectors(down, bend.normalize())
    lower.setFromUnitVectors(down, second)
    top.quaternion.copy(upper)
    if (orientation)
      top.quaternion.premultiply(inverse.copy(orientation).invert())
    bottom.quaternion.copy(inverse.copy(upper).invert()).multiply(lower)
    if (end)
      end.quaternion.copy(inverse.copy(lower).invert()).multiply(endOrientation)
  }
}
function cyclist(g) {
  const rider = person(0, 0, undefined, 'woman', true)
  const { g: actor, pivot, trunk, head, legs, knees, arms, elbows } = rider
  g.add(actor)
  for (const child of [...actor.children])
    if (child !== pivot) child.removeFromParent()
  actor.position.set(0, 0, 0)
  const scale = pivot.scale.x,
    leg = [],
    reach = [],
    feet = []
  tailor(rider)
  helmet(head)
  for (let i = 0; i < 2; i++) {
    const s = sides[i]
    const shoe = knees[i].children.find((p) => p.isGroup)
    shoe.scale.setScalar(0.612)
    footwear(shoe)
    shoe.name = 'shoe ' + s
    feet.push(shoe)
    leg.push(
      limb(
        legs[i],
        knees[i],
        -knees[i].position.y * scale,
        -shoe.position.y * scale,
        V(0.119 * s, 0, -1),
      ),
    )
    arms[i].children.find((o) => o.isMesh).scale.y = 66 / 57
    elbows[i].position.y = -66
    elbows[i].name = 'elbow ' + s
    reach.push(
      limb(
        arms[i],
        elbows[i],
        66 * scale,
        65 * scale,
        V(0.34 * s, -0.74, 0.91),
      ),
    )
  }
  const root = V(),
    target = V(),
    toe = V(),
    orient = new T.Quaternion()
  const pose = (t, phase, drive, stop, braking, steer, pedals) => {
    const pulse = drive * sin(phase)
    pivot.position.set(
      0.007 * pulse - 0.043 * stop,
      0.862 +
        0.0027 * drive * cos(2 * phase) -
        0.099 * stop -
        legs[0].position.y * scale,
      0.222 - 0.203 * stop,
    )
    // Sit up under braking on the straight. In a tight turn the outside
    // shoulder has to stay forward to keep its hand on the brake lever.
    const upright =
      braking * (1 - T.MathUtils.smoothstep(Math.abs(steer), 0.12, 0.515))
    trunk.rotation.set(
      -0.222 - 0.082 * drive + 0.009 * sin(1.83 * t) + 0.051 * upright,
      0.87 * steer + 0.023 * pulse,
      0.019 * pulse - 0.083 * steer + 0.032 * stop,
      'YXZ',
    )
    head.rotation.set(
      -trunk.rotation.x - 0.052 + 0.015 * sin(t * 1.27),
      0.46 * steer + 0.049 * sin(0.81 * t) + 0.168 * braking,
      -0.43 * trunk.rotation.z,
      'YXZ',
    )
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        p = pedals[i]
      root.copy(legs[i].position).multiplyScalar(scale).add(pivot.position)
      orient.copy(p.quaternion)
      // The centre of pressure is under the ball of the shoe, not its heel.
      toe.set(0, 0.0115 + 7.84 * 0.612 * scale, 0.059).applyQuaternion(orient)
      target.copy(p.position).add(toe)
      if (i === 0 && stop > 0) {
        const swing = sin(stop * PI)
        target.lerp(toe.set(-0.295, 8 * 0.612 * scale, 0.111), stop)
        target.x -= 0.106 * swing
        target.y += 0.045 * swing
        orient.setFromAxisAngle(axisX, p.rotation.x * (1 - stop))
      }
      leg[i](root, target, null, feet[i], orient)
      root
        .copy(arms[i].position)
        .applyQuaternion(trunk.quaternion)
        .add(trunk.position)
        .multiplyScalar(scale)
        .add(pivot.position)
      const x = s * grip,
        z = gripZ + 0.009 - headset
      target.set(
        x * cos(steer) + z * sin(steer),
        gripY + 0.014,
        headset + z * cos(steer) - x * sin(steer),
      )
      reach[i](root, target, trunk.quaternion)
    }
  }
  return Object.assign(pose, { head })
}
export function bicycle() {
  const g = group(scene)
  g.name = 'Imari bicycle'
  const level = new T.LOD(),
    bike = new T.Group(),
    far = distant()
  g.add(level)
  level.addLevel(bike, 0)
  level.addLevel(far.g, 30, 0.088)
  frame(bike)
  const fork = group(bike, 0, 0, headset)
  fork.name = 'steering'
  const bars = group(fork, 0, 0, -headset)
  front(bars)
  const rear = wheel(bike, axle, false),
    lead = wheel(bars, -axle, true)
  const axleDrive = group(bike, 0, crankY, crankZ)
  crank(axleDrive)
  const pedals = sides.map((s) => {
    const p = group(bike, s * 0.151, crankY, crankZ)
    p.name = 'pedal ' + s
    pedal(p)
    return p
  })
  for (const [parent, z] of [
    [bike, axle],
    [bars, -axle],
  ]) {
    const pad = shadow(parent, 0.176, 0.307, 0, z)
    pad.position.y = 0.016
    pad.layers.set(1)
  }
  const pose = cyclist(g)
  let phase = 1.17,
    roll = 0,
    t = 0,
    stop = 1,
    drive = 0,
    braking = 0,
    first = true
  function ride(dt, distance, speed, brake, steer) {
    t += dt
    const steering = T.MathUtils.clamp(steer, -0.62, 0.62)
    const standing = 1 - T.MathUtils.smoothstep(speed, 0.08, 0.72)
    const pedalling = brake
      ? 0
      : (1 - standing) * (1 - T.MathUtils.smoothstep(speed, 5.2, 6.9))
    const approach = first ? 1 : 1 - Math.exp(-dt * 12)
    drive += (pedalling - drive) * approach
    braking += (Number(brake) - braking) * approach
    stop += (standing - stop) * approach
    // The freewheel allows coasting. The crank turns once in just over two
    // turns of the wheel and its two pedals remain exactly half a turn apart.
    roll = (roll - distance / radius) % tau
    phase = (phase + (distance / (radius * 2.053)) * drive) % tau
    // When the right heel is high behind the crank, backpedal a little
    // as the left foot goes down. This releases the deeply folded knee.
    if (stop > 0.22 && phase > PI)
      phase -= max(0, phase - 3.925) * stop * stop * approach * 0.562
    rear.rotation.x = lead.rotation.x = roll
    far.fork.rotation.y = fork.rotation.y = steering
    axleDrive.rotation.x = -phase
    for (let i = 0; i < 2; i++) {
      const k = sides[i],
        p = pedals[i]
      p.position.y = crankY + k * arm * cos(phase)
      p.position.z = crankZ - k * arm * sin(phase)
      p.rotation.x = -0.053 + k * (0.114 * cos(phase) - 0.074 * sin(phase))
    }
    pose(t, phase, drive, stop, braking, steering, pedals)
    first = false
  }
  ride(0, 0, 0, false, 0)
  first = true
  return { g, ride, head: pose.head }
}

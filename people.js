import {
  T,
  pi,
  box,
  group,
  place,
  mesh,
  ball,
  cyl,
  line,
  bake,
  shadow,
  photo,
  sign,
} from './engine.js'
const black = 0x282623
const haru = photo('haru'),
  locals = photo('people')
// A ring is described by its height from the crown, half width, depth,
// longitudinal offset and photo coordinates. Project each half separately,
// joining their normals so that the profile is smooth at the UV seam.
function section(parent, mat, H, W, base, rows, project, detail = 16) {
  const vertices = [],
    indices = [],
    uv = []
  for (let side = 0; side < 2; side++) {
    let start = vertices.length / 3
    for (let i = 0; i < rows.length; i++) {
      let [y, w, d, z = 0, x = 0] = rows[i]
      for (let j = 0; j <= detail; j++) {
        let theta = (j / detail - 0.5 + side) * pi,
          s = Math.sin(theta),
          c = Math.cos(theta)
        let [tx, ty, offset = 0] = project(y, s, c, side, rows[i])
        vertices.push(x + w * s, base - y, z - d * c - offset)
        uv.push(tx / W, 1 - ty / H)
        let k = start + i * (detail + 1) + j
        if (i && j)
          indices.push(
            k - detail - 2,
            k - detail - 1,
            k - 1,
            k - detail - 1,
            k,
            k - 1,
          )
      }
    }
  }
  let a = new T.BufferGeometry()
  a.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  a.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  a.setIndex(indices)
  a.computeVertexNormals()
  let n = a.getAttribute('normal'),
    v = new T.Vector3(),
    m = rows.length * (detail + 1)
  for (let i = 0; i < m; i += detail + 1)
    for (let j of [0, detail]) {
      let l = i + j,
        r = m + i + detail - j
      v.fromBufferAttribute(n, l)
        .add(new T.Vector3().fromBufferAttribute(n, r))
        .normalize()
      n.setXYZ(l, ...v)
      n.setXYZ(r, ...v)
    }
  return mesh(parent, a, mat, 0, 0, 0)
}
function grandmother(p) {
  let build = (g, b, rows, fn, det) =>
    section(g, haru, 676, 740, b, rows, fn, det)
  let trunk = group(p, 0, 361, 0),
    head = group(trunk, 0, 200, -18)
  function main(y, s, c, side, [, w, , , , u = w]) {
    let protrude =
      !side && y < 100
        ? Math.pow(Math.max(0, c), 16) *
          Math.max(0, 1 - Math.abs(y - 63) / 13) *
          11
        : 0
    return [(side ? 553 : 187) + (side ? 1 : -1) * s * u * 0.94, y, protrude]
  }
  build(
    head,
    113,
    [
      [1, 1, 1],
      [5, 19, 22],
      [13, 30, 34],
      [27, 37, 42],
      [41, 39, 44],
      [50, 38, 45],
      [58, 37, 44, -2],
      [64, 36, 44, -4],
      [70, 34, 42, -5],
      [79, 31, 37, -6],
      [89, 25, 29, -11],
      [98, 17, 19, -15],
      [102, 1, 1, -14],
    ],
    main,
    24,
  )
  ball(head, 0x77736a, 0, 62, 45, 22, 21, 19, true)
  for (let i = -3; i <= 3; i++)
    ball(
      head,
      i % 2 ? 0x837f77 : 0x6e695e,
      i * 4.2,
      64,
      57,
      6.5,
      15,
      8,
      true,
    ).rotation.z = -0.4
  build(
    trunk,
    313,
    [
      [80, 23, 26, -18],
      [102, 26, 27, -17],
      [115, 55, 35, -14],
      [125, 71, 39, -11],
      [139, 76, 42, -9],
      [164, 71, 47, -7],
      [196, 64, 49, -6],
      [219, 63, 48, -3],
      [243, 61, 45, -1],
      [260, 67, 49],
      [280, 73, 54],
      [309, 79, 57],
      [342, 83, 55],
      [365, 82, 50],
    ],
    main,
  )
  // The loose front panel of the apron is open behind the knees.
  let apron = build(
    trunk,
    313,
    [
      [322, 80, 59, 0],
      [366, 85, 55, -5],
      [410, 90, 50, -10],
      [450, 92, 47, -13],
      [479, 95, 46, -16],
    ],
    main,
  )
  apron.geometry.setDrawRange(0, apron.geometry.index.count / 2)
  let arms = [],
    legs = [],
    knees = [],
    elbows = []
  for (let k of [-1, 1]) {
    let arm = group(trunk, k * 73, 166, -6),
      elbow = group(arm, 0, -110, 0)
    arms.push(arm)
    elbows.push(elbow)
    const armUV = (y, s, c, back, row) => {
      let dy = y > 240 ? (y - 240) * 0.97 + 240 : y
      let xc = dy < 233 ? 62 + (dy - 135) * 0.43 : 104 + (dy - 233) * 0.345
      if (dy > 321) xc = 134 + (dy - 321) * 0.38
      return [
        (back ? 553 : 186) + (back ? 1 : -1) * (k * xc + s * row[1] * 0.74),
        dy,
      ]
    }
    build(
      arm,
      147,
      [
        [123, 5, 8],
        [135, 19, 25],
        [153, 25, 29],
        [182, 24, 27],
        [220, 22, 24],
        [230, 27, 28],
        [242, 26, 27],
        [248, 19, 22],
        [264, 17, 20],
      ],
      armUV,
      10,
    )
    build(
      elbow,
      257,
      [
        [242, 15, 18],
        [264, 17, 19],
        [281, 16, 17],
        [306, 12, 14],
        [332, 10, 11],
        [342, 12, 16],
        [357, 11, 18],
        [372, 7, 15, -1],
        [389, 4, 9, -3],
        [393, 1, 2, -4],
      ],
      armUV,
      10,
    )
    let leg = group(p, k * 40, 323, 0),
      knee = group(leg, 0, -150, 0)
    legs.push(leg)
    knees.push(knee)
    function trousers(y, s, c, side, row) {
      let u = Math.max(0, (y - 400) * 0.077) + 47
      return [
        553 + k * u + s * Math.min(34, row[1] * 0.82),
        Math.max(349, Math.min(620, y)),
      ]
    }
    build(
      leg,
      351,
      [
        [321, 32, 39],
        [353, 42, 51],
        [386, 41, 47],
        [424, 39, 42],
        [469, 37, 39],
        [495, 35, 34],
        [511, 31, 33],
        [521, 19, 23],
      ],
      trousers,
      12,
    )
    build(
      knee,
      501,
      [
        [480, 26, 28],
        [504, 35, 35],
        [527, 36, 40, 4],
        [566, 35, 37, 6],
        [599, 34, 34, 6],
        [611, 28, 27, 5],
        [621, 20, 23, 5],
        [642, 18, 21, 4],
      ],
      trousers,
      12,
    )
    shoe(knee, 151, 1, k)
  }
  return { arms, legs, knees, elbows, head, trunk }
}
function shoe(parent, y, f, k) {
  let g = group(parent, 0, -y, 0)
  g.scale.setScalar(f)
  g.rotation.y = -k * 0.07
  ball(g, 0x242222, 0, 6, -15, 23, 15, 47, true)
  ball(g, 0x33302c, 0, 16, -1, 21, 22, 33, true)
  ball(g, 0x171718, 0, -2, -14, 24, 6, 49, true)
  bake(g)
}
function villager(p, index) {
  let [center, shoulder, waist, cap] = [
    [123, 67, 42, 7],
    [346, 66, 45, 6],
    [575, 81, 37, 11],
    [801, 69, 40, 5],
  ][index]
  let build = (g, b, rows, fn, n = 12) =>
    section(g, locals, 400, 920, b, rows, fn, n)
  let trunk = group(p, 0, 187, 0),
    head = group(trunk, 0, 145, -4)
  const skin = (y, s, c, back, row) => {
    let ty = y
    if (back && y < 62) ty = (index === 1 ? 17 : cap + 7) + s * 2
    return [
      center + (back ? 1 : -1) * s * row[1] * 0.86,
      ty,
      !back && y < 65
        ? Math.max(0, 1 - Math.abs(y - 42) / 7) * Math.pow(c, 12) * 6
        : 0,
    ]
  }
  build(
    head,
    63,
    [
      [cap, 1, 1],
      [cap + 4, 13, 16],
      [cap + 10, 19, 20],
      [cap + 18, 20, 24],
      [36, 19, 23],
      [42, 18, 24],
      [50, 17, 22],
      [57, 14, 17, -3],
      [63, 9, 12, -6],
      [67, 4, 7, -6],
    ],
    skin,
    20,
  )
  if (index === 1) {
    cyl(head, 0x192032, 0, 46, 0, 25, 12, 21)
    ball(head, black, 0, 40, -16, 23, 2, 18)
  }
  if (index === 2) ball(head, black, 0, 26, 23, 13, 14, 15, true)
  let w = waist
  build(
    trunk,
    208,
    [
      [52, 11, 12, -5],
      [shoulder, 13, 15, -4],
      [shoulder + 7, w * 0.82, 21],
      [shoulder + 17, w, 24],
      [120, w, 28],
      [145, w * 0.94, 26],
      [165, w * 0.92, 24],
      [181, w * 0.97, 26],
      [203, w, 28],
      [221, w, 26],
    ],
    (y, s, c, back, row) => [
      center + (back ? 1 : -1) * s * row[1] * 0.86,
      back ? Math.max(88, y) : y,
    ],
  )
  let arms = [],
    legs = [],
    elbows = [],
    knees = []
  for (let k of [-1, 1]) {
    let a = group(trunk, k * (w - 1), 208 - shoulder - 25, 0),
      el = group(a, 0, -57, 0)
    let l = group(p, k * 21, 189, 0),
      kn = group(l, 0, -87, 0)
    arms.push(a)
    elbows.push(el)
    legs.push(l)
    knees.push(kn)
    function sleeve(y, s, c, back, row) {
      let x = Math.min(83, (y - 90) * 0.35 + 42)
      if (index === 2) x -= 5
      return [center + (back ? 1 : -1) * (k * x + s * row[1] * 0.75), y]
    }
    build(
      a,
      shoulder + 25,
      [
        [shoulder + 9, 5, 8],
        [shoulder + 18, 13, 16],
        [108, 14, 16],
        [130, 13, 14],
        [134, 9, 10],
        [157, 9, 10],
      ],
      sleeve,
    )
    let elbowY = shoulder + 82
    build(
      el,
      elbowY,
      [
        [147, 9, 9],
        [160, 9, 10],
        [189, 6, 7],
        [202, 6, 8],
        [218, 5, 9],
        [228, 3, 6],
      ],
      sleeve,
    )
    function pants(y, s, c, side, row) {
      return [
        center + k * (21 + (y - 220) * 0.071) + s * row[1] * 0.82,
        Math.min(y, 369),
      ]
    }
    build(
      l,
      206,
      [
        [188, 16, 20],
        [210, 22, 27],
        [235, 21, 25],
        [275, 18, 20],
        [302, 17, 20],
      ],
      pants,
    )
    build(
      kn,
      293,
      [
        [282, 15, 16],
        [302, 18, 20],
        [344, 16, 16],
        [368, 16, 17],
        [378, 11, 13],
      ],
      pants,
    )
    shoe(kn, 94, 0.55, k)
  }
  return { trunk, head, legs, arms, knees, elbows }
}
let serial = 0
export function person(x, z, c, kind = 'elder') {
  let g = place(x, z),
    pivot = group(g),
    old = kind === 'elder',
    index =
      kind === 'cop'
        ? 1
        : kind === 'kid'
          ? 3
          : kind === 'woman'
            ? 2
            : serial++ % 2
              ? 0
              : 3
  let figure = old ? grandmother(pivot) : villager(pivot, index)
  let { arms, legs, head, knees, elbows, trunk } = figure
  shadow(g, 1.17, 0.87)
  pivot.scale.setScalar(old ? 1.55 / 674 : 1.73 / 395)
  return {
    g,
    pivot,
    ...figure,
    animate(t, pace, phase, throwing = 0) {
      let stride = Math.sin(phase) * pace
      legs.forEach((limb, i) => {
        let k = i === 0 ? -1 : 1
        let step = k * stride,
          bend = Math.max(0, k * Math.cos(phase)) * pace
        limb.rotation.x = step * 0.57 + 0.08 + bend * 0.27
        knees[i].rotation.x = -0.13 - 0.76 * bend
        arms[i].rotation.x = -step * 0.48 - 0.09 + (i ? throwing * 2 : 0)
        arms[i].rotation.z = k * (0.136 + pace * 0.085)
        elbows[i].rotation.x = 0.26 + 0.44 * pace + (i ? throwing * 0.47 : 0)
      })
      trunk.rotation.x = (old ? -0.155 : -0.035) - 0.09 * pace
      pivot.position.y = 0.035 * Math.abs(stride) + 0.003 * Math.sin(t * 2.6)
      head.rotation.x = old ? 0.13 : 0
      head.rotation.y = 0.089 * Math.sin(t * 1.4 + x)
      trunk.rotation.y = stride * 0.14
    },
  }
}
// The body panels and wheels use separate islands of one texture atlas.
export function truck() {
  const g = place(88.4, 64.1),
    shell = group(g),
    white = 0xd8d6ce,
    mat = photo('kei')
  mat.side = T.DoubleSide
  const points = [],
    uv = [],
    faces = []
  function panel(a, b, c, d) {
    let i = points.length / 3
    faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
    for (let [x, y, z, u, v] of [a, b, c, d]) {
      points.push(x, y, z)
      uv.push(u / 820, 1 - v / 820)
    }
  }
  const front = [
    [0.673, 1.8, -1.13, 81, 327, 19],
    [0.788, 1.17, -1.715, 45, 361, 152],
    [0.81, 0.72, -1.754, 34, 371, 260],
    [0.81, 0.32, -1.767, 37, 369, 344],
  ]
  const rear = [
    [0.67, 1.8, -0.39, 500, 731, 18],
    [0.79, 1.17, -0.35, 470, 754, 133],
    [0.807, 0.78, -0.34, 464, 764, 218],
  ]
  const tail = [
    [0.826, 1.1, 1.76, 425, 802, 167],
    [0.826, 0.702, 1.76, 425, 802, 255],
    [0.808, 0.48, 1.76, 431, 798, 301],
  ]
  for (let rows of [front, rear, tail]) {
    for (let i = 1; i < rows.length; i++) {
      let edge = ([w, y, z, l, r, v], s) => [w * s, y, z, s < 0 ? l : r, v]
      panel(
        edge(rows[i - 1], -1),
        edge(rows[i - 1], 1),
        edge(rows[i], 1),
        edge(rows[i], -1),
      )
    }
  }
  g.rotation.order = 'YXZ'
  g.rotation.x = 0.075
  box(shell, white, 0, 1.797, -0.76, 1.36, 0.066, 0.79)
  box(shell, 0x272628, 0, 0.432, 0, 1.43, 0.27, 3.36)
  box(shell, 0x504f49, 0, 0.694, 0.71, 1.62, 0.116, 2.06)
  for (let i = -5; i <= 5; i++)
    box(shell, 0x85817b, i * 0.137, 0.758, 0.71, 0.063, 0.028, 2)
  for (let s of [-1, 1]) {
    const row = ([width, y, z, u, v]) => [s * width, y, z, u, v]
    const side = [
      [0.673, 1.8, -1.13, 177, 426],
      [0.67, 1.8, -0.39, 321, 424],
      [0.79, 1.17, -0.35, 329, 573],
      [0.788, 1.17, -1.715, 49, 571],
      [0.81, 0.72, -1.754, 26, 668],
      [0.813, 0.72, -0.35, 330, 668],
      [0.811, 0.32, -0.35, 330, 744],
      [0.81, 0.32, -1.767, 25, 744],
    ]
    for (let arr of [
      [0, 1, 2, 3],
      [3, 2, 5, 4],
      [4, 5, 6, 7],
    ])
      panel(...arr.map((i) => row(side[i])))
    panel(
      ...[
        [0.826, 1.1, -0.35, 336, 579],
        [0.826, 1.1, 1.76, 801, 579],
        [0.826, 0.67, 1.76, 802, 671],
        [0.826, 0.67, -0.35, 336, 671],
      ].map(row),
    )
    box(shell, white, s * 0.79, 0.93, 0.71, 0.048, 0.31, 2.12)
    box(shell, white, s * 0.808, 1.1, 0.71, 0.068, 0.036, 2.14)
    box(shell, 0x252526, s * 0.881, 0.997, -1.385, 0.112, 0.048, 0.051)
    box(shell, 0x28292a, s * 0.953, 1.122, -1.385, 0.158, 0.23, 0.074)
    box(shell, 0x232221, s * 0.692, 0.359, 1.66, 0.222, 0.377, 0.051)
    for (let z of [-0.953, 1.071]) {
      let wheel = group(shell, 0.769 * s, 0.307, z)
      cyl(wheel, 0x161618, 0, 0, 0, 0.305, 0.213, 0.305, 32).rotation.z = pi / 2
      for (let i = 0; i < 32; i++) {
        const pt = (a, r) => [
          s * 0.88,
          0.307 + r * 0.302 * cosine(a),
          z + r * 0.302 * Math.sin(a),
          199 + r * 65 * Math.sin(a),
          751 - r * 65 * cosine(a),
        ]
        panel(
          pt((i * pi) / 16, 0),
          pt((i * pi) / 16, 1),
          pt(((i + 1) * pi) / 16, 1),
          pt(((i + 1) * pi) / 16, 0),
        )
      }
    }
  }
  function cosine(a) {
    return Math.cos(a)
  }
  box(shell, white, 0, 1.09, 1.704, 1.63, 0.035, 0.081)
  box(shell, 0x595853, 0, 0.928, 1.713, 1.62, 0.32, 0.026)
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(shell, geo, mat, 0, 0, 0)
  sign(
    shell,
    '・７７７',
    0,
    0.477,
    1.777,
    0.362,
    0.179,
    '#eeb72d',
    '#372a1b',
    false,
  )
  shadow(g, 3.48, 5.16)
  shadow(g, 2.57, 3.91)
  bake(shell)
  return g
}

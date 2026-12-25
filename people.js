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
} from './engine.js'
import { createMotion } from './motion.js'
export { truck } from './truck.js'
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
  apron.material = haru.clone()
  apron.material.side = T.DoubleSide
  // The cloth is driven by the knees. Leave the back open and give the
  // knotted ties their own pivot rather than painting them on the trousers.
  apron.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const knot = group(trunk, 0, 51, 51)
  for (let s of [-1, 1]) {
    ball(knot, 0x84705e, 7 * s, 0, 0, 11, 7, 7, true).rotation.z = s * 0.57
    const tail = group(knot, 7 * s, 0, 0, s * 0.24)
    box(tail, s < 0 ? 0x918373 : 0x837567, 0, -50, 3, 10, 104, 3).rotation.z =
      s * 0.11
  }
  bake(knot)
  let arms = [],
    feet = [],
    hands = [],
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
        [342, 11, 13],
        [351, 10, 12],
      ],
      armUV,
      10,
    )
    const hand = group(elbow, 0, -82, 0)
    hands.push(hand)
    build(
      hand,
      339,
      [
        [334, 9, 11],
        [344, 10, 14],
        [356, 11, 17],
        [365, 9, 15],
        [371, 6, 11, -1],
      ],
      armUV,
      10,
    )
    for (let j = 0; j < 4; j++) {
      const len = [11, 14, 13, 10][j]
      ball(
        hand,
        0xb48971,
        -k * (2 + j * 0.4),
        -29 - len * 0.51,
        (j - 1.5) * 6.6,
        4.85,
        len,
        4.1,
        true,
      ).rotation.z = -k * 0.22
    }
    ball(hand, 0xb18a73, -k * 7, -18, -13, 5, 12, 6, true).rotation.x = 0.45
    bake(hand)
    let leg = group(p, k * 40, 323, 0),
      knee = group(leg, 0, -150, 0)
    legs.push(leg)
    knees.push(knee)
    function trousers(y, s, c, side, row) {
      let u = 46.5 + Math.max(0, y - 421) * 0.055
      return [
        553 + k * u + s * Math.min(23.5, row[1] * 0.706),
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
    feet.push(shoe(knee, 140, 1, k))
  }
  return { arms, legs, knees, elbows, head, trunk, hands, feet, apron, knot }
}
function shoe(parent, y, f, k) {
  let g = group(parent, 0, -y, 0)
  g.scale.setScalar(f)
  g.rotation.y = -k * 0.07
  const offset = f === 1 ? 11 : 0
  ball(g, 0x242222, 0, 6 - offset, -15, 23, 15, 47, true)
  ball(g, 0x33302c, 0, 16 - offset, -1, 21, 22, 33, true)
  ball(g, 0x171718, 0, -2 - offset, -14, 24, 6, 49, true)
  if (f === 1) {
    ball(g, 0x313032, 0, -8, -45, 19, 9, 21, true)
    for (let i = 0; i < 3; i++)
      line(
        g,
        0x554f46,
        [-12, 9 - i * 3, -24 - i * 5],
        [12, 9 - i * 3, -24 - i * 5],
        1.66,
        5,
      )
  }
  bake(g)
  return g
}
import { summer, fitFestival } from './cast.js'
function villager(p, index, dye) {
  let [center, shoulder, waist, cap] = [
    [123, 67, 42, 7],
    [346, 66, 45, 6],
    [575, 81, 37, 11],
    [801, 69, 40, 5],
    [244, 74, 39, 6],
    [701, 74, 43, 6],
    [1184, 74, 39, 6],
    [1661, 74, 38, 6],
  ][index]
  const garment = index === 3 && dye ? locals.clone() : locals
  if (garment !== locals) garment.color.setHex(dye).lerp(locals.color, 0.115)
  function build(part, side, g, b, rows, fn, n = 12) {
    if (index >= 4)
      return section(
        g,
        summer,
        827,
        1902,
        b,
        rows,
        fitFestival(index, part, side),
        n,
      )
    return section(
      g,
      part === 'body' ? garment : locals,
      400,
      920,
      b,
      rows,
      fn,
      n,
    )
  }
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
    'head',
    0,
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
  if (index === 4) head.scale.setScalar(1.104)
  if (index === 1) {
    cyl(head, 0x192032, 0, 46, 0, 25, 12, 21)
    ball(head, black, 0, 40, -16, 23, 2, 18)
  }
  if (index === 2) ball(head, black, 0, 26, 23, 13, 14, 15, true)
  let w = waist
  build(
    'body',
    0,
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
      'arm',
      k,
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
      'arm',
      k,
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
      'leg',
      k,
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
      'leg',
      k,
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
    old = kind === 'haru',
    index =
      kind === 'elder'
        ? 6
        : kind === 'potter'
          ? 5
          : kind === 'vendor'
            ? 7
            : kind === 'cop'
              ? 1
              : kind === 'kid'
                ? 4
                : kind === 'woman'
                  ? 2
                  : serial++ % 2
                    ? 0
                    : 3
  let figure = old ? grandmother(pivot) : villager(pivot, index, c)
  let { arms, legs, head, knees, elbows, trunk } = figure
  const shade = shadow(g, 1.17, 0.87)
  pivot.scale.setScalar(
    old
      ? 1.55 / 674
      : (kind === 'elder'
          ? 1.552
          : kind === 'potter'
            ? 1.687
            : kind === 'vendor'
              ? 1.644
              : 1.73) / 395,
  )
  if (kind === 'haru') {
    const actor = { g, pivot, ...figure, kind: 'elder', shade }
    actor.motion = createMotion(actor)
    return actor
  }
  return {
    g,
    pivot,
    ...figure,
    kind,
    animate(t, pace, phase, throwing = 0, flinch = 0, guard = 0, side = 1) {
      let stride = Math.sin(phase) * pace
      let sole = Infinity
      legs.forEach((limb, i) => {
        let k = i === 0 ? -1 : 1
        let step = k * stride,
          bend = Math.max(0, k * Math.cos(phase)) * pace
        limb.rotation.x = step * 0.57 + 0.08 + bend * 0.27
        knees[i].rotation.x = -0.13 - 0.76 * bend
        arms[i].rotation.x = -step * 0.48 - 0.09 + (i ? throwing * 2 : 0)
        arms[i].rotation.z = k * (0.136 + pace * 0.085)
        elbows[i].rotation.x = 0.26 + 0.44 * pace + (i ? throwing * 0.47 : 0)
        // Catch the weight on one foot, raise open hands, then lower the guard.
        limb.rotation.x += (0.36 + k * side * 0.42) * flinch
        knees[i].rotation.x -= (0.54 + k * side * 0.23) * flinch
        arms[i].rotation.x +=
          (0.94 + k * 0.18) * flinch + (i ? 0.55 : 0.18) * guard
        arms[i].rotation.z += k * (0.51 * flinch + 0.12 * guard)
        elbows[i].rotation.x += 0.36 * flinch + (i ? 1.12 : 0.32) * guard
        // Track the bottom of each elliptical shoe as the leg swings.
        const a = limb.rotation.x,
          b = a + knees[i].rotation.x
        const f = old ? 1 : 0.55,
          c = Math.cos(b),
          s = Math.sin(b)
        const ankle =
          limb.position.y +
          knees[i].position.y * Math.cos(a) -
          (old ? 151 : 94) * c
        sole = Math.min(
          sole,
          ankle + f * (-2 * c + 14 * s - Math.hypot(6 * c, 49 * s)),
        )
      })
      const older = kind === 'potter' || kind === 'elder'
      trunk.rotation.x = (older ? -0.125 : -0.035) - 0.09 * pace
      pivot.position.y = 0.003 - sole * pivot.scale.y
      head.rotation.x = older ? 0.096 : 0
      if (Math.abs(pace) < 0.1) {
        const breath = Math.sin(t * 1.59 + x)
        trunk.rotation.x += breath * 0.0095
        arms[0].rotation.x += breath * 0.018
        arms[1].rotation.x += Math.sin(t * 1.11 + z) * 0.025
        pivot.rotation.z = 0.012 * Math.sin(0.88 * t + x)
      } else pivot.rotation.z = 0
      head.rotation.y = 0.089 * Math.sin(t * 1.4 + x)

      trunk.rotation.x += 0.43 * flinch - 0.13 * guard
      trunk.rotation.z = 0.23 * side * flinch
      head.rotation.x += 0.25 * flinch
      head.rotation.y += 0.18 * guard * Math.sin(t * 12)
      trunk.rotation.y = stride * 0.14 + 0.21 * side * flinch
    },
  }
}

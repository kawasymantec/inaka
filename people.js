import {
  T,
  pi,
  box,
  group,
  place,
  mesh,
  ball,
  line,
  bake,
  shadow,
  photo,
} from './engine.js'
import { mountHead, express } from './heads.js'
import { createMotion } from './motion.js'
import { sleeves } from './sleeves.js'
import { walkingShoe } from './walkingShoes.js'
import { summer, tunic, slacks } from './cast.js'
import { wardrobe } from './outfits.js'
import { accessorize } from './accessories.js'
export { kindForLook } from './outfits.js'
export { truck } from './truck.js'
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
  mountHead(head, 8)
  // Keep the shoulders inside the photographed kimono. The front and nape
  // have different collar heights and the belt pinches in at the side.
  const coat = (y, s, c, back, [, , , , , reach, front, rear = front]) => {
    const u = s * 0.65 + (0.7 * Math.asin(s)) / pi
    const x = back ? 978 + u * reach : 334 - u * reach
    const bend = y > 270 ? c * s * s * 14 : 0
    return [(x * 740) / 1312, ((back ? rear : front) * 676) / 1199, bend]
  }
  const jacket = build(
    trunk,
    313,
    [
      [78, 17, 21, -16, 0, 23, 176, 153],
      [93, 20, 23.5, -16, 0, 28, 178, 158],
      [98, 21.5, 24, -16, 0, 32, 182, 165],
      [101, 24, 27, -16, 0, 37, 185, 176],
      [106, 35, 30, -15, 0, 46, 193, 187],
      [115, 55, 35, -14, 0, 67, 206, 205],
      [125, 71, 39, -11, 0, 98, 226],
      [139, 76, 42, -9, 0, 112, 248],
      [164, 71, 47, -7, 0, 112, 292],
      [196, 64, 49, -6, 0, 104, 348],
      [219, 63, 48, -3, 0, 94, 389],
      [237, 61.4, 45, -1, 0, 91, 420],
      [243, 61, 45, -1, 0, 92, 431],
      [260, 67, 49, 0, 0, 101, 460],
      [280, 73, 54, 0, 0, 113, 496],
      [309, 79, 57, 0, 0, 126, 548],
      [333, 84, 56, 0, 0, 135, 590],
      [340, 84, 55, 0, 0, 137, 601, 597],
      [342, 81, 53, 0, 0, 134, 601, 595],
      [342, 63, 44, 0, 0, 112, 599, 590],
    ],
    coat,
  )
  // The loose front panel of the apron is open behind the knees.
  let apron = build(
    trunk,
    313,
    [
      [243, 61, 44, -1, 0, 92, 431],
      [260, 67, 48, 0, 0, 101, 460],
      [280, 73, 53, 0, 0, 113, 496],
      [309, 79, 56, 0, 0, 126, 548],
      [322, 84, 59, 0, 0, 132, 570],
      [337, 86, 59, -2, 0, 135, 596],
      [350, 87, 59, -4, 0, 138, 619],
      [366, 90, 58, -8, 0, 141, 648],
      [386, 92, 56, -10, 0, 144, 683],
      [410, 94, 54, -12, 0, 147, 727],
      [450, 96, 52, -14, 0, 151, 797],
      [479, 97, 49, -16, 0, 154, 842],
    ],
    coat,
  )
  apron.geometry.setDrawRange(0, apron.geometry.index.count / 2)
  apron.material = haru.clone()
  apron.material.side = T.DoubleSide
  // The cloth is driven by the knees. Leave the back open and give the
  // knotted ties their own pivot rather than painting them on the trousers.
  apron.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  apron.geometry.attributes.normal.setUsage(T.DynamicDrawUsage)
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
    hands.push(sleeves(arm, elbow, k, 8, haru).hand)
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
        [495, 35, 35],
        [509, 34, 34],
        [518, 30, 31],
        [526, 23, 24],
        [533, 12, 13],
        [536, 0.15, 0.15],
      ],
      trousers,
      12,
    )
    build(
      knee,
      501,
      [
        [467, 0.15, 0.15],
        [470, 13, 13],
        [475, 21, 21],
        [484, 29, 29],
        [493, 33, 33],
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
  return {
    arms,
    legs,
    knees,
    elbows,
    head,
    trunk,
    hands,
    feet,
    apron,
    knot,
    jacket,
  }
}
function shoe(parent, y, f, k, style) {
  let g = group(parent, 0, -y, 0)
  g.scale.setScalar(f)
  g.rotation.y = -k * 0.07
  if (f === 1) return walkingShoe(g, k)
  const boot = style === 'boots',
    trainer = style === 'trainers'
  ball(
    g,
    trainer ? 0xaca89e : boot ? 0x30382f : 0x242222,
    0,
    6,
    -15,
    23,
    15,
    47,
    true,
  )
  ball(
    g,
    trainer ? 0x7e8388 : boot ? 0x333a32 : 0x33302c,
    0,
    16,
    -1,
    21,
    22,
    33,
    true,
  )
  ball(g, trainer ? 0xdfd9c9 : 0x171718, 0, -2, -14, 24, 6, 49, true)
  if (trainer) {
    for (let i = 0; i < 3; i++) {
      const a = 18 + i * 4,
        b = -38 + i * 6
      line(g, 0xe3dfcf, [-12, a, b], [12, a, b + 2], 1.45, 5)
    }
  }
  if (boot) {
    const rows = [
      [20, 8],
      [25, 19],
      [28, 32],
      [33, 56],
      [34, 83],
      [35, 86],
      [35, 89],
      [30, 89],
      [28, 82],
    ]
    mesh(
      g,
      new T.LatheGeometry(
        rows.map(([r, y]) => new T.Vector2(r, y)),
        14,
      ),
      0x2e372c,
      0,
      0,
      0,
    )
  }
  bake(g)
  return g
}
// The cycle rig reprojects the torso and substitutes its own pedal and grip
// geometry. Preserve the station heights that its seated fit expects.
function riderPiece(part, pivot, rows) {
  return section(
    part,
    locals,
    400,
    920,
    pivot,
    rows,
    (y, s, c, back, row) => [
      575 + (back ? 1 : -1) * s * row[1] * 0.86,
      back ? Math.max(88, y) : y,
    ],
    12,
  )
}

function villager(p, index, dye, rider, clothes, articulate) {
  const [shoulder, w] = [
    [67, 42],
    [66, 45],
    [81, 37],
    [69, 40],
    [74, 39],
    [74, 43],
    [74, 39],
    [74, 38],
  ][index]
  const tint = clothes
    ? new T.Color(clothes.tint)
    : index === 3 && dye
      ? new T.Color(dye).lerp(locals.color, 0.115)
      : locals.color
  let trunk = group(p, 0, 187, 0),
    head = group(trunk, 0, 145, -4)
  // The cyclist ties the portrait's bun lower to fit under her helmet.
  const measures = mountHead(head, clothes?.face ?? index)
  if (clothes) accessorize(head, clothes, measures)
  if (index === 4) head.scale.setScalar(1.104)
  const sheet = index >= 4 ? summer : locals
  if (rider)
    riderPiece(trunk, 208, [
      [51, 7.1, 8.3, -5.8],
      [60, 10.1, 11.5, -5.8],
      [66, 10.9, 12.4, -5.3],
      [71, 11.3, 13, -4.5],
      [75, 12.3, 14, -3.8],
      [78, 14.7, 15.1, -3.1],
      [shoulder, 19.5, 17.2, -2.2],
      [shoulder + 4, 29.5, 20.5, -1.3],
      [shoulder + 8, 35.7, 22.4, -0.7],
      [shoulder + 17, w, 24.5],
      [120, w, 28],
      [145, w * 0.94, 26],
      [165, w * 0.92, 24],
      [181, w * 0.97, 26],
      [203, w, 28],
      [221, w, 26],
    ])
  else tunic(trunk, index, sheet, tint, w, clothes)
  let arms = [],
    legs = [],
    elbows = [],
    knees = [],
    hands = [],
    signal
  for (let k of [-1, 1]) {
    const seam = clothes && index === 2 ? 70 : shoulder
    let a = group(trunk, k * (w - 1), 208 - seam - 25, 0),
      el = group(a, 0, -57, 0)
    let l = group(p, k * 21, 189, 0),
      kn = group(l, 0, -87, 0)
    arms.push(a)
    elbows.push(el)
    legs.push(l)
    knees.push(kn)
    if (!rider) {
      const sleeve = sleeves(a, el, k, index, sheet, tint, articulate)
      if (sleeve.hand) hands.push(sleeve.hand)
      if (sleeve.signal) signal = sleeve.signal
      slacks(
        l,
        kn,
        k,
        clothes?.trousers ?? index,
        sheet,
        clothes?.shoes === 'boots',
      )
    } else {
      riderPiece(a, shoulder + 25, [
        [shoulder + 7, 0, 0],
        [shoulder + 9, 7.1, 8.1],
        [shoulder + 12, 10.4, 12.3],
        [shoulder + 16, 12.6, 14.8],
        [shoulder + 20, 13.6, 15.9],
        [108, 14, 16],
        [130, 13, 14],
        [134, 9, 10],
        [157, 9, 10],
      ])
      riderPiece(el, shoulder + 82, [
        [147, 9, 9],
        [160, 9, 10],
        [189, 6, 7],
        [202, 6, 8],
        [218, 5, 9],
        [228, 3, 6],
      ])
      riderPiece(l, 206, [
        [188, 16, 20],
        [210, 22, 27],
        [235, 21, 25],
        [275, 18, 20],
        [302, 17, 20],
      ])
      riderPiece(kn, 293, [
        [282, 15, 16],
        [302, 18, 20],
        [344, 16, 16],
        [368, 16, 17],
        [378, 11, 13],
      ])
    }
    shoe(kn, 94, 0.55, k, clothes?.shoes)
  }
  return { trunk, head, legs, arms, knees, elbows, hands, signal }
}
let serial = 0
export function person(
  x,
  z,
  c,
  kind = 'elder',
  rider = false,
  look,
  g = place(x, z),
  articulate = false,
) {
  const clothes = wardrobe(look, kind, rider)
  let pivot = group(g),
    old = kind === 'haru',
    index =
      clothes?.shirt ??
      (kind === 'elder'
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
                    : 3)
  let figure = old
    ? grandmother(pivot)
    : villager(pivot, index, c, rider, clothes, articulate)
  let { arms, legs, head, knees, elbows, trunk } = figure
  const shade = shadow(g, 1.17, 0.87)
  pivot.scale.setScalar(
    old
      ? 1.55 / 674
      : (clothes?.height ??
          (kind === 'elder'
            ? 1.552
            : kind === 'potter'
              ? 1.687
              : kind === 'vendor'
                ? 1.644
                : 1.73)) / 395,
  )
  if (clothes) {
    const breadth = clothes.frame
    const depth = 1 + 0.76 * (breadth - 1)
    pivot.scale.x *= breadth
    pivot.scale.z *= depth
    // Vary shoulder and waist build without stretching the face.
    head.scale.set(1 / breadth, 1, 1 / depth)
  }
  if (kind === 'haru') {
    const actor = { g, pivot, ...figure, kind: 'elder', shade, young: false }
    actor.motion = createMotion(actor)
    return actor
  }
  return {
    g,
    pivot,
    ...figure,
    kind,
    animate(t, pace, phase, throwing = 0, flinch = 0, guard = 0, side = 1) {
      express(head, t)
      figure.signal?.(0)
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

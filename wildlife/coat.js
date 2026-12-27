// Summer sika and Japanese hare. Longitudinal sections run from the
// rump towards +X. The upper surface wraps around to a paler belly.
import {
  T,
  group,
  mesh,
  bake,
  texture,
  ball,
  cyl,
  line,
  shadow,
  ground,
} from '../engine.js'
import { clamp } from '../hunt/rules.js'

const { cos, sin, PI, atan2, hypot, max } = Math
const coats = new Map()
function coat(id) {
  if (coats.has(id)) return coats.get(id)
  const sika = !id.startsWith('hare')
  let seed = 275
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const map = texture(512, 256, (c, w, h) => {
    c.fillStyle = sika ? '#cb7f43' : '#998574'
    c.fillRect(0, 0, w, h)
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, sika ? '#4a281de6' : '#453126b0')
    gradient.addColorStop(0.13, '#5326142a')
    gradient.addColorStop(0.58, '#dd985800')
    gradient.addColorStop(0.79, sika ? '#fbd09f70' : '#f9e0a4a0')
    gradient.addColorStop(1, '#fff2d7')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    if (id === 'deer') {
      // Summer spots in loose broken lines following the back.
      c.fillStyle = '#fff1d7'
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 21; i++) {
          if (random() < 0.19 + 0.05 * j) continue
          const a = 5 + (i + (j % 2) * 0.5 + 0.47 * random()) * 24
          const b = 41 + j * 21 + sin(a * 0.013) * 7 + random() * 13
          c.globalAlpha = 0.54 + 0.46 * random()
          c.beginPath()
          c.ellipse(
            a,
            b,
            5 + random() * 4,
            3 + random() * 4,
            random() * 0.4 - 0.2,
            0,
            2 * PI,
          )
          c.fill()
        }
      c.globalAlpha = 1
      c.fillStyle = '#f1e6d3'
      c.beginPath()
      c.ellipse(-4, 125, 38, 75, 0, 0, PI * 2)
      c.fill()
    }
    for (let i = 0; i < 22500; i++) {
      const x = random() * (w + 16),
        y = random() * (h + 6) - 6
      const l = 1 + random() * (sika ? 7 : 16)
      c.strokeStyle =
        i % 3 === 0 ? '#fdf2d6' : i % 3 === 1 ? '#1f1612' : '#60412d'
      c.globalAlpha = (sika ? 0.09 : 0.16) + random() * 0.23
      c.lineWidth = 0.55 + random() * 1.35
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - l, y + l * (0.07 + random() * 0.66))
      c.stroke()
    }
  })
  const mat = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
  })
  coats.set(id, mat)
  return mat
}

function hide(body, id, sections, bodyPart = false) {
  const n = 20,
    pos = [],
    uv = [],
    col = [],
    ix = []
  for (let i = 0; i < sections.length; i++) {
    const [x, top, bottom, r] = sections[i]
    const u = (x - sections[0][0]) / (sections.at(-1)[0] - sections[0][0])
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * PI) / n,
        h = 0.5 + 0.5 * cos(a)
      pos.push(x, bottom + (top - bottom) * h, r * sin(a))
      uv.push(
        bodyPart ? u : 0.32 + u * 0.46,
        bodyPart ? h : id.endsWith('Leg') ? 0.31 + 0.39 * h : 0.37 + 0.6 * h,
      )
      const v = 0.69 + h * 0.28
      col.push(v, v, v)
      if (i) {
        const k = (i - 1) * n + j,
          l = (i - 1) * n + ((j + 1) % n)
        ix.push(k, l, k + n, l, l + n, k + n)
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, a, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', col, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(a, size))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return mesh(body, geo, coat(id), 0, 0, 0)
}
function limb(parent, color, a, b, r1, r2) {
  const u = new T.Vector3(...a),
    v = new T.Vector3(...b),
    m = u.clone().lerp(v, 0.5)
  const o = cyl(parent, color, ...m, r2, u.distanceTo(v), r1, 10)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize())
  return o
}
function deerHead(torso, stag) {
  const neck = group(torso, 0.308, 0.04)
  hide(neck, 'neck', [
    [-0.13, 0.12, -0.15, 0.122],
    [-0.03, 0.147, -0.195, 0.14],
    [0.12, 0.139, -0.17, 0.123],
    [0.29, 0.097, -0.113, 0.086],
    [0.455, 0.075, -0.075, 0.075],
    [0.511, 0.052, -0.03, 0.038],
  ])
  const head = group(neck, 0.456, 0.008)
  hide(head, 'neck', [
    [-0.079, 0.081, -0.042, 0.032],
    [-0.035, 0.117, -0.076, 0.079],
    [0.027, 0.129, -0.092, 0.096],
    [0.09, 0.103, -0.091, 0.088],
    [0.139, 0.062, -0.077, 0.068],
    [0.199, 0.027, -0.081, 0.052],
    [0.25, 0.009, -0.071, 0.046],
    [0.271, -0.014, -0.059, 0.033],
  ])
  const muzzle = group(head)
  ball(muzzle, 0x21191a, 0.259, -0.023, 0, 0.03, 0.033, 0.049, true)
  ball(muzzle, 0xdbbb96, 0.194, -0.069, 0, 0.071, 0.022, 0.047, true)
  bake(muzzle)
  const ears = []
  for (const s of [-1, 1]) {
    const face = group(head)
    face.scale.z = s
    ball(face, 0x563824, 0.072, 0.047, 0.079, 0.036, 0.024, 0.015, true)
    ball(face, 0x161011, 0.076, 0.044, 0.089, 0.021, 0.017, 0.013, true)
    ball(face, 0xeee3c9, 0.082, 0.05, 0.101, 0.004, 0.004, 0.003, true)
    ball(face, 0x574743, 0.271, -0.013, 0.034, 0.01, 0.008, 0.008, true)
    line(face, 0x483228, [0.26, -0.054, 0.038], [0.177, -0.065, 0.053], 0.0035)
    line(face, 0xe2bd90, [0.126, 0.057, 0.063], [0.094, 0.075, 0.074], 0.009)
    const ear = group(head, -0.03, 0.067, s * 0.055)
    ear.scale.z = s
    ball(ear, 0x704225, 0, 0.073, 0.061, 0.028, 0.11, 0.043, true).rotation.x =
      0.65
    ball(
      ear,
      0xe3bf99,
      0.01,
      0.068,
      0.06,
      0.021,
      0.091,
      0.032,
      true,
    ).rotation.x = 0.65
    ball(
      ear,
      0xaa755d,
      0.021,
      0.06,
      0.056,
      0.012,
      0.066,
      0.021,
      true,
    ).rotation.x = 0.65
    bake(ear)
    ears.push(ear)
    if (stag) {
      const a = [0.005, 0.094, 0.052],
        b = [-0.015, 0.202, 0.077],
        d = [-0.116, 0.35, 0.127],
        e = [-0.143, 0.507, 0.154]
      // Dark velvet and blunt, still growing tips in midsummer.
      for (const [u, v, r1, r2] of [
        [a, b, 0.024, 0.02],
        [b, d, 0.02, 0.016],
        [d, e, 0.016, 0.009],
        [b, [0.094, 0.352, 0.102], 0.014, 0.008],
        [d, [-0.016, 0.46, 0.178], 0.014, 0.008],
      ]) {
        limb(face, 0x674632, u, v, r1, r2)
        ball(face, 0x896545, ...v, r2)
      }
    }
    bake(face)
  }
  return (busy, wary, moving, t) => {
    neck.rotation.z =
      0.94 - 2.17 * busy + 0.23 * wary + 0.044 * moving + 0.019 * sin(t * 4)
    head.rotation.z =
      -neck.rotation.z - 0.125 - 1.14 * busy + 0.045 * sin(t * 8.1)
    head.rotation.y = 0.16 * sin(t * 1.37) + 0.16 * wary
    for (const [i, ear] of ears.entries())
      ear.rotation.z =
        0.39 -
        0.22 * wary +
        0.12 * (i ? 1 : -1) +
        0.22 * sin(t * 2 + i) * max(0, sin(t * 4.11))
  }
}

function deerLeg(body, front, s) {
  const upper = group(body),
    lower = group(body)
  // Build the thigh along the knee axis. A longer rear thigh and slim
  // shin give sika their distinctive high, slightly angular stance.

  const thigh = hide(upper, 'deerLeg', [
    [-0.095, 0.023, -0.019, 0.016],
    [-0.073, 0.075, -0.06, 0.04],
    [-0.02, 0.112, -0.084, 0.065],
    [0.048, 0.126, -0.102, 0.077],
    [0.116, 0.114, -0.089, 0.065],
    [0.201, 0.071, -0.059, 0.05],
    [0.274, 0.041, -0.04, 0.035],
    [0.335, 0.034, -0.032, 0.03],
  ])
  thigh.rotation.z = -PI / 2
  thigh.scale.y = front ? 0.72 : 1.06
  ball(upper, 0x825233, 0, -0.327, 0, 0.038, 0.046, 0.035, true)
  const shin = hide(lower, 'deerLeg', [
    [-0.02, 0.024, -0.02, 0.022],
    [0.013, 0.03, -0.029, 0.031],
    [0.08, 0.023, -0.024, 0.021],
    [0.216, 0.018, -0.018, 0.017],
    [0.24, 0.022, -0.022, 0.019],
    [0.255, 0.02, -0.02, 0.019],
  ])
  shin.rotation.z = -PI / 2
  limb(lower, 0x704930, [0, -0.241, 0], [0.016, -0.305, 0], 0.022, 0.017)
  ball(
    lower,
    0x272222,
    0.027,
    -0.312,
    0,
    0.046,
    0.026,
    0.024,
    true,
  ).rotation.z = -0.15
  bake(upper)
  bake(lower)
  return (y, tilt, phase, pace, floor, fall) => {
    const x = front ? 0.311 : -0.321,
      z = s * 0.112
    const q = phase + (front === (s === 1) ? 0 : PI) + (front ? 0.28 : 0)
    const hx =
      x +
      0.245 * pace * cos(q) -
      0.09 * fall +
      0.063 * s * (front ? 1 : -1) * (1 - pace)
    const hy = floor(hx, z) + 0.135 * pace * max(0, -sin(q))
    const top = y + tilt * x - 0.014
    const k = (hx + x) * 0.5 + (front ? -0.069 : 0.119) * (1 + 0.71 * pace)
    const h = 0.51 * (top + hy)
    upper.position.set(x, top, z)
    lower.position.set(k, h, z)
    upper.rotation.z = atan2(k - x, top - h)
    lower.rotation.z = atan2(hx - k, h - hy)
    upper.scale.y = hypot(k - x, top - h) / 0.335
    lower.scale.y = hypot(hx - k, h - hy) / 0.338
  }
}
function deer(body, stag) {
  const torso = group(body)
  hide(
    torso,
    'deer',
    [
      [-0.508, 0.028, -0.012, 0.033],
      [-0.49, 0.102, -0.072, 0.087],
      [-0.437, 0.169, -0.123, 0.142],
      [-0.343, 0.19, -0.143, 0.174],
      [-0.216, 0.172, -0.147, 0.177],
      [-0.06, 0.159, -0.174, 0.183],
      [0.097, 0.185, -0.194, 0.187],
      [0.221, 0.202, -0.2, 0.18],
      [0.318, 0.173, -0.164, 0.143],
      [0.397, 0.117, -0.098, 0.098],
      [0.424, 0.046, -0.055, 0.046],
    ],
    true,
  )
  const tail = group(torso, -0.464, 0.124)
  ball(tail, 0x553a28, -0.049, -0.063, 0, 0.04, 0.1, 0.047, true).rotation.z =
    -0.48
  ball(
    tail,
    0xf5eade,
    -0.039,
    -0.068,
    0,
    0.043,
    0.084,
    0.042,
    true,
  ).rotation.z = -0.48
  bake(tail)
  const watch = deerHead(torso, stag)
  const legs = [true, false].flatMap((front) =>
    [-1, 1].map((s) => deerLeg(body, front, s)),
  )
  return (floor, rise, walk, pace, wary, grazing, t, fall) => {
    const cycle = (2 * PI * walk) / 1.29
    const height = 0.716 + 0.025 * cos(2 * cycle) * pace + 0.004 * sin(t * 3.2)
    torso.position.y = height
    torso.rotation.z = rise + 0.039 * pace * sin(cycle)
    watch(grazing, wary, pace * cos(cycle * 2), t)
    tail.rotation.z = -0.04 + 0.13 * sin(t * 3.8) - 0.7 * wary
    for (const leg of legs) leg(height, rise, cycle, pace, floor, fall)
  }
}

function hare(body) {
  const torso = group(body)
  hide(
    torso,
    'hare',
    [
      [-0.252, 0.032, -0.034, 0.032],
      [-0.217, 0.103, -0.078, 0.075],
      [-0.163, 0.132, -0.098, 0.091],
      [-0.078, 0.133, -0.101, 0.101],
      [0.029, 0.106, -0.082, 0.081],
      [0.094, 0.096, -0.068, 0.068],
      [0.151, 0.065, -0.048, 0.05],
      [0.172, 0.018, -0.037, 0.022],
    ],
    true,
  )
  const head = group(torso, 0.118, 0.085)
  hide(head, 'hare', [
    [-0.062, 0.023, -0.044, 0.025],
    [-0.028, 0.068, -0.065, 0.055],
    [0.013, 0.072, -0.063, 0.063],
    [0.061, 0.052, -0.052, 0.054],
    [0.108, 0.022, -0.046, 0.033],
    [0.126, 0.006, -0.029, 0.019],
  ])
  ball(head, 0x4c332b, 0.12, -0.009, 0, 0.013, 0.012, 0.018, true)
  const legs = [],
    ears = []
  const face = group(head)
  for (const s of [-1, 1]) {
    ball(face, 0x887460, 0.046, 0.022, 0.053 * s, 0.021, 0.018, 0.011, true)
    ball(face, 0x201813, 0.048, 0.022, 0.058 * s, 0.014, 0.013, 0.011, true)
    ball(face, 0xf1ecda, 0.055, 0.029, 0.068 * s, 0.003, 0.003, 0.003, true)
    ball(face, 0xb6a187, 0.093, -0.023, 0.022 * s, 0.033, 0.021, 0.016, true)
    line(
      face,
      0x3f2b21,
      [0.12, -0.022, 0.017 * s],
      [0.103, -0.031, 0.036 * s],
      0.0016,
    )
    for (let i = 0; i < 5; i++) {
      const h = (i - 2) * 0.004
      line(
        face,
        0xbca991,
        [0.096, -0.019 + h, 0.033 * s],
        [0.05 + i * 0.011, -0.022 + h * 3, 0.104 * s],
        0.00053,
        4,
      )
    }
    const ear = group(head, -0.017, 0.046, s * 0.026)
    ear.rotation.x = 0.24 * s
    ball(ear, 0x7a5f47, 0, 0.078, 0, 0.02, 0.088, 0.028, true)
    ball(ear, 0x30291f, 0, 0.145, 0, 0.012, 0.026, 0.018, true)
    ball(ear, 0xc29183, 0.008, 0.065, 0, 0.016, 0.069, 0.021, true)
    bake(ear)
    ears.push(ear)
    const thigh = group(torso, -0.139, 0.008, 0.053 * s)
    const ham = hide(thigh, 'hareLeg', [
      [-0.097, 0.009, -0.006, 0.009],
      [-0.082, 0.036, -0.034, 0.02],
      [-0.056, 0.06, -0.055, 0.037],
      [0, 0.081, -0.07, 0.05],
      [0.062, 0.084, -0.068, 0.049],
      [0.099, 0.068, -0.061, 0.031],
      [0.131, 0.033, -0.028, 0.019],
    ])
    ham.rotation.z = -1.35
    ball(thigh, 0x816247, 0.014, -0.136, 0, 0.091, 0.021, 0.025, true)
    const fore = group(torso, 0.094, 0.011, 0.04 * s)
    limb(fore, 0x98785c, [0, 0, 0], [0.008, -0.136, 0], 0.028, 0.013)
    ball(fore, 0xb69a7b, 0.026, -0.146, 0, 0.041, 0.015, 0.016, true)
    bake(thigh)
    bake(fore)
    legs.push({ thigh, fore })
  }
  bake(face)
  ball(torso, 0xf7e9d6, -0.24, 0.035, 0, 0.047, 0.047, 0.04, true)
  return (floor, rise, walk, pace, wary, grazing, t) => {
    const cycle = (walk * 2 * PI) / 0.95
    const air = (0.5 - 0.5 * cos(cycle)) * pace
    torso.position.y = 0.149 + 0.133 * air + 0.003 * sin(t * 6)
    torso.rotation.z = rise - 0.28 * pace * sin(cycle)
    head.rotation.z =
      0.097 - 0.81 * grazing - 0.055 * sin(t * 5.13) + 0.1 * wary
    head.position.y = 0.066 - 0.082 * grazing + 0.018 * wary
    ears.forEach(
      (ear, i) =>
        (ear.rotation.z =
          0.41 +
          0.41 * grazing -
          0.26 * wary +
          (i ? -0.16 : 0.16) +
          0.109 * sin(t * 4 + i)),
    )
    for (const { thigh, fore } of legs) {
      thigh.rotation.z = -1.1 * air + 0.25 * pace * sin(cycle)
      fore.rotation.z = 0.94 * air + 0.62 * pace * sin(cycle) - 0.098
    }
  }
}

export function createGrazer(parent, id, stag) {
  const base = group(parent),
    body = group(base),
    small = id === 'hare'
  const pose = small ? hare(body) : deer(body, stag)
  const contact = shadow(base, small ? 0.69 : 1.49, small ? 0.31 : 0.66)
  const floor = (x, z) =>
    ground(
      base.position.x + cos(base.rotation.y) * x + sin(base.rotation.y) * z,
      base.position.z - sin(base.rotation.y) * x + cos(base.rotation.y) * z,
    ) - base.position.y
  return {
    base,
    animate(a, t, fall) {
      base.position.set(a.x, ground(a.x, a.z), a.z)
      base.rotation.y = a.yaw
      const f = small ? 0.25 : 0.5
      const rise = atan2(floor(f, 0) - floor(-f, 0), 2 * f)
      const slope = atan2(floor(0, f) - floor(0, -f), 2 * f)
      contact.rotation.set(-PI / 2 - slope, 0, rise, 'ZXY')
      contact.position.y = 0.026
      const pace = clamp(a.speed / (small ? 1.1 : 1.22))
      pose(floor, rise, a.walk, pace, a.alert, a.feed, t, fall)
      const h = small ? 0.15 : 0.706,
        roll = fall * 1.33
      body.rotation.x = roll
      body.position.set(
        0,
        h * (1 - cos(roll)) - fall * (small ? 0.065 : 0.494),
        -h * sin(roll),
      )
    },
  }
}

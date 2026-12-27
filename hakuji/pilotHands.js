import * as T from 'three'
import { V, tau, random, group, clamp } from './modelParts.js'

// Local metres relative to the column pivot. Z runs towards the pilot.
// A common wrist ring keeps the back of the hand continuous with the arm.
function handTools(root, s, emit) {
  const rand = random(1966 + s)
  const skin = 0xe5b392,
    nail = 0xf0c5b4,
    blush = 0xd59b85
  const ink = 0x1b2543
  const orb = new T.SphereGeometry(1, 14, 9)
  const dot = new T.OctahedronGeometry()
  const ball = (g, c, x, y, z, w, h, d, ang) =>
    emit(g, orb, c, x, y, z, w, h, d, ang, 'skin')
  function loft(c, rings, segments, shape) {
    const g = new T.BufferGeometry(),
      points = [],
      shades = [],
      idx = []
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < segments; i++) {
        const a = (tau * i) / segments
        const [x, y, z, glint = 1] = shape(j, Math.cos(a), Math.sin(a))
        points.push(s * x, y, z)
        shades.push(glint)
        if (j > 0) {
          const A = (j - 1) * segments + i,
            B = (j - 1) * segments + ((i + 1) % segments)
          if (s === 1)
            idx.push(A, B, A + segments, B, B + segments, A + segments)
          else idx.push(B, A, A + segments, B, A + segments, B + segments)
        }
      }
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('glint', new T.Float32BufferAttribute(shades, 1))
    g.setIndex(idx)
    g.computeVertexNormals()
    emit(root, g, c, 0, 0, 0, 1, 1, 1, null, 'skin')
  }
  // Smooth articulated digits with narrowed skin at both creases. Each
  // centreline is parameterised independently so the little finger lands low.
  function digit(points, radius, thumb = false) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
    const count = thumb ? 27 : 24
    const frames = curve.computeFrenetFrames(count, false)
    const path = curve.getSpacedPoints(count)
    loft(skin, count + 1, 14, (j, c, b) => {
      const t = j / count
      const fold = thumb ? j === 8 || j === 16 : j === 10 || j === 17
      const tip =
        t > 0.88 ? Math.sqrt(Math.max(0.0001, 1 - ((t - 0.88) / 0.12) ** 2)) : 1
      const bulge = 1 + 0.066 * Math.cos(t * 16)
      const size =
        radius *
        (1.104 - 0.234 * t) *
        bulge *
        tip *
        (fold ? 0.953 : 1) *
        (thumb ? 1 + 0.48 * Math.max(0, 1 - t * 2.81) : 1)
      const v = path[j]
        .clone()
        .addScaledVector(frames.normals[j], c * size)
        .addScaledVector(frames.binormals[j], b * size * 0.955)
      return [v.x, v.y, v.z, fold ? 0.818 : 0.95 + rand() * 0.087]
    })
  }
  return { ball, loft, digit, dot, skin, nail, ink, blush, rand }
}

export function pilotHands({ root: stick, side: s, rod, emit }) {
  const root = group(stick)
  root.name = 'hakuji-grip-' + s
  const { ball, loft, digit, dot, skin, nail, ink, blush, rand } = handTools(
    root,
    s,
    emit,
  )
  // The metacarpals are laid against the outer face of the grip. A subtle
  // irregular dorsal ridge runs up each one and fades out by the wrist.
  const rows = [
    [0.011, 0.034, 0.306, 0.004, 0.019],
    [0.021, 0.038, 0.307, 0.012, 0.034],
    [0.038, 0.041, 0.305, 0.015, 0.041],
    [0.055, 0.039, 0.303, 0.018, 0.04],
    [0.069, 0.034, 0.302, 0.023, 0.041],
    [0.081, 0.026, 0.301, 0.028, 0.039],
    [0.096, 0.024, 0.298, 0.029, 0.034],
    [0.109, 0.026, 0.293, 0.0254, 0.03],
    [0.114, 0.024, 0.29, 0.0258, 0.029],
    [0.119, 0.024, 0.287, 0.0247, 0.0288],
    [0.125, 0.024, 0.284, 0.025, 0.029],
    [0.131, 0.024, 0.281, 0.0246, 0.0288],
    [0.138, 0.024, 0.277, 0.0253, 0.029],
    [0.155, 0.025, 0.268, 0.026, 0.0305],
    [0.186, 0.028, 0.251, 0.029, 0.034],
    [0.216, 0.032, 0.234, 0.033, 0.0374],
    [0.249, 0.036, 0.214, 0.036, 0.04],
    [0.289, 0.041, 0.192, 0.04, 0.042],
    [0.34, 0.047, 0.166, 0.0415, 0.045],
    [0.395, 0.048, 0.153, 0.037, 0.041],
    [0.405, 0.048, 0.152, 0.002, 0.002],
  ]
  loft(skin, rows.length, 40, (j, c, b) => {
    const [z, x, y, w, h] = rows[j]
    const fold = Math.max(0, 1 - Math.abs(z - 0.12) * 18)
    const ridge =
      0.00125 *
      Math.max(0, c) *
      Math.max(0, 1 - Math.abs(z - 0.051) * 12) *
      Math.cos(12 * b)
    return [
      x + c * w * (z > 0.246 ? 0.89 : 1) + ridge,
      y + b * h * (z > 0.246 ? 0.88 : 1),
      z + 0.0035 * c,
      (0.954 + rand() * 0.067) *
        (1 - 0.033 * fold * (j % 2)) *
        (1 - 0.105 * Math.max(0, -b)),
    ]
  })
  for (let j = 0; j < 4; j++) {
    const y = 0.339 - j * 0.0194,
      r = [0.0099, 0.0101, 0.0096, 0.0088][j]
    const inward = j === 3 ? 0.004 : j === 1 ? -0.001 : 0
    digit(
      [
        [0.038, y - 0.004, 0.047],
        [0.035, y, 0.023],
        [0.026, y + 0.0005, 0.004],
        [0.009, y - 0.001, -0.003],
        [-0.011, y - 0.002, -0.001],
        [-0.025 + inward, y - 0.004, 0.008],
        [-0.035 + inward, y - 0.006, 0.022],
        [-0.033 + inward, y - 0.002, [0.044, 0.049, 0.045, 0.037][j]],
      ],
      r,
    )
    ball(
      root,
      nail,
      (-0.0416 + inward) * s,
      y - 0.004,
      [0.034, 0.038, 0.034, 0.029][j],
      0.00139,
      0.0053,
      0.0068,
      [0, 0.06, -0.087 * s],
    )
  }
  // The thumb lies beside the red trigger, on the rear shoulder of the stick.
  // Its broad pad is opposed to the fingers rather than fixed to the palm.
  ball(root, skin, 0.018 * s, 0.312, 0.078, 0.0178, 0.0245, 0.017, [
    0.22,
    0.15 * s,
    -0.358 * s,
  ])
  digit(
    [
      [0.021, 0.307, 0.077],
      [0.016, 0.322, 0.078],
      [0.011, 0.333, 0.078],
      [0.005, 0.347, 0.079],
      [-0.003, 0.355, 0.084],
      [-0.011, 0.359, 0.086],
      [-0.02, 0.361, 0.087],
    ],
    0.0122,
    true,
  )
  ball(root, nail, -0.012 * s, 0.359, 0.0967, 0.00668, 0.0085, 0.00181, [
    0.081,
    0.051 * s,
    1.263 * s,
  ])
  // Fine age marks follow the contour, avoiding painted rings around joints.
  for (let i = 0; i < 26; i++) {
    const j = 4 + Math.floor(rand() * 12),
      angle = rand() * 1.8 + 0.016
    const [z, x, y, w, h] = rows[j]
    const r = 0.00048 + 0.00077 * rand()
    emit(
      root,
      dot,
      i % 3 === 0 ? 0xb27e66 : blush,
      s * (x + w * Math.cos(angle)),
      y + h * Math.sin(angle),
      z + 0.00348 * Math.cos(angle),
      r * 0.95,
      r * 0.88,
      r * 0.96,
      null,
      'skin',
    )
  }
  for (let i = 0; i < 2; i++) {
    const a = 0.56 + 0.61 * i
    let prev
    for (let k = 0; k < 7; k++) {
      const j = k + 6,
        [z, x, y, w, h] = rows[j]
      const angle = a + Math.sin(k * 1.13) * 0.067
      const cur = [
        s * (x + w * Math.cos(angle)),
        y + h * Math.sin(angle),
        z + 0.00348 * Math.cos(angle),
      ]
      if (prev) rod(root, 0xc89c83, prev, cur, 0.00023, 0.00026, 6)
      prev = cur
    }
  }
  // A turned indigo cuff and a restrained white stitched repeat.
  const sleeve = [
    [0.236, 0.028, 0.027],
    [0.236, 0.038, 0.043],
    [0.24, 0.041, 0.046],
    [0.247, 0.0415, 0.046],
    [0.25, 0.04, 0.045],
    [0.257, 0.043, 0.047],
    [0.277, 0.044, 0.048],
    [0.281, 0.04, 0.044],
    [0.287, 0.046, 0.049],
    [0.313, 0.051, 0.052],
    [0.348, 0.051, 0.054],
    [0.418, 0.053, 0.056],
  ]
  const cloth = (j, c, b) => {
    const [z, w, h] = sleeve[j]
    const roll = 0.00158 * Math.cos(c * 9.8 + b * 4.2)
    return [
      0.034 + 0.068 * (z - 0.22) + c * (w + roll),
      0.225 - 0.496 * (z - 0.229) + b * (h + roll),
      z + 0.019 * b,
      1 + rand() * 0.127,
    ]
  }
  loft(ink, sleeve.length, 24, cloth)
  for (const j of [2, 5, 8])
    for (let i = 0; i < 14; i++) {
      const a = ((i + (j % 2) * 0.5) * tau) / 14
      const [x, y, z] = cloth(j, Math.cos(a), Math.sin(a))
      emit(
        root,
        dot,
        0xbbb9b0,
        s * x,
        y,
        z,
        0.00154,
        0.00154,
        0.00161,
        null,
        'skin',
      )
    }
}

// For a switch the index is extended, with the remaining fingers flexed
// against the thumb. Its fingertip, not the wrist, is the transform origin.
function pointingHand(root, s, emit) {
  const { ball, loft, digit, dot, skin, nail, ink, rand } = handTools(
    root,
    s,
    emit,
  )
  const rows = [
    [0.061, 0.019, -0.008, 0.003, 0.003],
    [0.071, 0.025, -0.006, 0.032, 0.013],
    [0.083, 0.026, -0.005, 0.039, 0.016],
    [0.097, 0.027, -0.004, 0.04, 0.017],
    [0.124, 0.027, -0.004, 0.038, 0.019],
    [0.141, 0.027, -0.005, 0.032, 0.022],
    [0.154, 0.028, -0.007, 0.029, 0.022],
    [0.165, 0.028, -0.01, 0.028, 0.022],
    [0.171, 0.029, -0.011, 0.029, 0.023],
    [0.182, 0.03, -0.012, 0.028, 0.023],
    [0.194, 0.03, -0.014, 0.029, 0.024],
    [0.22, 0.029, -0.019, 0.031, 0.027],
    [0.25, 0.028, -0.023, 0.034, 0.03],
    [0.31, 0.026, -0.028, 0.039, 0.038],
    [0.39, 0.023, -0.03, 0.044, 0.04],
    [0.469, 0.02, -0.03, 0.046, 0.04],
  ]
  const skinPoint = (j, c, b) => {
    const [z, x, y, w, h] = rows[j]
    const arch =
      0.0018 *
      Math.max(0, b) *
      Math.cos(12 * c) *
      Math.max(0, 1 - Math.abs(z - 0.093) * 16)
    return [
      x + c * w,
      y + b * h + arch,
      z + 0.003 * c,
      (0.955 + rand() * 0.074) * (j === 7 || j === 9 ? 0.934 : 1),
    ]
  }
  loft(skin, rows.length, 38, skinPoint)
  digit(
    [
      [0.001, 0.001, 0.089],
      [0.001, 0.005, 0.068],
      [0.002, 0.005, 0.047],
      [0.001, 0.004, 0.028],
      [0, 0.002, 0.012],
      [0, 0, 0.0005],
    ],
    0.00935,
  )
  ball(root, nail, 0, 0.0097, 0.011, 0.0061, 0.0014, 0.0079, [-0.152, 0, 0])
  for (let j = 0; j < 3; j++) {
    const x = 0.019 + 0.018 * j,
      k = j === 2 ? 0.009 : j === 1 ? 0.002 : 0
    digit(
      [
        [x, -0.004, 0.092],
        [x, 0.001, 0.076 + k],
        [x + 0.002, -0.003, 0.057 + k],
        [x + 0.003, -0.014, 0.052 + k],
        [x + 0.001, -0.032, 0.059 + k],
        [x - 0.001, -0.038, 0.073 + k],
        [x - 0.003, -0.035, 0.085 + k],
      ],
      0.00955 - j * 0.00052,
    )
  }
  digit(
    [
      [0.01, -0.012, 0.135],
      [-0.001, -0.014, 0.121],
      [-0.012, -0.019, 0.106],
      [-0.017, -0.024, 0.09],
      [-0.012, -0.033, 0.078],
      [-0.002, -0.036, 0.071],
    ],
    0.0117,
    true,
  )
  for (let k = 0; k < 48; k++) {
    const a = rand() * 2.55 + 0.14
    const [x, y, z] = skinPoint(
      2 + Math.floor(rand() * 10),
      Math.cos(a),
      Math.sin(a),
    )
    const r = 0.00037 + rand() * 0.00069
    emit(
      root,
      dot,
      k % 4 ? 0xc68870 : 0xa46854,
      s * x,
      y,
      z,
      r,
      r * 0.611,
      r * 1.12,
      null,
      'skin',
    )
  }
  const cuff = (j, c, b) => {
    const z = [0.224, 0.224, 0.229, 0.236, 0.249, 0.49][j],
      r = [0.027, 0.036, 0.041, 0.04, 0.044, 0.06][j]
    return [0.029 + c * r, -0.021 + b * r - 0.039 * (z - 0.224), z + 0.005 * b]
  }
  loft(ink, 6, 24, cuff)
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 10; i++) {
      const a = ((i + (j % 2) / 2) * tau) / 10,
        b = Math.sin(a),
        c = Math.cos(a)
      const [x, y, z] = cuff(4, c, b)
      const u = j * 0.104
      emit(
        root,
        dot,
        0xc8c5be,
        x + 0.016 * u * c,
        y + (0.016 * b - 0.009399) * u,
        z + 0.241 * u,
        0.00148,
        0.00152,
        0.00144,
        null,
        'skin',
      )
    }
}

// A horizontal power handle needs a different grip from the upright sticks.
// The palm spans its top face, the four pads hook around the far edge and
// the thumb opposes them below the centre plate. Coordinates are grip-local.
function leverHand(root, emit) {
  const { loft, digit, dot, ink, skin, rand } = handTools(root, 1, emit)
  const palm = [
    // height, lateral centre, depth, width, thickness
    [0.033, 0.063, 0.048, 0.022, 0.005],
    [0.026, 0.065, 0.048, 0.035, 0.01],
    [0.015, 0.067, 0.048, 0.039, 0.014],
    [0.003, 0.068, 0.049, 0.04, 0.016],
    [-0.014, 0.069, 0.051, 0.039, 0.018],
    [-0.032, 0.071, 0.055, 0.037, 0.021],
    [-0.049, 0.074, 0.062, 0.033, 0.023],
    [-0.064, 0.077, 0.071, 0.029, 0.023],
    [-0.075, 0.079, 0.079, 0.028, 0.024],
    [-0.084, 0.081, 0.086, 0.029, 0.024],
    [-0.103, 0.085, 0.101, 0.03, 0.026],
    [-0.137, 0.092, 0.128, 0.034, 0.031],
    [-0.175, 0.1, 0.158, 0.039, 0.036],
    [-0.209, 0.107, 0.185, 0.04, 0.037],
  ]
  loft(skin, palm.length, 32, (j, c, b) => {
    const [y, x, z, w, r] = palm[j]
    const ridge = Math.max(b, 0) * Math.max(1 - j / 6, 0) * Math.cos(12 * c)
    const a = 0.67 * T.MathUtils.smoothstep(j, 3, 8)
    return [
      x + c * w,
      y + b * r * Math.sin(a),
      z + b * r * Math.cos(a) - 0.0045 * c + 0.0015 * ridge,
      0.95 + rand() * 0.074,
    ]
  })
  for (let i = 0; i < 4; i++) {
    const x = 0.036 + 0.019 * i
    const offset = i === 0 ? 0.007 : 0
    const tip = [0.022, 0.04, 0.038, 0.025][i]
    digit(
      [
        [0.063 + (x - 0.063) * 0.72, -0.004, 0.048 - i * 0.001],
        [x, 0.024, 0.046 + offset],
        [x, 0.041 + offset, 0.037 + offset],
        [x, 0.044 + offset, 0.021],
        [x, 0.045 + offset, -0.005],
        [x, 0.045 + offset, -0.021],
        [x, 0.04 + offset * 1.6, -tip],
      ],
      [0.0096, 0.0099, 0.0094, 0.0086][i],
    )
  }
  digit(
    [
      [0.054, -0.05, 0.067],
      [0.039, -0.042, 0.059],
      [0.028, -0.046, 0.051],
      [0.023, -0.052, 0.037],
      [0.023, -0.055, 0.02],
      [0.03, -0.056, 0.003],
      [0.04, -0.053, -0.011],
    ],
    0.0116,
    true,
  )
  const cuff = (j, c, b) => {
    const y = [0.171, 0.171, 0.176, 0.188, 0.193, 0.205, 0.21, 0.235, 0.34][j]
    const r = [0.029, 0.042, 0.047, 0.047, 0.045, 0.048, 0.046, 0.05, 0.058][j]
    return [
      0.064 + 0.205 * y + c * r,
      -y + b * r * 0.619,
      0.02 + 0.79 * y + b * r * 0.785,
    ]
  }
  loft(ink, 9, 22, cuff)
  for (const j of [2, 5, 7])
    for (let i = 0; i < 16; i++) {
      const a = ((i + j * 0.5) * tau) / 16
      const [x, y, z] = cuff(j, Math.cos(a), Math.sin(a))
      emit(
        root,
        dot,
        0xc8c5be,
        x,
        y,
        z,
        0.00154,
        0.00154,
        0.00154,
        null,
        'skin',
      )
    }
}

export function reachControls({ root, marks, grip, emit }) {
  const grips = [-1, 1].map((s) => root.getObjectByName('hakuji-grip-' + s))
  const pointer = group(root)
  pointingHand(pointer, 1, emit)
  const puller = group(root)
  leverHand(puller, emit)
  // A pilot can look sideways while reaching. Keep the cuff attached to
  // the moving elbow and the other end of the sleeve against the seat.
  const upper = group(root)
  const { loft, ball, ink } = handTools(upper, 1, emit)
  ball(upper, ink, 0, 0, 0, 0.062, 0.062, 0.064)
  const seams = [
    [0, 0.061],
    [0.08, 0.062],
    [0.16, 0.065],
    [0.19, 0.062],
    [0.22, 0.066],
    [0.42, 0.069],
    [0.81, 0.076],
    [0.94, 0.079],
    [1, 0.043],
  ]
  loft(ink, seams.length, 20, (i, c, b) => {
    const [z, r] = seams[i]
    const w = r + 0.0016 * Math.sin(c * 11 + z * 7.2)
    return [c * w, b * w, z]
  })
  const toward = new V(),
    forward = new V(0, 0, 1)
  const target = new V(),
    delta = new V(),
    orient = new T.Quaternion(),
    angle = new T.Euler()
  const smooth = (x) => {
    x = clamp(x)
    return x * x * (3 - 2 * x)
  }
  let engaged = 0,
    released,
    previous,
    lastTime
  return (stage, age, f, time, busy, press) => {
    const left = stage === 1,
      pull = stage === 2,
      active = left || pull || stage === 3
    const s = left ? -1 : 1
    grips[0].visible = !left && stage !== 4
    grips[1].visible = !pull && stage !== 3 && stage !== 4
    pointer.visible = active && !pull
    puller.visible = pull
    upper.visible = active
    // Contact precedes switch travel. On an interrupted hold ease the
    // hand back from its current position, including a partially closed grip.
    if (previous !== stage) engaged = 0
    else {
      const dt = Math.max(0, time - lastTime)
      engaged = clamp(engaged + dt * (busy || f > 0 ? 1 / 0.133 : -1 / 0.168))
    }
    lastTime = time
    const down = smooth(engaged)
    press?.(smooth((engaged - 0.81) / 0.19))
    if (!active) return
    if (previous !== stage || !busy) released = undefined
    if (released === undefined && busy) released = time
    previous = stage
    const away = busy
      ? smooth(
          (time - released - (pull ? 1.051 : left ? 0.406 : 0.372)) / 0.309,
        )
      : 0
    const rise = (1 - smooth((age - 0.146) / 0.418)) * (1 - down) + away
    const rest = 1 - down
    const marker = marks[stage]
    marker.getWorldPosition(target)
    if (pull) {
      // Clear both end flanges before moving sideways. The grip counter-
      // rotates against its stem as the linkage comes down.
      grip.getWorldQuaternion(orient)
      const lift = Math.min(1, rest + away)
      const slide = smooth((lift - 0.62) / 0.38)
      delta.set(
        0.041 * slide + 0.064 * rise,
        -0.046 * slide - 0.12 * rise,
        0.089 * lift + 0.112 * rise,
      )
      puller.position.copy(target).add(delta.applyQuaternion(orient))
      puller.quaternion.copy(orient)
      puller.rotateX(-0.11 * lift)
    } else {
      marker.getWorldQuaternion(orient)
      const sway = (1 - down) * Math.sin(time * 2.715)
      delta.set(
        s * (0.018 + 0.063 * rest + 0.146 * rise),
        -0.013 - 0.051 * rest - 0.131 * rise + 0.002 * sway,
        (left ? -0.0014 : -0.0005) + 0.047 * rest + 0.097 * rise,
      )
      pointer.position.copy(target).add(delta.applyQuaternion(orient))
      pointer.scale.x = s
      pointer.quaternion.copy(orient)
      pointer.quaternion.multiply(
        orient.setFromEuler(angle.set(0.5, s * 0.483, s * 0.5, 'YXZ')),
      )
    }
    const elbow = upper.position
    if (pull) puller.localToWorld(elbow.set(0.133, -0.332, 0.282))
    else pointer.localToWorld(elbow.set(0.029, -0.024, 0.467))
    root.worldToLocal(elbow)
    toward.set(s * 0.174, -0.26, 0.137).sub(elbow)
    upper.scale.z = toward.length()
    upper.quaternion.setFromUnitVectors(forward, toward.normalize())
  }
}

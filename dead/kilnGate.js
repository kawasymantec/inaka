import * as T from 'three'
import {
  batch,
  part,
  front,
  side,
  tau,
  clamp,
  surface,
  sequence,
} from './kilnStudio.js'
import { gateLift, doorHalf, northWall, kilnSites } from './kilnSpace.js'
const { sin, cos, PI } = Math
const iron = 0x564639,
  rust = 0x986645,
  steel = 0x383237
const wood = 0xe7ccad,
  stone = 0xd1d7dd,
  reed = 0xb49a68
const white = 0xffffff

function masonry(b, x0, x1, low, top, z, d) {
  // Uneven courses with a recessed mortar bed behind the individual
  // blocks. Pencil-thin seams catch light on the chamfered upper edges.
  const rows = Math.ceil((top - low) / 0.49)
  const h = (top - low) / rows
  b.box(
    'stone',
    0x746c66,
    (x0 + x1) * 0.5,
    (low + top) * 0.5,
    z - d * 0.5 - 0.061,
    x1 - x0,
    top - low,
    d,
  )
  for (let j = 0; j < rows; j++) {
    const n = Math.max(2, Math.floor((x1 - x0) / 1.13) + (j % 2))
    let x = x0
    for (let i = 0; i < n; i++) {
      const X =
        i === n - 1
          ? x1
          : x0 + ((x1 - x0) / n) * (i + 1 + 0.38 * (b.rng() - 0.5))
      const w = X - x - 0.014
      const pos = z - d * 0.5 - 0.011 + b.rng() * 0.044
      const y = low + h * (j + 0.5)
      const tone = b.rng() * 0.54 + 1.31
      b.box(
        'wet',
        stone,
        (x + X) * 0.5,
        y,
        pos,
        w,
        h - 0.012,
        d,
        [0, (b.rng() - 0.5) * 0.028, (b.rng() - 0.5) * 0.018],
        tone,
      )
      b.box(
        'wet',
        stone,
        (x + X) * 0.5,
        y + h * 0.47,
        pos + d * 0.5 - 0.002,
        w - 0.022,
        0.019,
        0.03,
        [0.34, 0, 0],
        tone * 0.89,
      )
      x = X
    }
  }
}

function rope(b, a, v, radius, turns) {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...v)
  const diff = to.clone().sub(from)
  const edge = new T.Vector3(0, 0, 1)
  const tangent = new T.Vector3().crossVectors(edge, diff).normalize()
  b.rod('plain', reed, a, v, radius, 9)
  for (let j = 0; j < turns; j++) {
    const q = from.clone().lerp(to, (j + 0.04) / turns)
    const start = q
      .clone()
      .addScaledVector(edge, radius * 0.3)
      .addScaledVector(tangent, -radius * 0.81)
    const mid = q
      .clone()
      .addScaledVector(edge, radius * 0.87)
      .addScaledVector(diff, 0.35 / turns)
    const end = q
      .clone()
      .addScaledVector(edge, radius * 0.3)
      .addScaledVector(tangent, radius * 0.82)
      .addScaledVector(diff, 0.63 / turns)
    b.rod('plain', 0xc9ae79, start.toArray(), mid.toArray(), radius * 0.27, 5)
    b.rod('plain', 0x9f875d, mid.toArray(), end.toArray(), radius * 0.27, 5)
  }
}

function stretcher(b, x, y, z, left) {
  const s = left ? -1 : 1
  for (let i = 0; i < 4; i++) {
    const X = x + s * ((i % 2) * 0.126)
    const Y = y - i * 0.202
    b.sheet('plain', i % 2 ? 0xc8b391 : 0xefe2bd, X, Y, z, 0.154, 0.268, [
      0,
      0,
      (i % 2 ? -0.51 : 0.51) * s,
    ])
  }
}

function windlass(root, m, lights) {
  const x = kilnSites.winch.x,
    y = 0.98,
    z = -8.77
  const base = part(root, '巻き上げ機', x, 0, z)
  const b = batch(base, m, lights, 241)
  for (const dx of [-0.66, 0.66]) {
    b.box('wet', stone, dx, 0.135, 0, 0.71, 0.32, 1.23, undefined, 1.37)
    for (const s of [-1, 1])
      b.beam('wood', wood, [dx, 0.26, s * 0.46], [dx, 1.17, 0], 0.18, 0.16, 1.7)
    b.box('wood', white, dx, 0.82, 0, 0.157, 1.14, 0.26, undefined, 1.57)
    b.box('metal', iron, dx, 1.09, 0.014, 0.202, 0.41, 0.315)
    b.disk('metal', rust, dx, y, 0, 0.177, 0.274, side, 16)
    for (const h of [0.49, 1.18]) {
      b.box('metal', steel, dx, h, 0, 0.186, 0.067, 0.307)
      b.disk('metal', rust, dx, h, 0.164, 0.034, 0.07, front, 7)
    }
    b.rod(
      'plain',
      0x847054,
      [dx * 0.4, y, -0.286],
      [dx * 0.4, 4.39, -0.522],
      0.034,
      7,
    )
    b.disk('wood', wood, dx * 0.4, 4.43, -0.545, 0.211, 0.13, side, 19)
  }
  b.box('wood', wood, 0, 0.446, 0, 1.66, 0.14, 0.19, undefined, 1.59)
  b.box('wood', white, 0, 4.43, -0.694, 2.12, 0.17, 0.39, undefined, 1.49)
  b.box('metal', rust, 0, 4.42, -0.465, 1.62, 0.112, 0.092)
  b.box('wood', white, -x, 5.36, -0.326, 3.777, 0.276, 0.447, null, 1.63)
  for (const s of [-1, 1]) {
    b.beam(
      'wood',
      wood,
      [1.64 * s - x, 4.12, -0.339],
      [1.65 * s - x, 5.502, -0.33],
      0.153,
      0.171,
      1.72,
    )
    b.box('metal', steel, 1.64 * s - x, 5.36, -0.304, 0.166, 0.178, 0.511)
  }
  for (const s of [-1, 1]) {
    b.rod(
      'plain',
      0xb0996f,
      [s * 0.28, 4.59, -0.45],
      [s * 1.32 - x, 5.36, -0.051],
      0.034,
    )
    b.disk('wood', white, s * 1.32 - x, 5.36, -0.051, 0.234, 0.188, front, 18)
    b.disk('metal', rust, s * 1.32 - x, 5.36, 0.064, 0.067, 0.097, front, 9)
    b.rod(
      'plain',
      0x867658,
      [s * 1.32 - x, 5.36, -0.031],
      [s * 1.32 - x, 4.07, -0.184],
      0.035,
    )
  }
  b.finish()

  const drum = part(base, '巻胴', 0, y)
  const c = batch(drum, m, lights, 33)
  c.disk('metal', steel, 0, 0, 0, 0.098, 2.1, side, 12)
  c.disk('wood', white, 0, 0, 0, 0.21, 1, side, 19)
  for (let i = -8; i < 9; i++)
    c.ring(
      'plain',
      i % 3 ? reed : 0x8e7342,
      i * 0.05,
      0,
      0,
      0.25,
      0.026,
      [0, PI / 2, 0],
      19,
      5,
    )
  for (const s of [-1, 1]) {
    c.disk('wood', white, 0.497 * s, 0, 0, 0.352, 0.084, side, 21, 1.8)
    c.ring('metal', rust, 0.52 * s, 0, 0, 0.341, 0.031, [0, PI / 2, 0], 21, 6)
    c.disk('metal', iron, 0.927 * s, 0, 0, 0.158, 0.089, side, 10)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    c.rod(
      'wood',
      0xe3c38d,
      [0.902, 0, 0],
      [0.902, 0.54 * cos(a), 0.54 * sin(a)],
      0.036,
      7,
      2,
    )
    c.disk(
      'metal',
      rust,
      0.902,
      0.406 * cos(a),
      0.406 * sin(a),
      0.041,
      0.12,
      side,
      8,
    )
  }
  c.ring('wood', 0xe4bc7a, 0.902, 0, 0, 0.399, 0.054, [0, PI / 2, 0], 28, 7, 2)
  c.rod('wood', 0xcca463, [-0.883, 0, 0], [-0.883, 0.23, 0.43], 0.058, 8, 2.2)
  c.disk('metal', rust, -0.883, 0.23, 0.43, 0.08, 0.075, side)
  c.disk('wood', white, -1.036, 0.23, 0.43, 0.041, 0.33, side, 9, 2.4)
  c.finish()
  return drum
}

function stoneGate(root, m, lights) {
  const walls = part(root, '石積みの封壁')
  const b = batch(walls, m, lights, 174)
  for (const s of [-1, 1]) {
    const low = s < 0 ? -10.5 : doorHalf
    const high = s < 0 ? -doorHalf : 10.5
    masonry(b, low, high, -0.26, 5.17, northWall, 1.48)
    b.box(
      'wood',
      wood,
      s * 2.02,
      2.14,
      -9.57,
      0.37,
      4.49,
      0.43,
      [0, 0, 0.007 * s],
      1.54,
    )
    b.box(
      'wood',
      wood,
      s * 1.87,
      2.19,
      -9.327,
      0.18,
      4.51,
      0.09,
      undefined,
      1.3,
    )
    b.box(
      'wood',
      wood,
      s * 2.009,
      2.01,
      -11.04,
      0.41,
      4.44,
      0.41,
      undefined,
      1.35,
    )
    for (const y of [0.22, 1.18, 3.45, 4.11]) {
      b.box('metal', steel, s * 2.023, y, -9.549, 0.47, 0.115, 0.49)
      b.disk('metal', iron, s * 2.024, y, -9.291, 0.04, 0.053, front, 6)
    }
    for (const x of [s * 1.77, s * 2.22])
      b.box('metal', rust, x, 1.87, -9.467, 0.052, 3.93, 0.098)
    // The architrave carries the house mark and blocks the hoist cavity.
    b.beam(
      'wood',
      wood,
      [s * 2, 2.85, -9.48],
      [s * 3.2, 4.02, -9.48],
      0.23,
      0.25,
      1.41,
    )
    b.box(
      'stone',
      stone,
      3.4 * s,
      1.96,
      -11.21,
      3.31,
      4.92,
      0.41,
      undefined,
      1.6,
    )
    for (let j = 0; j < 46; j++) {
      const x = (0.19 + b.rng() * 10.8) * s,
        y = 4.64 + b.rng() * 4.72
      b.stone(
        'stone',
        stone,
        x,
        y,
        -9.81 - b.rng() * 0.59,
        0.66 + b.rng() * 1.12,
        0.42 + b.rng(),
        0.58 + b.rng() * 0.7,
        [b.rng(), b.rng(), b.rng()],
        1.63,
        j % 4 === 0,
      )
    }
    b.sheet('marks', white, 2.89 * s, 1.73, -9.622, 1.23, 1.83, [
      0,
      0,
      0.51 * s,
    ])
    b.sheet('marks', white, 2.98 * s, 1.69, -11.451, 1.47, 1.91, [
      0,
      PI,
      0.63 * s,
    ])
  }
  masonry(b, -doorHalf, doorHalf, 3.73, 5.08, -9.32, 2.1)
  b.box('stone', stone, 0, 6.64, -10.65, 21.39, 5.86, 1.77)
  b.box('wood', wood, 0, 3.82, -9.233, 6.62, 0.42, 0.56, undefined, 1.41)
  b.box('wood', wood, 0, 4.11, -9.174, 7.46, 0.187, 0.68, [0, 0.004, 0], 1.41)
  b.box('wood', wood, 0, 3.79, -11.286, 5.61, 0.44, 0.35, undefined, 1.38)
  // Old woven rope and torn shide streak down from the lintel.
  for (const s of [-1, 1]) {
    rope(b, [2.57 * s, 3.886, -8.892], [1.22 * s, 3.525, -8.84], 0.084, 14)
    rope(b, [1.22 * s, 3.525, -8.84], [0, 3.38, -8.81], 0.095, 11)
    stretcher(b, 0.665 * s, 3.239, -8.849, s < 0)
    stretcher(b, 1.624 * s, 3.52, -8.85, s < 0)
    for (const dx of [0.28, 1.22, 2.28]) {
      for (let k = 0; k < 5; k++) {
        const x = dx * s + b.rng() * 0.071
        b.rod(
          'plain',
          reed,
          [x, 3.37 + dx * 0.145, -8.825],
          [
            x + b.rng() * 0.13 - 0.08,
            2.962 + dx * 0.168 + b.rng() * 0.097,
            -8.798,
          ],
          0.011,
          4,
        )
      }
    }
  }
  b.sheet('order', white, -2.064, 2.343, -9.255, 0.347, 0.743, [0, 0, -0.082])
  b.disk('metal', rust, -2.044, 2.694, -9.239, 0.024, 0.036, front, 8)
  b.finish()

  const gate = part(root, '石扉', 0, 0, 0)
  const g = batch(gate, m, lights, 84)
  masonry(g, -doorHalf + 0.013, doorHalf - 0.013, -0.08, 3.71, -9.698, 0.36)
  for (const y of [0.27, 1.68, 3.18]) {
    g.box('metal', 0x412e25, 0, y, -9.646, 3.51, 0.137, 0.068)
    for (let x = -1.6; x < 1.72; x += 0.31)
      g.disk('metal', rust, x, y, -9.593, 0.021, 0.041, front, 6)
  }
  for (const s of [-1, 1]) {
    g.box('metal', iron, 1.55 * s, 1.79, -9.596, 0.101, 3.68, 0.081)
    g.sheet('marks', white, 0.94 * s, 1.39, -9.57, 1.038, 1.61, [
      0,
      0,
      s * 0.29,
    ])
    g.sheet('marks', white, 0.84 * s, 1.52, -10.199, 1.45, 1.88, [
      0,
      PI,
      s * 0.34,
    ])
    rope(g, [s * 1.56, 2.975, -9.547], [0, 1.68, -9.507], 0.048, 21)
    rope(g, [s * 1.56, 0.35, -9.547], [0, 1.68, -9.507], 0.048, 19)
  }
  g.disk('metal', iron, 0, 1.68, -9.546, 0.628, 0.158, front, 40)
  g.ring('metal', rust, 0, 1.68, -9.48, 0.603, 0.041, null, 42)
  g.disk('metal', 0x1c1511, 0, 1.68, -9.456, 0.55, 0.021, front, 36)
  g.finish()
  return gate
}

function medallion(gate, m, lights) {
  const intact = part(gate, '封印札', 0, 1.68, -9.43)
  const b = batch(intact, m, lights, 121)
  b.disk('plain', 0xd6ceaf, 0, 0, 0.004, 0.496, 0.031, front, 42)
  b.ring('metal', 0xb78b50, 0, 0, 0.027, 0.521, 0.016, null, 56)
  const n = 52,
    positions = [0, 0, 0.03],
    uv = [0.5, 0.5],
    index = []
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    positions.push(0.498 * cos(a), 0.498 * sin(a), 0.03)
    uv.push(0.5 + 0.5 * cos(a), 0.5 + 0.5 * sin(a))
    index.push(0, i + 1, ((i + 1) % n) + 1)
  }
  b.add(surface(positions, uv, index), 'seal', white, 0, 0, 0)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    b.disk(
      'metal',
      0xac7b48,
      0.564 * cos(a),
      0.564 * sin(a),
      0.017,
      0.017,
      0.038,
      front,
      8,
    )
  }
  b.finish()
  return intact
}

function splitCrest(root, gate, seal, m, lights) {
  const cracked = [1, 2].map((i) => part(seal, '亀裂 ' + i))
  const breaking = part(root, '割れる封印', 0, 1.68, -9.43)
  const pieces = []
  const random = sequence(4792)
  const cx = -0.081,
    cy = 0.043
  const rays = 13
  const cuts = []
  // Every fracture shares the ridge on the adjacent fragment. No holes
  // between the pieces when we first cut from the seal to the shatter.
  for (let j = 0; j < rays; j++) {
    const knots = []
    for (let k = 0; k <= 6; k++) {
      const a =
        (tau * (j + 0.12 + (random() - 0.5) * (k === 6 ? 0.31 : 0.43))) / rays
      const r = k === 6 ? 1 : (k + 0.56 * (random() - 0.5)) / 6
      knots.push(
        k === 0
          ? [cx, cy]
          : [
              cx * (1 - r) + 0.498 * cos(a) * r,
              cy * (1 - r) + 0.498 * sin(a) * r,
            ],
      )
    }
    cuts.push(knots)
  }
  for (const [stage, o] of cracked.entries()) {
    const b = batch(o, m, lights, 1981)
    for (let j = stage; j < rays; j += 2) {
      const points = cuts[j]
      for (let k = 1; k < points.length; k++) {
        const [x, y] = points[k - 1],
          [x1, y1] = points[k]
        const radius = 0.006 + 0.0037 * random()
        b.rod('plain', 0x231019, [x, y, 0.031], [x1, y1, 0.033], radius, 4)
        if (k === 3 || k === 4)
          b.rod(
            'plain',
            0x3e1f1c,
            [x1, y1, 0.033],
            [x1 + 0.045 - random() * 0.09, y1 - 0.071, 0.032],
            0.003,
            4,
          )
      }
    }
    b.finish()
  }
  for (let j = 0; j < rays; j++) {
    const a = cuts[j],
      v = cuts[(j + 1) % rays]
    const midpoint = a[4].map((n, i) => (n + v[4][i]) * 0.5)
    const [x, y] = midpoint
    const p = part(breaking, '陶片', x, y, 0.032)
    const b = batch(p, m, lights, j + 55)
    const positions = [],
      uv = [],
      index = []
    for (let i = 0; i < a.length; i++) {
      for (const q of [a[i], v[i]]) {
        positions.push(q[0] - x, q[1] - y, 0)
        uv.push(0.5 + q[0], 0.5 + q[1])
      }
      if (i) {
        const k = i * 2
        index.push(k - 2, k, k + 1)
        if (i > 1) index.push(k - 2, k + 1, k - 1)
      }
    }
    b.add(surface(positions, uv, index), 'seal', white, 0, 0, 0)
    // Broken ridges and unpainted back of the plate.
    const side = [],
      sideUV = [],
      tri = []
    for (const [i, u] of [a, v].entries()) {
      const offset = side.length / 3
      for (let k = 0; k < u.length; k++) {
        const [X, Y] = u[k]
        side.push(X - x, Y - y, 0, X - x, Y - y, -0.024)
        sideUV.push(0, 0, 1, 0)
        if (k) {
          const t = offset + 2 * k
          if (i === 0) tri.push(t - 2, t - 1, t, t - 1, t + 1, t)
          else tri.push(t - 2, t, t - 1, t - 1, t, t + 1)
        }
      }
    }
    b.add(surface(side, sideUV, tri), 'plain', 0xada285, 0, 0, 0)
    b.add(
      surface(positions, uv, [...index].reverse()),
      'plain',
      0xb8aa84,
      0,
      0,
      -0.024,
    )
    b.finish()
    pieces.push({
      p,
      x,
      y,
      delay: random() * 0.172,
      dx: x * (2.3 + random() * 1.83),
      dy: 0.48 + random() * 1.28,
      dz: 0.49 + random() * 1.14,
      spin: (random() - 0.5) * 12,
    })
  }
  const fallen = part(root, '砕けた欠片', 0, 0, -9.21)
  const b = batch(fallen, m, lights, 198)
  const fragment = surface(
    [-0.066, 0.001, 0.006, 0.074, 0.012, 0.061, 0.041, 0.003, -0.063],
    [0.05, 0.16, 0.36, 0.53, 0.201, 0.49],
    [0, 1, 2],
  )
  for (let i = 0; i < 51; i++) {
    const size = 0.013 + random() * 0.107
    b.add(
      fragment,
      'ware',
      white,
      (random() - 0.5) * 3.71,
      0.012 + random() * 0.008,
      random() ** 1.67 * 1.62,
      size * 8,
      0.91,
      size * 10,
      [(random() - 0.5) * 0.116, random() * tau, (random() - 0.5) * 0.089],
    )
  }
  b.finish()
  const exposed = part(gate, '沈黙した座金', 0, 1.68, -9.434)
  const plate = batch(exposed, m, lights, 28)
  plate.disk('dust', 0xad9681, 0, 0, 0, 0.492, 0.04, front, 42, 1.31)
  for (let i = 0; i < 8; i++) {
    const a = i * PI * 0.25 + 0.33
    plate.disk(
      'metal',
      rust,
      0.422 * cos(a),
      0.422 * sin(a),
      0.029,
      0.04,
      0.022,
      front,
      6,
    )
    plate.rod(
      'metal',
      iron,
      [0.174 * cos(a), 0.174 * sin(a), 0.025],
      [0.31 * cos(a), 0.31 * sin(a), 0.025],
      0.015,
      5,
    )
  }
  plate.disk('metal', steel, 0, 0, 0.023, 0.137, 0.015, front, 24)
  plate.ring('metal', rust, 0, 0, 0.031, 0.137, 0.019, null, 23, 6)
  plate.box('metal', 0x151311, 0, 0, 0.034, 0.078, 0.125, 0.011)
  plate.finish()

  let age = 0
  return (state, dt) => {
    const { sealBroken, seal: health = 3 } = state
    age = sealBroken
      ? state.movie === 'seal'
        ? (state.elapsed ?? age + dt)
        : 4
      : 0
    const breakingNow = age > 0.266
    seal.visible = !breakingNow
    cracked[0].visible = health <= 2
    cracked[1].visible = health <= 1
    exposed.visible = breakingNow
    fallen.visible = age > 1.47
    breaking.visible = breakingNow && age < 2.13
    if (!breaking.visible) return
    const t = age - 0.266
    for (const { p, x, y, delay, dx, dy, dz, spin } of pieces) {
      const k = Math.max(0, t - delay),
        Y = y + dy * k - 2.26 * k * k
      p.position.set(x + dx * k, Y, 0.032 + dz * k)
      p.rotation.set(k * spin, k * 3.22, k * 2.71)
      p.visible = Y > -1.98
    }
  }
}

export function buildGate(root, m, lights) {
  const gate = stoneGate(root, m, lights)
  const seal = medallion(gate, m, lights)
  const drum = windlass(root, m, lights)
  const fracture = splitCrest(root, gate, seal, m, lights)
  return (state, time, dt) => {
    const { open = 0 } = state
    // Gameplay hit timers pause for the cut, so use the film clock during
    // the last strike. The indigo pattern stays visible on flying pieces.
    const hit =
      (state.hit || 0) *
      (state.movie === 'seal' ? Math.exp(-7.6 * (state.elapsed || 0)) : 1)
    const t = clamp(open)
    gate.position.y = gateLift * t
    gate.position.x = 0.012 * Math.sin(166 * t) * Math.sin(PI * t)
    drum.rotation.x = gate.position.y / 0.251
    fracture(state, dt)
    m.seal.emissive.setRGB(
      0.039 + 0.026 * sin(2.7 * time) + hit * 0.44,
      0.012 + hit * 0.176,
      0.011 + hit * 0.049,
    )
    seal.rotation.z = hit * 0.052 * sin(time * 65)
  }
}
